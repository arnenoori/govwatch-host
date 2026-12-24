const {chromium}=require('playwright');const S=process.argv[2];const base='http://localhost:3100';
const long='The **Navy** announced several awards. * **Lockheed Martin Corp.**, Fort Worth, Texas, is awarded $712,000,000 for F-35 sustainment on 2025-02-18. * **General Dynamics Electric Boat**, Groton, Connecticut, is awarded $43,500,000.\n\nTotals above exclude options.';
const ok={answer:long,sources:[['NAVY'],['AIR FORCE'],['DEFENSE LOGISTICS AGENCY'],['ARMY'],['U.S. SPECIAL OPERATIONS COMMAND']].map(([s],i)=>({score:.8,contract_url:`https://www.defense.gov/News/Contracts/Contract/Article/40696${i}9/`,date:'2025-02-18',section:s}))};
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
(async()=>{const b=await chromium.launch();const log=[];
for(const [n,w,h] of [['phone',390,844],['desktop',1440,900]]){
 const mk=async(handler)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:n=='phone',isMobile:n=='phone'});const p=await c.newPage();p.on('console',m=>['error','warning'].includes(m.type())&&log.push(n+' '+m.text().slice(0,200)));p.on('pageerror',e=>log.push(n+' PAGEERR '+e.message));
  await p.route('https://govwatch.onrender.com/**',handler||(r=>r.abort()));return p};
 const shot=(p,f,full=true)=>p.screenshot({path:`${S}/before/${f}-${n}.png`,fullPage:full});
 const search=async(p,q='Navy contracts')=>{await p.goto(base);await p.locator('input').fill(q);await p.keyboard.press('Enter')};
 let p=await mk();await p.goto(base);await p.waitForTimeout(2600);await shot(p,'home');
 log.push(n+' overflow '+JSON.stringify(await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,table:[...document.querySelectorAll('table')].map(t=>[t.scrollWidth,t.parentElement.clientWidth])[0],bad:[...document.querySelectorAll('a button')].length,input:document.querySelector('input').getAttribute('aria-label')}))));
 await p.goto(base+'/about');await p.waitForTimeout(500);await shot(p,'about');
 await p.goto(base+'/nope');await shot(p,'404');
 p=await mk(r=>new Promise(()=>{}));await search(p);await p.waitForTimeout(700);await shot(p,'loading');
 p=await mk(r=>r.request().method()=='OPTIONS'?r.fulfill({status:204,headers:cors}):r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(ok)}));await search(p);await p.waitForTimeout(900);await shot(p,'results');
 // typing second query, edit in middle
 const i=p.locator('input');await i.focus();await p.evaluate(()=>{window.__n=document.querySelector('input')});await p.keyboard.press('Home');await p.keyboard.type('abc');log.push(n+' typed abc at start -> '+await i.inputValue()+' ; same input node: '+await p.evaluate(()=>window.__n===document.querySelector('input')));
 p=await mk(r=>r.fulfill({status:500,headers:cors,contentType:'application/json',body:JSON.stringify({detail:"404 NOT_FOUND. {'error': {'code': 404, 'message': 'models/text-embedding-004 is not found for API version v1beta', 'status': 'NOT_FOUND'}}"})}));await search(p);await p.waitForTimeout(700);await shot(p,'error-server');
 p=await mk(r=>r.abort());await search(p);await p.waitForTimeout(700);await shot(p,'error-connection');
 p=await mk(r=>r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({answer:"I couldn't find any relevant information about your query in the contracts database.",sources:[]})}));await search(p);await p.waitForTimeout(700);await shot(p,'empty');
 p=await mk(r=>r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({answer:'Hi <img src=x onerror="window.__xss=1">',sources:ok.sources})}));await search(p);await p.waitForTimeout(900);log.push(n+' html in answer executed: '+await p.evaluate(()=>window.__xss));
}
console.log(log.join('\n'));await b.close()})();
