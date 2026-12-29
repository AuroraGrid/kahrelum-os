'use strict';

// Exact, idempotent copy-only replacements against verified live bytes.
const PAIRS = [
  ["an independent AI assurance and research initiative based in Pakistan with an international outlook.", "an independent AI assurance and research enterprise based in the United States, with a global focus spanning North and South America, Europe, Africa, the Middle East, Asia and Oceania."],
  ["Independent assurance. Evidence-led research. International outlook.", "Independent assurance. Evidence-led research. Global reach."],
];
const BUSINESS = ["KAHRELUM Business is founder-led from Pakistan and provides fixed-scope historical reviews", "KAHRELUM Business is founder-led with a global market focus and provides fixed-scope historical reviews"];
function patchGlobalPositioning(html, route) {
  if (!['/about', '/hasan'].includes(route)) throw new Error('Unapproved global-positioning route: ' + route);
  for (const [before, after] of route === '/about' ? [...PAIRS, BUSINESS] : PAIRS) {
    if (!html.includes(before) && !html.includes(after)) throw new Error('Unexpected live copy on ' + route + ': ' + before);
    html = html.split(before).join(after);
    if (html.includes(before) || !html.includes(after)) throw new Error('Global-positioning replacement failed: ' + route);
  }
  return html;
}
module.exports = { patchGlobalPositioning };
