import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

// Exercise the actual page script with synthetic inputs; no browser, network,
// application submission, or provider calls. These verify model behavior, not
// whether its illustrative insurance assumptions match a lender's offer.
const html = readFileSync(resolve(process.argv[2] || '.', 'calculator.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find((match) => match[1].includes('function calc(homePrice'))?.[1];
assert.ok(script, 'calculator script exists');

function element(dataset = {}) {
  return {
    dataset, style: {}, value: '', textContent: '', innerHTML: '', listeners: {}, attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    classList: { add() {}, remove() {}, toggle() { return true; } },
    addEventListener(name, callback) { this.listeners[name] = callback; },
    appendChild() {},
  };
}
const elements = new Map();
const get = (id) => {
  if (!elements.has(id)) elements.set(id, element());
  return elements.get(id);
};
const choices = Object.fromEntries(['conv', 'fha', 'va', 'jumbo'].map((type) => [type, element({ type })]));
const downChoices = Object.fromEntries(['3.5', '5', '20', '25'].map((down) => [down, element({ down })]));
assert.match(html, /data-down="3\.5" data-down-type="fha"/);
downChoices['3.5'].dataset.downType = 'fha';
const document = {
  getElementById: get,
  createElement: () => element(),
  querySelectorAll: (selector) => ({ '[data-type]': Object.values(choices), '[data-down]': Object.values(downChoices) })[selector] || [],
};
runInNewContext(script, { document });

assert.equal(get('outTotal').textContent, '$3,057');
assert.equal(get('sumLoan').textContent, '$400,000');
assert.match(get('cmp5Desc').textContent, /Mortgage insurance included/);
assert.match(get('cmp20Desc').textContent, /No monthly mortgage insurance/);
choices.fha.listeners.click();
assert.match(get('cmp20Desc').textContent, /Mortgage insurance included/);
assert.match(get('cmp25Desc').textContent, /Mortgage insurance included/);
choices.va.listeners.click();
for (const pct of [5, 20, 25]) assert.match(get(`cmp${pct}Desc`).textContent, /No monthly mortgage insurance/);
choices.jumbo.listeners.click();
assert.match(get('cmp5Desc').textContent, /Mortgage insurance included/);
assert.match(get('cmp20Desc').textContent, /No monthly mortgage insurance/);
get('numHomePrice').listeners.input({ target: { value: '800000' } });
assert.match(get('cmp5Desc').textContent, /^\$40,000 down/);
assert.match(get('cmp20Desc').textContent, /^\$160,000 down/);
assert.match(get('cmp25Desc').textContent, /^\$200,000 down/);
downChoices['3.5'].listeners.click();
assert.equal(get('lblType').textContent, 'FHA');
assert.equal(choices.fha.attributes['aria-pressed'], 'true');
assert.equal(downChoices['3.5'].attributes['aria-pressed'], 'true');
assert.equal(get('outPMI').textContent, '$547');
choices.conv.listeners.click();
assert.equal(downChoices['3.5'].attributes['aria-pressed'], 'false');
assert.equal(get('outPMI').textContent, '$515');
choices.va.listeners.click();
assert.equal(get('lblDownPct').textContent, '0%');
downChoices['5'].listeners.click();
assert.equal(get('lblType').textContent, 'VA');
assert.equal(get('lblDownPct').textContent, '5%');
assert.equal(downChoices['5'].attributes['aria-pressed'], 'true');
console.log('Calculator regression passed: default payment, four loan modes, and changing down-payment descriptions.');
