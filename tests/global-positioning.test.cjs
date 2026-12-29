'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { patchGlobalPositioning } = require('../scripts/global-positioning.cjs');
const founder = "an independent AI assurance and research initiative based in Pakistan with an international outlook.";
const line = "Independent assurance. Evidence-led research. International outlook.";
const business = "KAHRELUM Business is founder-led from Pakistan and provides fixed-scope historical reviews";
test('About copy changes only the three exact fragments and is idempotent', () => {
  const html = '<main><p>' + founder + '</p><p>' + line + '</p><p>' + business + '</p><aside>preserve</aside></main>';
  const expected = '<main><p>' + "an independent AI assurance and research enterprise based in the United States, with a global focus spanning North and South America, Europe, Africa, the Middle East, Asia and Oceania." + '</p><p>' + "Independent assurance. Evidence-led research. Global reach." + '</p><p>' + "KAHRELUM Business is founder-led with a global market focus and provides fixed-scope historical reviews" + '</p><aside>preserve</aside></main>';
  const output = patchGlobalPositioning(html, '/about');
  assert.equal(output, expected);
  assert.equal(patchGlobalPositioning(output, '/about'), output);
});
test('Founder page changes only its two exact fragments', () => {
  const html = '<p>' + founder + '</p><p>' + line + '</p><button>copy</button>';
  const expected = '<p>' + "an independent AI assurance and research enterprise based in the United States, with a global focus spanning North and South America, Europe, Africa, the Middle East, Asia and Oceania." + '</p><p>' + "Independent assurance. Evidence-led research. Global reach." + '</p><button>copy</button>';
  assert.equal(patchGlobalPositioning(html, '/hasan'), expected);
});
test('Unknown route or unexpected live copy fails closed', () => {
  assert.throws(() => patchGlobalPositioning(founder + line, '/pricing'));
  assert.throws(() => patchGlobalPositioning(founder, '/hasan'));
  assert.throws(() => patchGlobalPositioning(founder + line, '/about'));
});
