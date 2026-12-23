'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mirrors=[
['/index.md','https://kahrelum.com/'],
['/pilot-page.md','https://kahrelum.com/pilot'],
['/ai-discovery/assurance.md','https://kahrelum.com/assurance'],
['/ai-discovery/investigations.md','https://kahrelum.com/investigations'],
['/ai-discovery/forecasting.md','https://kahrelum.com/forecasting'],
['/ai-discovery/evidence-scorecard.md','https://kahrelum.com/evidence-scorecard'],
['/ai-discovery/insights.md','https://kahrelum.com/insights'],
['/ai-discovery/digital-id.md','https://kahrelum.com/digital-id'],
['/ai-discovery/os.md','https://kahrelum.com/os'],
['/ai-discovery/sports.md','https://kahrelum.com/sports'],
['/ai-discovery/nfl-deadline-2026.md','https://kahrelum.com/nfl/deadline-watch-2026'],
['/ai-discovery/nvidia-chip-custody.md','https://kahrelum.com/insights/nvidia-megaspeed-chip-custody'],
['/ai-discovery/glossary.md','https://kahrelum.com/ai-discovery/glossary.md']
];
test('real Firebase REST Hosting config extends only Markdown response headers and preserves all original settings',()=>{
 const {prepareMarkdownHostingConfig,MARKDOWN_CANONICALS}=require('../scripts/site-completion.cjs');
 assert.deepEqual(MARKDOWN_CANONICALS,mirrors);
 const initial={cleanUrls:true,rewrites:[{glob:'/api/v1',path:'/data/api/v1/index.json'}],headers:[{glob:'/foo',headers:{'Cache-Control':'max-age=1800'}}]};
 const before=JSON.stringify(initial);
 const result=prepareMarkdownHostingConfig(initial);
 assert.equal(JSON.stringify(initial),before,'must not mutate existing config');
 assert.deepEqual(result.rewrites,initial.rewrites);
 assert.deepEqual(result.headers[0],initial.headers[0]);
 for(const [route,canonical] of mirrors){
   const found=result.headers.find(x=>x.glob===route);
   assert.ok(found,'missing exact Markdown header '+route);
   assert.equal(found.headers['Content-Type'],'text/markdown; charset=utf-8');
   assert.equal(found.headers.Link,'<'+canonical+'>; rel="canonical"');
 }
 assert.deepEqual(prepareMarkdownHostingConfig(result),result,'idempotent new config');
 assert.throws(()=>prepareMarkdownHostingConfig({...initial,headers:[{glob:'/index.md',headers:{Link:'<https://evil.example>; rel="canonical"'}}]}));
});
test('SEO titles, source boundaries and commercial content are corrected without third party claims',()=>{
 const insights=read('insights.html');
 const title=insights.match(/<title>([^<]+)<\/title>/)[1];
 assert.ok(title.length>=30&&title.length<=60,title);
 assert.match(insights,/property="og:title" content="KAHRELUM Insights/i);
 assert.match(insights,/name="twitter:title" content="KAHRELUM Insights/i);
 const home=read('index.html');
 assert.doesNotMatch(home,/Official results and final accuracy remain pending until verified/);
 for(const page of ['nfl/deadline-watch-2026.html','election-data/index.html']){
  const html=read(page);
  assert.match(html,/id="site-completion-clarifications"/,page);
  assert.match(html,/source|historical|verification/i,page);
 }
});
test('scoped Firebase can release metadata and an audited header-only config delta without touching forecasts or images',()=>{
 const pub=read('scripts/firebase-overlay-release.cjs'),workflow=read('.github/workflows/firebase-scoped-release.yml');
 const profile=pub.match(/  'site-completion': \{([\s\S]*?)\n  \},/)?.[1];
 assert.ok(profile);
 assert.doesNotMatch(profile,/\.png|candidate-portraits|forecast-ledger|BASELINE_LOCK/);
 assert.match(profile,/includeHomepage: false/);
 assert.match(pub,/prepareMarkdownHostingConfig/);
 assert.match(pub,/Site completion attempted to replace an unrelated Firebase file/);
 assert.match(pub,/expectedConfigHash/);
 assert.match(pub,/verifyMarkdownResponseHeaders/);
 assert.match(workflow,/site-completion/);
 assert.match(read('scripts/deploy-unified-firebase.ps1'),/"site-completion"/);
});
test('headless browser QA has viewport and navigation, no credential or form submission behaviour',()=>{
 const source=read('scripts/site-completion-browser-qa.cjs');
 for(const n of ['320','390','768','1280','scrollWidth','document.documentElement','site-mobile-menu','pilotInquiry'])assert.ok(source.includes(n));
 assert.doesNotMatch(source,/\.submit\(|dispatchEvent\(new Event\('submit'/);
 assert.match(read('.github/workflows/firebase-scoped-release.yml'),/site-completion-browser-qa\.cjs/);
});

test('narrow viewports make multi-column data tables independently scrollable without hiding body overflow',()=>{
 const css=read('site-shell.css');
 assert.match(css,/@media\s*\(max-width:\s*640px\)/);
 assert.match(css,/main table\s*\{/);
 assert.match(css,/overflow-x:\s*auto/);
 assert.match(css,/overscroll-behavior-inline:\s*contain/);
 const pub=read('scripts/firebase-overlay-release.cjs');
 assert.match(pub,/'site-completion':\s*\{[\s\S]{0,500}'site-shell\.css'/);
 assert.match(pub,/Site completion attempted to replace an unrelated Firebase file/);
});

test('all 13 public Markdown canonical mirrors have complete honest dated frontmatter',()=>{
 const docs=['index.md','pilot-page.md',...[
  'assurance','digital-id','evidence-scorecard','forecasting','glossary','insights',
  'investigations','nfl-deadline-2026','nvidia-chip-custody','os','sports'
 ].map(x=>'ai-discovery/'+x+'.md')];
 assert.equal(docs.length,13);
 for(const doc of docs){
  const body=read(doc).replace(/\r\n/g,'\n'),front=body.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
  assert.ok(front,doc+' missing YAML frontmatter');
  for(const field of ['title','canonical','description','last_updated'])assert.match(front,new RegExp('^'+field+':\\s*".+"','m'),doc+' missing '+field);
  assert.match(front,doc==='index.md'?/^last_updated: "2026-12-09"$/m:/^last_updated: "2026-11-12"$/m);
  assert.match(body,/## Sitemap/);
 }
 const pub=read('scripts/firebase-overlay-release.cjs');
 const segment=pub.match(/  'site-completion': \{([\s\S]*?)\n  \},/)?.[1]||'';
 assert.match(segment,/index\.md/);
 assert.match(segment,/pilot-page\.md/);
 assert.match(segment,/ai-discovery\/assurance\.md/);
});
test('election-data page is substantive, source-cautious, and has a concise SEO description',()=>{
 const h=read('election-data/index.html'),desc=h.match(/<meta name="description" content="([^"]+)"/)?.[1]||'';
 assert.ok(desc.length>=70&&desc.length<=160,desc.length);
 assert.match(h,/id="site-final-reading-notes"/);
 assert.match(h,/not.*certif|unofficial/i);
 const words=h.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ').trim().split(/\s+/);
 assert.ok(words.length>=600,'thin page: '+words.length+' words');
});


test('site-completion allowlist includes all canonical Markdown mirrors without permitting images or forecast mutations',()=>{
 const {MARKDOWN_CANONICALS,siteCompletionAllowedPaths}=require('../scripts/site-completion.cjs');
 const allowed=siteCompletionAllowedPaths();
 assert.ok(allowed instanceof Set);
 assert.equal(MARKDOWN_CANONICALS.length,13);
 for(const [url] of MARKDOWN_CANONICALS)assert.ok(allowed.has(url),'Missing exact Markdown mirror '+url);
 for(const url of ['/index.html','/insights.html','/nfl/deadline-watch-2026.html','/election-data/index.html','/site-shell.css','/sitemap.xml'])assert.ok(allowed.has(url),'Missing HTML/CSS '+url);
 for(const url of ['/assets/social/og-home.png','/nfl/forecast-ledger.json','/election/candidate-portraits.json','/api/v1'])assert.equal(allowed.has(url),false,'Unsafe path '+url);
 const pub=read('scripts/firebase-overlay-release.cjs');
 assert.match(pub,/siteCompletionAllowedPaths\(\)/);
 assert.match(pub,/Unexpected site completion changed paths/);
});


test('Hosting config guard accepts harmless key-order normalization but blocks actual config drift',()=>{
 const {configsSemanticallyEqual}=require('../scripts/site-completion.cjs');
 const base={
  cleanUrls:true,
  rewrites:[{glob:'/api/v1',path:'/data/api/v1/index.json'}],
  headers:[{glob:'/index.md',headers:{'Content-Type':'text/markdown; charset=utf-8',Link:'<https://kahrelum.com/>; rel="canonical"'}}]
 };
 const reordered={
  headers:[{headers:{Link:'<https://kahrelum.com/>; rel="canonical"','Content-Type':'text/markdown; charset=utf-8'},glob:'/index.md'}],
  rewrites:[{path:'/data/api/v1/index.json',glob:'/api/v1'}],
  cleanUrls:true
 };
 assert.notEqual(JSON.stringify(base),JSON.stringify(reordered),'raw serialization must differ to recreate regression');
 assert.equal(configsSemanticallyEqual(base,reordered),true,'same semantic config must pass');
 assert.equal(configsSemanticallyEqual(base,{...reordered,cleanUrls:false}),false,'actual policy drift must fail');
 assert.equal(configsSemanticallyEqual(base,{...reordered,headers:[]}),false,'removing Markdown response headers must fail');
 assert.equal(configsSemanticallyEqual(base,{...reordered,rewrites:[{glob:'/api/v1',path:'/different'}]}),false,'changed API rewrite must fail');
 const pub=read('scripts/firebase-overlay-release.cjs');
 assert.match(pub,/configsSemanticallyEqual\(live\.config,\s*receipt\.baseConfig\)/);
 assert.match(pub,/Production Hosting configuration changed after preview/);
});

test('Insights adds vetted November investigations without changing its original analysis cards',()=>{
 const {patchCompletionPage}=require('../scripts/site-completion.cjs');
 const head='<head><link rel="canonical" href="https://kahrelum.com/insights"><title>Insights</title><meta property="og:title" content="KAHRELUM Insights"><meta name="twitter:title" content="KAHRELUM Insights"></head>';
 const original='<section><h2>Latest articles</h2><article id="original">Frozen 2026 research</article></section>';
 const recent='<section id="recent-investigations-20261117"><h2>Recently published investigations</h2><a href="/investigations/ca-001">CA-001</a><a href="/investigations/tsds-watchlist-97-claim">TSDS</a><a href="/investigations/air-02">AIR-02</a></section>';
 const live=head+'<main>'+original+'</main><footer>Preserved evidence</footer>';
 const publication='<p class="dateline" id="intelligence-publication-20261117">Follow <a href="/intelligence">KAHRELUM Intelligence</a>. Subscriptions by Substack.</p>';
 const source=head+'<main>'+publication+recent+'<section><h2>Selected analysis and forecasts</h2><article id="original">Frozen 2026 research</article></section></main>';
 const result=patchCompletionPage(live,source,'/insights');
 assert.ok(result.includes(recent),'published crosslinks remain intact');
 assert.ok(result.includes(publication),'publication crosslink added without changing historical cards');
 assert.ok(result.includes('Selected analysis and forecasts'),'dated older articles are not called latest');
 assert.ok(result.includes('Frozen 2026 research'),'original research preserved');
 assert.ok(result.includes('<footer>Preserved evidence</footer>'),'footer and other records unchanged');
 assert.equal(result.split('recent-investigations-20261117').length,2,'one recent section');
 assert.equal(patchCompletionPage(result,source,'/insights'),result,'repeat release is idempotent');
});
test('Insights rejects duplicate or unreviewed replacement of the dated discovery links',()=>{
 const {patchCompletionPage}=require('../scripts/site-completion.cjs');
 const h='<head><link rel="canonical" href="https://kahrelum.com/insights"><title>Insights</title><meta property="og:title" content="KAHRELUM Insights"><meta name="twitter:title" content="KAHRELUM Insights"></head>';
 const original='<section><h2>Latest articles</h2>Historical articles</section>';
 const marker='<section id="recent-investigations-20261117"><h2>Recently published investigations</h2><a href="/investigations/ca-001">CA-001</a><a href="/investigations/tsds-watchlist-97-claim">TSDS</a><a href="/investigations/air-02">AIR-02</a></section>';
 const src=h+'<main>'+marker+original+'</main>';
 assert.throws(()=>patchCompletionPage(h+'<main>'+marker+marker+original+'</main>',src,'/insights'),/Duplicate|Conflicting/);
 assert.throws(()=>patchCompletionPage(h+'<main>'+original+'</main>',h+'<main>'+original+'</main>','/insights'),/Missing|source|candidate/);
});
test('Insights canonical source links only to already published investigation routes',()=>{
 const html=read('insights.html');
 for(const route of ['/investigations/ca-001','/investigations/tsds-watchlist-97-claim','/investigations/air-02']){
   assert.ok(html.includes('href="'+route+'"'),route);
 }
 assert.match(html,/id="recent-investigations-20261117"/);
 assert.equal(html.includes('<h2>Latest articles</h2>'),false);
});


test('Insights safely publishes its Intelligence subscription discovery link without altering article history',()=>{
 const {patchCompletionPage}=require('../scripts/site-completion.cjs');
 const source=read('insights.html');
 const marker='<p class="dateline" id="intelligence-publication-20261117">';
 const start=source.indexOf(marker);
 assert.ok(start>=0,'new dated Intelligence publication link must exist in source');
 const end=source.indexOf('</p>',start);
 assert.ok(end>start);
 const snippet=source.slice(start,end+4);
 assert.ok(snippet.includes('href="/intelligence"'),'link must stay on owned site');
 assert.ok(snippet.includes('Substack'),'publisher provider must be transparent');
 const sep=source.slice(end+4).match(/^\r?\n/)?.[0];
 assert.ok(sep,'publication divider is a single source-authorized newline');
 const live=source.slice(0,start)+source.slice(end+4+sep.length);
 assert.notEqual(live,source,'fixture starts with missing link');
 const result=patchCompletionPage(live,source,'/insights');
 assert.equal(result,source,'patch inserts only one exact reviewed paragraph');
 assert.equal(patchCompletionPage(result,source,'/insights'),source,'repeat release is idempotent');
 const conflict=live.replace('<section id="recent-investigations-20261117"',
  marker+'Conflicting live text</p>\n<section id="recent-investigations-20261117"');
 assert.throws(()=>patchCompletionPage(conflict,source,'/insights'),/Conflicting|unexpected|review/i);
});
