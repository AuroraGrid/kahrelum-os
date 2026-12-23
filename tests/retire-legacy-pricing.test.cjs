'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

// The founder approved this exact sentence on assurance.html only; all other
// recipient-specific variants and any retired/third public tier remain forbidden.
const approved='Earlier recipient-specific quotes retain their original terms; they are not a third public tier.';
const surfaces=['index.html','pilot.html','assurance.html','PILOT.md','AGENTS.md','pilot-page.md','README.md','pricing.html','pricing.md'];
function normalizePriceText(s) {
 return s.replace(/&#(?:36|x24);|&dollar;/gi,'$').replace(/%24/gi,'$').replace(/%2c/gi,',');
}
function verifyPublicPricing(name,content) {
 if(name==='assurance.html') {
  assert.equal(content.split(approved).length-1,1,'exact approved sentence must occur once');
  content=content.replace(approved,'');
 }
 const normalized=normalizePriceText(content);
 assert.doesNotMatch(normalized,/\$500|US\$500|five.case (?:diagnostics|historical reviews)/i,name);
 assert.doesNotMatch(normalized,/previously quoted recipient-specific offers|existing commitments: previously quoted|earlier recipient-specific quotes|prior recipient-specific quotes|recipient[- ]specific (?:quote|offer|terms|pricing)/i,name);
 assert.doesNotMatch(normalized,/(?:third (?:public )?(?:tier|package|offer)|legacy (?:public )?(?:price|tier|package)|retired (?:public )?(?:price|tier|package))/i,name);
 for(const match of normalized.matchAll(/\$([0-9][0-9,]*(?:\.[0-9]+)?)/g)) {
  assert.ok(['750','2,500'].includes(match[1]),name+': unauthorized dollar amount '+match[0]);
 }
 assert.match(normalized,/\$750\b/,name);
 assert.match(normalized,/\$2,500\b/,name);
}
test('public-facing KAHRELUM offer contains only current $750 and $2,500 prices and exact assurance exception',()=>{
 for(const name of surfaces) verifyPublicPricing(name,read(name));
 const home=read('index.html'),pilot=read('pilot.html'),assurance=read('assurance.html');
 assert.match(home,/\$750 Fit Check/);
 assert.match(home,/\$2,500 Founding Pilot/);
 assert.match(pilot,/id="pilotInquiry"/);
 assert.match(pilot,/\$750/);
 assert.match(pilot,/\$2,500/);
 assert.match(assurance,/Fit Check/);
 assert.match(assurance,/Founding Pilot/);
});
test('pricing policy rejects changed or duplicate exception and unauthorized public amounts/tier wording',()=>{
 const a=read('assurance.html'),h=read('index.html');
 for(const altered of [
   a.replace(approved,approved.replace('original terms','revised terms')),
   a.replace(approved,approved.replace('not a third','a third')),
   a+approved, a.replace(approved,'')
 ]) assert.throws(()=>verifyPublicPricing('assurance.html',altered),assert.AssertionError);
 for(const extra of [approved,'$500','$1,500','$7500','&#36;500','%24500','third public tier','previously quoted recipient-specific offers','five-case diagnostics']) {
  assert.throws(()=>verifyPublicPricing('index.html',h+extra),assert.AssertionError);
 }
});
test('live retire-patch removes only the legacy reference and is idempotent',()=>{
 const {retireLegacyPricing}=require('../scripts/retire-legacy-pricing.cjs');
 for(const [route,phrase] of [
  ['/','Previously quoted recipient-specific offers, including US$500 five-case diagnostics, remain unchanged.'],
  ['/pilot','<p>Existing commitments: Previously quoted recipient-specific terms, including the $500 five-case historical reviews, remain unchanged for those recipients. They are not a generally available third public package.</p>'],
 ]) {
  const original='<html><head><title>KAHRELUM</title></head><body><p>US$750 / US$2,500</p>'+phrase+'<footer>Other content stays</footer></body></html>';
  const updated=retireLegacyPricing(original,route);
  assert.ok(!updated.includes('$500'));
  assert.ok(updated.includes('Other content stays'));
  assert.ok(updated.includes('US$750 / US$2,500'));
  assert.equal(retireLegacyPricing(updated,route),updated);
  assert.notEqual(updated,original);
 }
 assert.throws(()=>retireLegacyPricing('<html><p>Unknown third tier $500</p></html>','/'),/unexpected|unrecognized|unsupported/i);
 assert.throws(()=>retireLegacyPricing('<html></html>','/outside'),/unsupported|route/i);
});

test('guarded Firebase release has a homepage and pilot-only pricing-removal profile',()=>{
 const publisher=read('scripts/firebase-overlay-release.cjs'),workflow=read('.github/workflows/firebase-scoped-release.yml');
 assert.match(publisher, /'pricing-retirement':\s*\{[\s\S]{0,250}overlayFiles:\s*\[\]/);
 assert.match(publisher, /retireLegacyPricing\(liveHtml, route\)/);
 assert.match(publisher, /Pricing retirement attempted to change unrelated live Firebase files/);
 assert.match(workflow, /profiles="pricing-retirement"/);
 assert.match(workflow, /pricing-retirement/);
 assert.doesNotMatch(workflow, /firebase deploy --only hosting/);
});
