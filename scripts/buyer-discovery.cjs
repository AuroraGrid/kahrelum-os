'use strict';

// Source-pinned, non-destructive patching of the current Firebase production HTML.
// Never build the buyer pages from a stale repository copy.
const origin='https://kahrelum.com';
const organization={
  '@type':'Organization',
  '@id':origin+'/#organization',
  name:'KAHRELUM',
  url:origin+'/',
  description:'Independent, operator-assisted historical AI decision assurance, public-source research and forecasting.',
  founder:{'@type':'Person',name:'Hasan Raza Kazmi'},
  sameAs:['https://github.com/AuroraGrid/kahrelum-os','https://www.linkedin.com/in/hasan-raza-kazmi']
};
const webSite={
  '@type':'WebSite','@id':origin+'/#website',name:'KAHRELUM',
  url:origin+'/',publisher:{'@id':origin+'/#organization'}
};
const service={
  '@type':'Service','@id':origin+'/pilot#service',
  name:'KAHRELUM historical AI decision review',
  serviceType:'Retrospective AI decision assurance',
  url:origin+'/pilot',
  description:'Operator-assisted review of authorized, de-identified closed historical decisions. No production integration, certification, or guaranteed performance.',
  provider:{'@id':origin+'/#organization'},
  offers:[
    {'@type':'Offer',name:'Fit Check: three historical cases',price:'750',priceCurrency:'USD',url:origin+'/pilot#request'},
    {'@type':'Offer',name:'Founding Pilot: up to ten historical decisions',price:'2500',priceCurrency:'USD',url:origin+'/pilot#request'}
  ]
};
function injectHead(html,marker,fragment){
 if(html.includes(marker))return html;
 if(html.split('</head>').length!==2)throw new Error('Expected one HTML head closing tag');
 return html.replace('</head>',fragment+'</head>');
}
function patchBuyerPage(route,html){
 if(!['/','/pilot'].includes(route)||typeof html!=='string')throw new Error('Unexpected buyer discovery route');
 const canonical='<link rel="canonical" href="'+origin+(route==='/'?'/':route)+'">';
 if(!html.includes(canonical))throw new Error('Unverified canonical live page: '+route);
 let result=html;
 const schema={'@context':'https://schema.org','@graph':route==='/'?[organization,webSite]:[organization,service]};
 const marker='id="kahrelum-buyer-discovery-schema"';
 result=injectHead(result,marker,'<script type="application/ld+json" '+marker+'>'+JSON.stringify(schema)+'</script>\n');
 result=injectHead(result,'rel="describedby" href="/llms.txt"','<link rel="describedby" href="/llms.txt">\n');
 const mirror=route==='/'?'/index.md':'/pilot-page.md';
 result=injectHead(result,'rel="alternate" type="text/markdown" href="'+mirror+'"','<link rel="alternate" type="text/markdown" href="'+mirror+'">\n');
 if(!/name="robots"/i.test(result)){
   result=injectHead(result,'name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"','<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">\n');
 }
 if(route==='/pilot'){
   const oldDescription='<meta name="description" content="Fixed-scope, operator-assisted historical AI decision review.">';
   const newDescription='<meta name="description" content="Review three authorized historical AI decisions for $750, or up to ten for $2,500. Independent evidence-to-decision records, no production access required.">';
   if(result.includes(oldDescription))result=result.replace(oldDescription,newDescription);
   else {
     // Preserve the exact approved buyer-conversion description, without treating
     // arbitrary changed metadata as authorized.
     const approvedGrowthDescription='<meta name="description" content="Review three authorized historical AI decisions for $750. Trace evidence, policy and escalation gaps in a fixed-scope Fit Check. No production access.">';
     if(!result.includes(newDescription) && !result.includes(approvedGrowthDescription)) {
       throw new Error('Pilot description anchor changed; refusing stale overwrite');
     }
   }
   const oldLink='<a class="secondary" href="/demo">Inspect the synthetic deliverable</a>';
   const newLinks=oldLink+
      '<a class="secondary" href="/opticodds-market-integrity">Market integrity demonstration</a>'+
      '<a class="secondary" href="/ai-intelligence-evaluation-2026">AI evaluation scorecard</a>'+
      '<a class="secondary" href="mailto:hasan@kahrelum.com?subject=KAHRELUM%20Fit%20Check%20Inquiry">Email a Fit Check inquiry</a>';
   const reviewedSample='<a class="secondary" href="/sample">Inspect the three-case synthetic retrospective report</a>';
   const reviewedDirect='">Email KAHRELUM directly (review and press Send)</a>. Or use the detailed email-draft form below. Neither option automatically transmits or stores an inquiry on this website.';
   const reviewedMailPrefix='<a href="mailto:hasan@kahrelum.com?subject=KAHRELUM%20Fit%20Check%20inquiry&amp;body=Hello%20KAHRELUM%2C%0A%0AI%27d%20like%20to%20discuss%20a%20%24750%20Fit%20Check%20for%20one%20historical%20AI-assisted%20decision%20workflow.%0A%0AI%20will%20not%20include%20confidential%20records%20or%20credentials.';
   const once=fragment=>result.split(fragment).length===2;
   const count=fragment=>result.split(fragment).length-1;
   // The reviewed #142 path is already complete; preserve it without old supplemental links.
   if(once(reviewedSample)&&once(reviewedMailPrefix+reviewedDirect)&&once('id="pilotInquiry"')&&!result.includes(oldLink))return result;
   if(once(oldLink)&&!result.includes('/opticodds-market-integrity'))result=result.replace(oldLink,newLinks);
   else if(!once(newLinks)||count(oldLink)!==1)throw new Error('Pilot CTA anchor changed; refusing speculative patch');
 }
 return result;
}
module.exports={patchBuyerPage};
