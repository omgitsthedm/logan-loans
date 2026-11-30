import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const html = readFileSync(resolve(process.argv[2] || '.', 'affordability-calculator.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([_, code]) => code.includes('function clearEstimate('))?.[1];
assert.ok(script, 'Affordability calculator script is present');
const elements = new Map();
function element(id) {
  if (elements.has(id)) return elements.get(id);
  const tag = html.match(new RegExp('<[^>]+ id="' + id + '"[^>]*>'))?.[0];
  assert.ok(tag, id + ' exists in source');
  const attr = name => tag.match(new RegExp(' ' + name + '="([^"]+)"'))?.[1];
  const item = {
    value: attr('value') || '',
    textContent: html.slice(html.indexOf(tag) + tag.length).split('<')[0],
    get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); },
    get validity() {
      const n = this.valueAsNumber;
      return {valid: Number.isInteger(n) && n >= Number(attr('min')) && n <= Number(attr('max'))};
    },
    handlers: {},
    addEventListener(type, listener) { this.handlers[type] = listener; },
  };
  elements.set(id, item);
  return item;
}
const outputs = ['outPrice', 'outLoan', 'outPI', 'outEscrow', 'outPMI', 'outTotal', 'outMaxMonthly', 'outFrontDTI', 'outBackDTI', 'outSubText'];
const readOutput = () => Object.fromEntries(outputs.map(id => [id, element(id).textContent]));
const initial = readOutput();
runInNewContext(script, { document: { getElementById: element } });
assert.deepEqual(readOutput(), initial, 'Initial HTML and the interactive example agree');
assert.equal(initial.outPrice, '$398,000');
assert.equal(initial.outTotal, '$2,798');

function enter(id, value) {
  const target = element(id);
  target.value = String(value);
  target.handlers.input();
}
for (const invalid of ['', 1, 19999, 2000001, 120000.5]) {
  enter('numIncome', invalid);
  assert.equal(element('numIncome').value, String(invalid), 'Typing preserves the entry');
  assert.equal(element('outPrice').textContent, '—');
}
enter('numIncome', 154321);
assert.equal(element('numIncome').value, '154321');
enter('rngIncome', 132000);
assert.equal(element('numIncome').value, '132000');

const money = n => '$' + Math.round(n).toLocaleString('en-US');
function validate([income, debt, down, rate, tax, insurance, hoa]) {
  for (const [id, value] of Object.entries({numIncome:income, rngDebt:debt, rngDown:down, rngRate:rate, rngTax:tax, rngIns:insurance, rngHoa:hoa})) {
    enter(id, value);
  }
  const budget = Math.max(0, Math.min(income / 12 * 0.28, income / 12 * 0.36 - debt));
  // Walk the price grid independently of the page's binary search.
  const factor = Math.pow(1 + rate / 1200, 360);
  function modeled(price) {
    const loan = Math.max(price - down, 0);
    const principal = loan * rate / 1200 * factor / (factor - 1);
    const escrow = price * tax / 1200 + insurance / 12 + hoa;
    const pmi = down < 0.2 * price ? loan * 0.008 / 12 : 0;
    return {loan, principal, escrow, pmi, total:principal + escrow + pmi};
  }
  let price = 0;
  while (modeled(price + 1000).total <= budget) price += 1000;
  const result = readOutput();
  assert.equal(result.outMaxMonthly, money(budget));
  if (!price) {
    for (const id of ['outPrice','outLoan','outTotal','outPMI','outFrontDTI','outBackDTI']) assert.equal(result[id], '—');
    return;
  }
  const expected = modeled(price);
  for (const [id, amount] of Object.entries({outPrice:price, outLoan:expected.loan, outPI:expected.principal, outPMI:expected.pmi, outEscrow:expected.escrow, outTotal:expected.total})) {
    assert.equal(result[id], money(amount), id + ' at income ' + income);
  }
}
const cases = [
  [120000,500,60000,7,0.6,1500,0],
  [20000,5000,0,12,2.5,6000,800],
  [30000,0,500000,7,2.5,6000,100],
  [2000000,0,0,3,0,500,0],
  [154321,825,173000,6.75,0.55,1200,80],
  [150000,4000,100000,6.75,1.25,3500,400],
];
for (const down of [0,1000,60000,100000,500000]) {
  for (const income of [32000,90000,135000,250000,1000000]) {
    cases.push([income,475,down,6.05,0.75,1150,40]);
  }
}
cases.forEach(validate);
console.log('Affordability passed: initial HTML, typed income, slider, empty states and ' + cases.length + ' independent budget comparisons.');
