const $=s=>document.querySelector(s);
const D={name:'',email:'',key:'',model:'gemini-2.5-flash',port:'',cities:'Lucknow, Kanpur',types:'restaurant, cafe, bakery, hairdresser, beauty, dentist, clinic, gym',kw:'website, web developer, landing page, wordpress, shopify',price:'landing page from INR 6,000; 5-page website from INR 18,000',lang:'simple, polite English',es:'',et:'',ek:'',cap:'10',tt:'',tc:'',ao:'no'};
let C,L,TAB='find',LOG='',MF=null,FILTER='all';
try{C={...D,...JSON.parse(localStorage.ch_cfg||'{}')};L=JSON.parse(localStorage.ch_leads||'[]')}catch(e){C={...D};L=[]}
const save=()=>{try{localStorage.ch_cfg=JSON.stringify(C);localStorage.ch_leads=JSON.stringify(L)}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const strip=h=>(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const EM=/[\w.+-]+@[\w-]+\.[\w.-]+/;
const get=id=>L.find(l=>l.id==id);
const th=(l,d,x,s,v)=>{(l.th=l.th||[]).push({d,t:Date.now(),s:s||'',x,v:v||''})};
function mob(p){for(const x of(p||'').split(/[;,\/]/)){let d=x.replace(/\D/g,'');if(d.length==12&&d.startsWith('91'))d=d.slice(2);else if(d.length==11&&d[0]=='0')d=d.slice(1);if(d.length==10&&'6789'.includes(d[0]))return'91'+d}return''}
const foreign=p=>/^\s*\+/.test(p||'')&&!/^\s*\+91/.test(p||'');
const log=t=>{LOG+=t+'\n';const e=$('#log');if(e)e.textContent=LOG};
const add=l=>{if(L.find(x=>x.id==l.id))return 0;L.push({status:'new',...l});return 1};
async function jget(u){const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}

/* ---- Native layer (Capacitor plugins). Every call is optional, so the same page also works in a normal browser ---- */
const CAP=window.Capacitor;
const P=n=>(CAP&&CAP.Plugins&&CAP.Plugins[n])||null;
const pl=(n,m,a)=>{try{const p=P(n);if(p&&p[m])Promise.resolve(p[m](a)).catch(()=>{})}catch(e){}};
const hap=k=>k=='ok'?pl('Haptics','notification',{type:'SUCCESS'}):k=='er'?pl('Haptics','notification',{type:'ERROR'}):pl('Haptics','impact',{style:'LIGHT'});
async function copy(t){try{const c=P('Clipboard');if(c){await c.write({string:t});return}}catch(e){}await navigator.clipboard.writeText(t)}
async function shareTxt(title,text){
  try{const s=P('Share');if(s){await s.share({title,text,dialogTitle:title});return true}
    if(navigator.share){await navigator.share({title,text});return true}}
  catch(e){if(/cancel|abort|dismiss/i.test((e&&(e.message||e.name))||''))return true}
  await copy(text);return false}
function openUrl(u){try{const b=P('Browser');if(b){b.open({url:u});return}}catch(e){}window.open(u,'_blank')}

/* ---- Icons + feedback UI ---- */
const ic=(n,s=20)=>'<svg class=i width='+s+' height='+s+' viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.75 stroke-linecap=round stroke-linejoin=round aria-hidden=true>'+(IC[n]||'')+'</svg>';
function toast(m,k){const box=$('#tt');while(box.children.length>=3)box.firstChild.remove();
  const t=document.createElement('div');t.className='toast '+(k||'');t.setAttribute('role',k=='er'?'alert':'status');
  t.innerHTML=ic(k=='ok'?'circle-check':k=='er'?'triangle-alert':'info',20)+'<span></span>';t.lastChild.textContent=m;box.appendChild(t);hap(k);
  const rm=()=>{t.classList.add('out');setTimeout(()=>t.remove(),350)};t.onclick=rm;setTimeout(rm,k=='er'?5500:3200)}
const ok=m=>toast(m,'ok'),er=m=>toast(m,'er');
/* confirm / prompt replacements (native ones are white Android dialogs) */
function ask(title,body,okLabel,input){return new Promise(res=>{const d=$('#q'),i=$('#qi');
  $('#qt').textContent=title;$('#qb').textContent=body||'';$('#qok').textContent=okLabel||'OK';
  i.style.display=input?'':'none';i.value='';i.placeholder=input||'';d.returnValue='';
  d.onclose=()=>res(d.returnValue=='ok'?(input?i.value.trim():true):(input?null:false));
  d.showModal();if(input)setTimeout(()=>i.focus(),60)})}
const lbl=(b,t,busy)=>{if(!b)return;const s=b.querySelector('.l');if(!s)return;s.textContent=t;s.classList.toggle('shiny',!!busy)};

/* ---- Gemini (called straight from your browser with your own free key) ---- */
let last=0;
async function ai(prompt,o={}){
  let tools=o.tools;
  for(let i=0;i<4;i++){
    if(STOP||(o.until&&Date.now()>o.until))throw new Error('stopped');
    const w=6500-(Date.now()-last);if(w>0)await sleep(w);last=Date.now();
    const body={contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:o.temp??.5}};
    if(o.sys)body.systemInstruction={parts:[{text:o.sys}]};if(tools)body.tools=tools;
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+C.model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':C.key},body:JSON.stringify(body)});
    if(r.ok){const j=await r.json();return(j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim()}
    if(r.status==400&&tools&&!o.strict){tools=null;continue}
    if(r.status==429||r.status>=500){if(o.until&&Date.now()+15000*(i+1)>o.until)throw new Error('time up (rate limit)');await sleep(15000*(i+1));continue}
    throw new Error('Gemini '+r.status+': '+(await r.text()).slice(0,140));
  }
  throw new Error('Gemini busy - thodi der baad try karo');
}

/* ---- Platform agents: every platform is its own agent with its own time budget ---- */
let STOP=false,PS={},RUN=0;
const live=dl=>!STOP&&Date.now()<dl;
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}};

/* Direct agents: public APIs, no AI needed */
async function hn(dl){let n=0;
  for(const k of list(C.kw))for(let pg=0;pg<3;pg++){if(!live(dl))return n;
    try{const r=await jget('https://hn.algolia.com/api/v1/search_by_date?tags=comment&hitsPerPage=40&page='+pg+'&query='+encodeURIComponent('seeking freelancer '+k));
      for(const h of r.hits){const t=strip(h.comment_text);if(!t.toLowerCase().slice(0,120).includes('seeking freelancer'))continue;const m=t.match(EM);
        n+=add({id:'hn:'+h.objectID,src:'HackerNews',kind:'post',name:t.slice(0,80),email:m?m[0]:'',url:'https://news.ycombinator.com/item?id='+h.objectID,text:t.slice(0,1500),score:55+(m?15:0)})}
      if(!r.hits.length)break;
    }catch(e){log('HackerNews: '+e.message);break}}
  return n}
async function masto(dl){let n=0;const kw=list(C.kw).map(x=>x.toLowerCase()).concat(['website','web developer']);
  for(const inst of['mastodon.social','fosstodon.org'])for(const tag of['hiring','fedihire','webdev']){if(!live(dl))return n;try{
    const r=await jget('https://'+inst+'/api/v1/timelines/tag/'+tag+'?limit=30');
    for(const s of r){const t=strip(s.content),tl=t.toLowerCase();if(!kw.some(k=>tl.includes(k))||!/hiring|looking for|need|seeking|wanted/.test(tl))continue;const m=t.match(EM);
      n+=add({id:'masto:'+s.id+'@'+inst,src:'Mastodon',kind:'post',name:t.slice(0,80),email:m?m[0]:'',phone:'@'+s.account.acct,url:s.url,text:t.slice(0,1500),score:50+(m?15:0)+(/budget|\$|₹|paid/.test(tl)?10:0)})}
  }catch(e){log('Mastodon '+inst+': '+e.message)}}
  return n}
async function reddit(dl){let n=0;const kw=list(C.kw).map(x=>x.toLowerCase()).concat(['website','web developer','web dev']);
  for(const s of['forhire','DoneDirtCheap','slavelabour','hiring']){let after='';
    for(let pg=0;pg<3;pg++){if(!live(dl))return n;
      try{const r=await jget('https://www.reddit.com/r/'+s+'/new.json?limit=50&raw_json=1'+(after?'&after='+after:''));
        for(const c of r.data.children){const d=c.data,t=d.title+' '+(d.selftext||''),tl=t.toLowerCase();
          if(/\[for hire\]/.test(tl)||!/hiring|looking for|need|seeking|wanted|\[task\]/.test(tl)||!kw.some(k=>tl.includes(k)))continue;
          const m=t.match(EM);n+=add({id:'reddit:'+d.id,src:'Reddit · r/'+s,kind:'post',name:d.title.slice(0,80),email:m?m[0]:'',url:'https://www.reddit.com'+d.permalink,text:t.slice(0,1500),score:50+(m?15:0)+(/budget|\$|₹|paid/.test(tl)?10:0)})}
        after=r.data.after;if(!after)break;
      }catch(e){log('Reddit r/'+s+': '+e.message);break}}}
  return n}
async function ovp(q){for(const u of['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
  try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});const t=await r.text();if(r.ok&&t.trim()[0]=='{')return JSON.parse(t)}catch(e){}await sleep(4000)}return null}
async function local(dl){const T=list(C.types).join('|');let n=0;
  for(const city of list(C.cities)){if(!live(dl))return n;let aid=null;
    try{const g=await jget('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q='+encodeURIComponent(city));
      const rel=g.find(x=>x.osm_type=='relation'),way=g.find(x=>x.osm_type=='way');aid=rel?3600000000+Number(rel.osm_id):way?2400000000+Number(way.osm_id):null}catch(e){}
    await sleep(1200);if(!aid){log(city+': city nahi mila (spelling check karo)');continue}
    for(const ws of[0,1]){if(!live(dl))return n;const f=ws?'["website"]':'[!"website"][!"contact:website"]';
      const q='[out:json][timeout:40];area('+aid+')->.a;('+['amenity','shop','craft'].map(k=>'nwr["name"]["'+k+'"~"^('+T+')$"]'+f+'(area.a);').join('')+');out tags 80;';
      const r=await ovp(q);if(!r){log(city+': Overpass busy, baad me try karo');continue}
      for(const e of(ws?r.elements.slice(0,25):r.elements)){const g=e.tags,ph=g.phone||g['contact:phone']||'';if(foreign(ph))continue;
        const em=g.email||g['contact:email']||'',web=g.website||'',reach=(em?20:0)+(ph?10:0);
        n+=add({id:'osm:'+e.type+':'+e.id,src:'Local · '+city,kind:'local',name:g.name,email:em,phone:ph,web,text:(g.amenity||g.shop||g.craft)+' in '+city,
          score:web?55+reach:45+reach+((em||ph)?10:-15),note:web?'Website hai - Pitch dabane par AI check karega':'Website nahi mili - Google Maps par verify karo'})}}}
  return n}

/* AI-search agent: Gemini + Google Search limited to one platform's domain, repeats with new keywords/cities until time is up
   or two rounds in a row find nothing new. Results are only kept if the link really is on that platform's domain. */
const jarr=t=>{const a=t.indexOf('['),b=t.lastIndexOf(']');if(a<0||b<a)return[];try{const r=JSON.parse(t.slice(a,b+1));return Array.isArray(r)?r:[]}catch(e){return[]}};
async function aiAgent(dl,p){
  if(!C.key)throw new Error('Gemini key chahiye (Settings)');
  const kws=list(C.kw),cities=list(C.cities),types=list(C.types),seen=[];let n=0,dry=0,i=0;
  while(live(dl)&&dry<2){
    const k=kws[i%kws.length]||'website',city=cities[i%cities.length]||'India',ty=types[i%types.length]||'business';i++;
    const skip=seen.length?' Already found, skip these: '+seen.slice(-12).join(' ')+'.':'';
    const q=p.m=='biz'
      ?'Use Google Search. Find up to 8 local businesses in '+city+', India of type "'+ty+'" that are listed on '+p.name+' (search with site:'+p.d[0]+') and that have NO website or an outdated one.'
      :'Use Google Search. Find up to 8 RECENT public '+p.name+' posts or listings (search with site:'+p.d[0]+') where someone is looking to hire a freelancer or agency for: '+k+'.';
    let out;
    try{out=await ai(q+skip+' Only include things you actually found in the search results; never invent URLs, emails or phone numbers. Return ONLY a JSON array like [{"title":"","url":"https://...","contact":"email or phone only if publicly shown, else empty","summary":"one line"}], or [] if nothing.',{tools:[{google_search:{}}],strict:1,temp:.2,until:dl})}
    catch(e){if(/^stopped|^time up/.test(e.message))break;throw e}
    let got=0;
    for(const r of jarr(out)){const u=String(r.url||'').split('#')[0];if(!/^https?:\/\//.test(u)||!p.d.some(d=>hostOf(u).endsWith(d))||seen.includes(u))continue;seen.push(u);
      const c=String(r.contact||''),em=(c+' '+(r.summary||'')).match(EM),ph=mob(c)?c.replace(/[^\d+ ]/g,'').trim():'';
      got+=add({id:'ai:'+u,src:p.name+' · AI search',kind:p.m=='biz'?'local':'post',name:String(r.title||u).slice(0,80),email:em?em[0]:'',phone:ph,url:u,
        text:String(r.summary||'').slice(0,1500)+(p.m=='biz'?' ('+ty+' in '+city+')':''),ai:1,score:(p.m=='biz'?45:50)+(em?15:0)+(ph?10:0),note:'AI search result - link kholke verify karo'})}
    n+=got;dry=got?0:dry+1}
  return n}

/* Platform list. t:'api' = direct agent, t:'ai' = AI-search agent. m:'hire' = hiring posts, 'biz' = businesses with weak/no website. */
const PL=[
 {id:'hn',name:'HackerNews',g:'Communities',t:'api',fn:hn,on:1,def:1,ds:'"Seeking freelancer" posts'},
 {id:'masto',name:'Mastodon',g:'Communities',t:'api',fn:masto,on:1,def:1,ds:'#hiring, #fedihire, #webdev'},
 {id:'reddit',name:'Reddit',g:'Communities',t:'api',fn:reddit,on:1,def:1,ds:'r/forhire, r/DoneDirtCheap, r/slavelabour, r/hiring'},
 {id:'osm',name:'Local businesses (OpenStreetMap)',g:'Local business directories',t:'api',fn:local,on:1,def:2,ds:'Your cities + business types'}];
const AI=(id,name,g,d,m,ds)=>PL.push({id,name,g,t:'ai',m:m||'hire',d:[].concat(d),fn:aiAgent,on:0,def:2,ds:ds||'Hiring posts and listings'});
AI('upwork','Upwork','Freelance marketplaces','upwork.com');
AI('freelancer','Freelancer.com','Freelance marketplaces','freelancer.com');
AI('pph','PeoplePerHour','Freelance marketplaces','peopleperhour.com');
AI('guru','Guru','Freelance marketplaces','guru.com');
AI('truelancer','Truelancer','Freelance marketplaces','truelancer.com','hire','India-focused projects');
AI('fiverr','Fiverr','Freelance marketplaces','fiverr.com','hire','Buyer requests are mostly private, few results');
AI('linkedin','LinkedIn','Social','linkedin.com','hire','Public hiring posts and jobs');
AI('x','X (Twitter)','Social',['x.com','twitter.com'],'hire','Public "need a developer" posts');
AI('facebook','Facebook','Social','facebook.com','hire','Public groups and pages only');
AI('instagram','Instagram','Social','instagram.com','biz','Business pages with no website');
AI('indeed','Indeed','Job boards','indeed.com');
AI('naukri','Naukri','Job boards','naukri.com');
AI('wellfound','Wellfound','Job boards','wellfound.com','hire','Startup jobs and gigs');
AI('remoteok','RemoteOK','Job boards','remoteok.com');
AI('wwr','We Work Remotely','Job boards','weworkremotely.com');
AI('internshala','Internshala','Job boards','internshala.com','hire','Freelance projects');
AI('indiehackers','Indie Hackers','Communities','indiehackers.com','hire','Founders looking for help');
AI('dribbble','Dribbble','Communities','dribbble.com','hire','Design/dev job posts');
AI('behance','Behance','Communities','behance.net','hire','Job list');
AI('gmaps','Google Maps','Local business directories','google.com','biz','Businesses with no website');
AI('justdial','Justdial','Local business directories','justdial.com','biz','Listings with no website');
AI('indiamart','IndiaMART','Local business directories','indiamart.com','biz','Sellers with weak web presence');
AI('sulekha','Sulekha','Local business directories','sulekha.com','biz','Local service providers');
AI('practo','Practo','Local business directories','practo.com','biz','Clinics and doctors');
AI('zomato','Zomato','Local business directories','zomato.com','biz','Restaurants and cafes');

const pcfg=p=>({on:!!p.on,m:p.def,...((C.plat||{})[p.id]||{})});
const selected=()=>PL.filter(p=>pcfg(p).on);
/* api agents run side by side; AI agents run one after another (they share Gemini's rate limit) */
const est=()=>{const s=selected();return Math.max(0,...s.filter(p=>p.t=='api').map(p=>pcfg(p).m),s.filter(p=>p.t=='ai').reduce((x,p)=>x+pcfg(p).m,0))};
const fmtT=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function progHtml(){const ks=Object.keys(PS);if(!ks.length)return'';
  return'<div class=tile style="padding:4px 16px">'+ks.map(id=>{const p=PL.find(x=>x.id==id),s=PS[id];
    const c=s.st=='run'?'<span class="chip dot new">'+fmtT(s.end-Date.now())+'</span>':s.st=='wait'?'<span class=chip>queued</span>':s.st=='err'?'<span class=chip style="color:var(--err);border-color:rgba(255,107,107,.4)">error</span>':s.st=='stop'?'<span class=chip>stopped</span>':'<span class="chip sent">done</span>';
    return'<div class=pr><span class=pn>'+esc(p.name)+'</span><span class=s style="margin:0 10px"'+(s.msg?' title="'+esc(s.msg)+'"':'')+'>+'+s.n+'</span>'+c+'</div>'}).join('')+'</div>'}
const drawProg=()=>{const e=$('#prog');if(e)e.innerHTML=progHtml()};
function setStop(on){RUN=on;const e=$('#stop');if(e)e.hidden=!on}
function stopAll(){STOP=true;toast('Rok raha hoon…')}
async function findAll(){const sel=selected();STOP=false;PS={};sel.forEach(p=>PS[p.id]={st:'wait',n:0});drawProg();
  const tick=setInterval(drawProg,1000);
  const one=async p=>{const s=PS[p.id];s.st='run';s.end=Date.now()+pcfg(p).m*6e4;drawProg();
    try{s.n=await p.fn(s.end,p);s.st=STOP?'stop':'done';log(p.name+': +'+s.n)}catch(e){s.st='err';s.msg=e.message;log(p.name+': '+e.message)}
    drawProg()};
  await Promise.all([...sel.filter(p=>p.t=='api').map(one),(async()=>{for(const p of sel.filter(p=>p.t=='ai')){if(STOP)break;await one(p)}})()]);
  Object.values(PS).forEach(s=>{if(s.st=='wait')s.st='stop'});clearInterval(tick);drawProg()}
async function run(){if(!selected().length){er('Kam se kam ek platform chuno');openP();return}
  const b=$('#go');b.disabled=true;lbl(b,'Searching…',1);setStop(1);LOG='';log('Started…');
  await findAll();save();log((STOP?'Stopped. ':'Done. ')+'Total leads: '+L.length+' → Leads tab kholo');setStop(0);
  if(TAB=='find')render();const b2=$('#go');if(b2){b2.disabled=false;lbl(b2,'Sirf find')}}

/* ---- Platform picker sheet ---- */
const MINS=[1,2,5,10,15];
function openP(){$('#p').showModal();drawP()}
function setP(id,k,v){C.plat=C.plat||{};const p=PL.find(x=>x.id==id);C.plat[id]={...pcfg(p),[k]:v};save();drawP()}
function pPreset(on){C.plat={};if(!on)PL.forEach(p=>{C.plat[p.id]={on:0,m:p.def}});save();drawP()}
function pAllTime(m){C.plat=C.plat||{};selected().forEach(p=>{C.plat[p.id]={...pcfg(p),m}});save();drawP()}
function prow(p){const c=pcfg(p);
  return'<div class="tile prow"><div class=ph><div style="min-width:0"><div class=nm2>'+esc(p.name)+' <span class=chip style="height:20px;font-size:11px;padding:0 7px;margin-left:4px">'+(p.t=='api'?'Direct':'AI search')+'</span></div><div class=s style="margin:2px 0 0">'+esc(p.ds)+'</div></div>'
  +'<div class=sw style="margin:0"><button role=switch aria-label="'+esc(p.name)+'" aria-checked='+!!c.on+' onclick="setP(\''+p.id+'\',\'on\','+(c.on?0:1)+')"></button></div></div>'
  +(c.on?'<div class=seg style="margin:10px 0 0">'+MINS.map(m=>'<button class="'+(c.m==m?'on':'')+'" onclick="setP(\''+p.id+'\',\'m\','+m+')">'+m+' min</button>').join('')+'</div>':'')+'</div>'}
function drawP(){const d=$('#p'),y=d.scrollTop,gs=[...new Set(PL.map(p=>p.g))];
  $('#pb').innerHTML='<p class=s>Har chuna hua platform ka apna alag agent chalega. Time = us platform par zyada se zyada kitni der search kare; naya kuch na mile to jaldi ruk jaata hai. <b style="color:var(--tx);font-weight:500">AI search</b> wale agents Gemini + Google Search se public pages dhundte hain, to result ka link kholke verify karna.</p>'
  +'<div class=r><button class=btn onclick="pPreset(1)">Recommended</button><button class=btn onclick="pPreset(0)">Clear all</button></div>'
  +'<label>Sab chune hue platforms ka time</label><div class=seg>'+MINS.map(m=>'<button onclick="pAllTime('+m+')">'+m+' min</button>').join('')+'</div>'
  +gs.map(g=>'<div class=eyebrow style="margin:20px 4px 8px">'+g+'</div>'+PL.filter(p=>p.g==g).map(prow).join('')).join('')
  +'<div class=ptot>'+selected().length+' platforms · about '+est()+' min</div>';
  d.scrollTop=y}

/* ---- Pitch / reply / deal agents ---- */
async function pitch(id,q){const l=get(id);if(!C.key){er('Pehle Settings me Gemini key daalo');return}
  if(!q){l.busy=1;render()}
  try{const site=l.web?'Their website: '+l.web+'. Use URL context to open it and mention ONE concrete issue you actually saw (not mobile-friendly, no tap-to-call, outdated, slow). If you cannot open it, claim no issue.':'No website found for them online.';
    const task=l.kind=='post'?'Write a reply/proposal to this hiring post, under 150 words: restate their need in one line, link 1-2 portfolio items, give a price range and timeline, end with ONE easy question.\nPOST: '+l.text
      :'Write a short cold message (under 110 words) to the owner of "'+l.name+'" ('+l.text+'). '+site+' Explain the benefit in customers/bookings (no jargon), mention one relevant portfolio item, end with ONE easy question. Final line: "If this isn\'t relevant, just say so and I won\'t message again."';
    const out=await ai('Freelancer: '+C.name+', '+C.email+'\nPortfolio (real work only): '+(C.port||'none yet')+'\nPricing: '+C.price+'\n'+task+'\nLanguage: '+C.lang+'. First line must be "SUBJECT: ..." then a blank line, then the body, signed '+C.name+'. Never invent clients, stats or past work. Never mention OpenStreetMap, databases or tools. Phrase observations as "I noticed" / "I could not find".',
      {sys:'You write short, human, specific outreach that gets replies.',tools:l.web?[{url_context:{}}]:null});
    const m=out.match(/SUBJECT:\s*(.*)\n+([\s\S]*)/i);l.subj=m?m[1].trim():'Quick note';l.body=(m?m[2]:out).trim();l.status='pitched';
  }catch(e){q?log('Pitch: '+e.message):er(e.message)}
  l.busy=0;save();if(!q)render()}
async function pitchAll(){const q=L.filter(l=>l.status=='new').sort((a,b)=>b.score-a.score).slice(0,8);
  for(let i=0;i<q.length;i++){lbl($('#pa'),'Writing '+(i+1)+'/'+q.length+'…',1);await pitch(q[i].id)}render()}
function ed(id,k,v){get(id)[k]=v;save()}
function mail(id){const l=get(id);location.href='mailto:'+l.email+'?subject='+encodeURIComponent(l.subj)+'&body='+encodeURIComponent(l.body)}
function wa(id){const l=get(id);window.open('https://wa.me/'+mob(l.phone)+'?text='+encodeURIComponent(l.body.replace('email again','message again')),'_blank')}
async function cp(id){await copy(get(id).subj+'\n\n'+get(id).body);ok('Copy ho gaya')}
function mark(id){const l=get(id);if(l.status!='sent'){th(l,'out',l.body,l.subj,'manual');l.sentAt=l.sentAt||Date.now()}l.status='sent';save();render()}
function skip(id){get(id).status='skipped';save();render()}
function openM(t,ph,fn,show){$('#ms').style.display='none';$('#mt').textContent=t;$('#mi').value='';$('#mi').placeholder=ph;$('#mi').style.display=show?'':'none';$('#mo').textContent='';MF=fn;$('#m').showModal();if(!show)mgo()}
async function mgo(){$('#mo').textContent='Thinking…';try{$('#mo').textContent=await MF($('#mi').value)}catch(e){$('#mo').textContent=e.message}}
let RL=null,REPORT='';
function rep(id){const l=get(id);RL=id;l.status='replied';save();openM('Client ka reply paste karo','Client ka reply yahan paste karo…',v=>{const x=v.trim(),la=(l.th||[]).filter(m=>m.d=='in').pop();if(x&&!(la&&la.x==x)){th(l,'in',x,'','pasted');save()}return ai('You are a calm freelance negotiator. Pricing: '+C.price+'. Never go below the lowest price: cut scope instead of discounting; ask 50% deposit before work; never agree to free test work or paying anything upfront. My pitch:\n'+l.body+'\nClient reply:\n'+v+'\nGive: 1) intent, 2) red flags, 3) recommended price & scope, 4) the ready reply in '+C.lang+' between lines "<<<REPLY" and ">>>".')},1);$('#ms').style.display=l.email?'':'none'}
async function sendReply(){const l=get(RL),m=$('#mo').textContent.match(/<<<REPLY\s*([\s\S]*?)\s*>>>/);if(!m){er('Reply block nahi mila - Generate dobara dabao');return}
  if(!await ask('Client ko ye reply bhej dein?',m[1].slice(0,300),'Send'))return;try{await send(l.email,'Re: '+l.subj,m[1]);th(l,'out',m[1],'Re: '+l.subj,'email');l.lastSend=Date.now();save();ok('Reply bhej diya')}catch(e){er(e.message)}}
async function deal(id){const l=get(id),p=await ask('Deal docs','Final price kitna tay hua?','Create','Final price (INR)');if(!p)return;openM('Deal docs','',()=>ai('Client: '+l.name+'. Price INR '+p+', 50% deposit. Freelancer: '+C.name+', '+C.email+'. Write 3 short markdown docs: (1) one-page proposal (scope, deliverables, timeline, exclusions, 2 revision rounds), (2) plain-English contract (payment schedule, IP transfers on final payment, revisions, cancellation, late payment), (3) deposit invoice. Mark blanks as [TO FILL]. Not legal advice.',{temp:.3}),0)}
async function share(){const t=L.filter(l=>l.status=='sent'||l.status=='pitched').map(l=>l.name+'\n'+(l.email||'')+' '+(l.phone||'')+'\n'+(l.web||l.url||'')+'\nStatus: '+l.status).join('\n\n');
  if(!t){toast('Abhi koi pitched/sent lead nahi hai');return}if(!await shareTxt('My clients',t))ok('Client details copy ho gayi')}

/* ---- Autopilot: find -> pitch -> email -> follow-up -> report ---- */
const sentToday=()=>L.filter(l=>l.lastSend&&Date.now()-l.lastSend<864e5).length;
async function send(to,subject,message){const r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:C.es,template_id:C.et,user_id:C.ek,template_params:{to_email:to,subject,message,from_name:C.name,reply_to:C.email}})});if(!r.ok)throw new Error('EmailJS '+r.status+': '+(await r.text()).slice(0,100))}
async function tg(arr){if(!C.tt||!C.tc)return;let acc='';const out=[];for(const e of arr){if((acc+e).length>3500){out.push(acc);acc=''}acc+=e+'\n'}out.push(acc);
  for(const t of out)try{await fetch('https://api.telegram.org/bot'+C.tt+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:C.tc,text:t,disable_web_page_preview:true})})}catch(e){log('Telegram: '+e.message)}}
async function autopilot(){
  if(!C.key||!C.es||!C.et||!C.ek){er('Settings me Gemini key aur EmailJS (Service ID, Template ID, Public Key) daalo');return}
  if(!selected().length){er('Kam se kam ek platform chuno (Find tab, Platforms)');return}
  C.last=Date.now();save();LOG='';go('find');const b=$('#ap');if(b){b.disabled=true;lbl(b,'Autopilot running…',1)}setStop(1);log('Autopilot start');
  await findAll();
  if(STOP){log('Stopped.');setStop(0);if(TAB=='find')render();return}
  let left=(+C.cap||10)-sentToday(),n=0;const R=['🤖 CLIENTHUNTER REPORT '+new Date().toLocaleString()];
  const done=new Set(L.filter(l=>l.sentAt&&l.email).map(l=>l.email.toLowerCase()));
  for(const l of L.filter(x=>x.status=='sent'&&x.email&&(x.fu||0)<2&&Date.now()-(x.lastSend||0)>4*864e5)){if(left<=0)break;
    try{const m=await ai('Write a friendly 50-word follow-up email (plain text, no subject line) from '+C.name+' to "'+l.name+'", who did not reply to this message:\n'+l.body+'\nAdd one new useful idea, no guilt-tripping. Language: '+C.lang);
      await send(l.email,'Re: '+l.subj,m);th(l,'out',m,'Re: '+l.subj,'email');l.fu=(l.fu||0)+1;l.lastSend=Date.now();left--;log('Follow-up: '+l.name);R.push('\n🔁 FOLLOW-UP BHEJA\n'+l.name+' | '+l.email+'\n'+m)}catch(e){log('Follow-up fail: '+e.message)}}
  const cand=L.filter(l=>l.status=='new'&&l.email&&l.score>=60&&!l.ai&&!foreign(l.phone)&&!done.has(l.email.toLowerCase())).sort((a,b)=>b.score-a.score);
  for(const l of cand){if(left<=0)break;await pitch(l.id,1);if(!l.body)continue;
    try{await send(l.email,l.subj,l.body);l.status='sent';l.sentAt=l.lastSend=Date.now();th(l,'out',l.body,l.subj,'email');done.add(l.email.toLowerCase());left--;n++;log('Sent: '+l.name);
      R.push('\n✅ MESSAGE BHEJ DIYA\n'+l.name+'\n📧 '+l.email+(l.phone?' 📞 '+l.phone:'')+'\n🔗 '+(l.web||l.url||'-')+'\nScore: '+l.score+' ('+l.src+')\nSubject: '+l.subj+'\n---\n'+l.body)}catch(e){log('Send fail ('+l.name+'): '+e.message)}save()}
  for(const l of L.filter(x=>x.status=='new'&&!x.ai&&!x.email&&mob(x.phone)&&x.score>=60).sort((a,b)=>b.score-a.score).slice(0,5)){await pitch(l.id,1);
    if(l.body)R.push('\n💬 WHATSAPP READY (1 tap)\n'+l.name+' | '+l.phone+'\nhttps://wa.me/'+mob(l.phone)+'?text='+encodeURIComponent(l.body.replace('email again','message again')))}
  save();REPORT=R.join('\n');log('\n'+REPORT);await tg(R);log('\nAutopilot complete: '+n+' naye emails bheje - poori baatcheet Chats tab me'+(C.tt?', report Telegram par bheji':''));
  hap('ok');setStop(0);if(TAB=='find')render();const b2=$('#ap');if(b2){b2.disabled=false;lbl(b2,'Autopilot')}}

/* ---- Views ---- */
const ago=t=>new Date(t).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const rise=(i,x)=>' rise" style="--i:'+i+(x?';'+x:'');   /* usage: class="tile'+rise(2)+'" */
function ring(p,txt,cls){const r=22,c=2*Math.PI*r;return'<div class="ring '+(cls||'')+'"><svg viewBox="0 0 52 52" aria-hidden="true"><circle class=tr cx=26 cy=26 r='+r+'></circle><circle class=pg cx=26 cy=26 r='+r+' stroke-dasharray='+c.toFixed(1)+' stroke-dashoffset='+(c*(1-Math.max(0,Math.min(1,p)))).toFixed(1)+'></circle></svg><b>'+txt+'</b></div>'}
function stat(){const a=L.filter(l=>l.status!='skipped'),n=s=>a.filter(l=>l.status==s).length;return{tot:a.length,nw:n('new'),sent:n('sent'),rep:n('replied'),cap:+C.cap||10,td:sentToday()}}
function dotgrid(){const act={},now=new Date();L.forEach(l=>(l.th||[]).forEach(x=>{if(x.d=='out'){const k=dk(new Date(x.t));act[k]=(act[k]||0)+1}}));
  let h='';for(let k=2;k>=0;k--){const f=new Date(now.getFullYear(),now.getMonth()-k,1),days=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),off=(f.getDay()+6)%7;
    h+='<div class=dm><span class=eyebrow>'+f.toLocaleString('en',{month:'short'})+'</span><div class=dd>';
    for(let d=1;d<=days;d++){const dt=new Date(f.getFullYear(),f.getMonth(),d),n=act[dk(dt)]||0;
      const c=(n>=5?'a3':n>=3?'a2':n>0?'a1':'')+(dt>now?' fu':'')+(dk(dt)==dk(now)?' td':'');
      h+='<i'+(c.trim()?' class="'+c.trim()+'"':'')+(d==1&&off?' style="grid-row-start:'+(off+1)+'"':'')+'></i>'}
    h+='</div></div>'}
  return'<div class=dg role=img aria-label="Outreach activity, last 3 months">'+h+'</div>'}

function vFind(){const s=stat(),aw=s.sent+s.rep;
  return'<div class="top'+rise(0)+'"><div><h1 class=bt>Find clients</h1><p class=s>HackerNews · Mastodon · local businesses</p></div><img src=img/mark.png width=46 height=46 alt="" style="opacity:.9"></div>'
  +'<div class=bento>'
  +'<div class="tile sq'+rise(1)+'"><div class=tl>'+ring(s.td/s.cap,'<span data-cu='+s.td+' data-k=td>0</span>')+ic('sliders-horizontal',20).replace('<svg','<svg style="color:var(--mu)"')+'</div><div><div class=lbl>Sent today</div><div class=s>limit '+s.cap+' / day</div></div></div>'
  +'<div class="tile sq'+rise(2)+'"><div class=tl><div class="num big"><span data-cu='+s.tot+' data-k=tot>0</span></div>'+ic('clipboard-list',20).replace('<svg','<svg style="color:var(--mu)"')+'</div><div><div class=lbl>Leads</div><div class=s>'+s.nw+' new</div></div></div>'
  +'<div class="tile wide'+rise(3)+'">'+dotgrid()+'<div class=tl style="align-items:center"><div style="display:flex;align-items:center;gap:14px">'+ring(aw?s.sent/aw:0,'<span data-cu='+s.sent+' data-k=aw>0</span>','sm')+'<div><div class=lbl>Awaiting reply</div><div class=s>Sent, no answer yet</div></div></div>'+ic('mail',20).replace('<svg','<svg style="color:var(--mu)"')+'</div></div>'
  +'<div class="tile wide row'+rise(4)+'"><div><div class=lbl>Replies</div><div class=s>All time</div></div><div class="num big" style="font-size:34px"><span data-cu='+s.rep+' data-k=rep>0</span></div></div>'
  +'</div>'
  +'<div class="tile cr'+rise(5)+'" role=button tabindex=0 onclick=openP()><div class=av style="border-radius:16px">'+ic('layers',20)+'</div><div class=mid><div class=nm>Platforms</div><div class=pv>'+selected().length+' selected · up to '+est()+' min</div></div>'+ic('chevron-right',20)+'</div>'
  +'<button class="btn p blk'+rise(6)+'" id=ap onclick=autopilot()>'+ic('bot',20)+'<span class=l>Autopilot</span></button>'
  +'<div class="r'+rise(7,'margin-top:10px')+'"><button class="btn blk" id=go onclick=run()>'+ic('search',20)+'<span class=l>Sirf find</span></button></div>'
  +'<div class=r style="margin-top:10px"><button class="btn d blk" id=stop onclick=stopAll() '+(RUN?'':'hidden')+'>'+ic('square',18)+'Stop</button></div>'
  +'<div id=prog style="margin-top:14px">'+progHtml()+'</div>'
  +'<p class="s'+rise(8,'margin:14px 4px 0')+'">Autopilot clients dhundta hai, email wale leads ko khud message bhejta hai (daily limit tak), 4 din baad follow-up karta hai, aur report deta hai. Phone-only leads ke liye WhatsApp message ready rakhta hai.</p>'
  +'<pre id=log>'+esc(LOG)+'</pre>'}

const FILTERS=[['all','All'],['new','New'],['pitched','Pitched'],['sent','Sent'],['replied','Replied']];
function card(l,i){const st=l.status||'new';
  return'<div class="tile lead'+rise(Math.min(i,8)+2)+'"><div class=tl><div style="min-width:0;padding-right:12px"><div class=nm>'+esc(l.name.slice(0,70))+'</div><div class=s>'+esc(l.src)+'</div></div>'+ring(l.score/100,l.score,'sm')+'</div>'
  +'<div class=chips><span class="chip dot '+st+'">'+st+'</span><span class=chip>'+(l.kind=='post'?'Post':'Local')+'</span></div>'
  +([l.email&&'<div class=ct>'+ic('mail',16)+'<span>'+esc(l.email)+'</span></div>',l.phone&&'<div class=ct>'+ic('phone',16)+'<span>'+esc(l.phone)+'</span></div>',l.web&&'<div class=ct>'+ic('globe',16)+'<span>'+esc(l.web)+'</span></div>'].filter(Boolean).join('')||'<div class="ct free">'+ic('info',16)+'<span style="white-space:normal">Direct contact nahi - link kholo</span></div>')
  +(l.note?'<div class=s style="margin-top:8px">'+esc(l.note)+'</div>':'')
  +(l.url?'<a class=ln data-ext href="'+esc(l.url)+'">'+ic('external-link',15)+'post kholo</a>':'')
  +(l.body?'<hr><input value="'+esc(l.subj)+'" aria-label=Subject oninput="ed(\''+l.id+'\',\'subj\',this.value)"><textarea rows=6 aria-label=Message oninput="ed(\''+l.id+'\',\'body\',this.value)">'+esc(l.body)+'</textarea><div class=r>'
    +(l.email?'<button class="btn p" onclick="mail(\''+l.id+'\')">'+ic('mail',18)+'Email</button>':'')+(mob(l.phone)?'<button class="btn p" onclick="wa(\''+l.id+'\')">'+ic('message-circle',18)+'WhatsApp</button>':'')
    +'<button class=btn onclick="cp(\''+l.id+'\')">'+ic('copy',18)+'Copy</button><button class=btn onclick="mark(\''+l.id+'\')">'+ic('check',18)+'Sent</button></div><div class=r><button class=btn onclick="rep(\''+l.id+'\')">'+ic('reply',18)+'Client replied</button><button class=btn onclick="deal(\''+l.id+'\')">'+ic('file-text',18)+'Deal docs</button></div>'
   :'<div class=r><button class="btn p" onclick="pitch(\''+l.id+'\')">'+ic('pen-line',18)+(l.busy?'<span class="l shiny">Writing…</span>':'<span class=l>Write pitch</span>')+'</button></div>')
  +'<div class=r><button class="btn t" onclick="skip(\''+l.id+'\')">'+ic('ban',16)+'Skip</button></div></div>'}
function vLeads(){const all=L.filter(l=>l.status!='skipped').sort((x,y)=>(x.status=='sent')-(y.status=='sent')||y.score-x.score);
  const a=FILTER=='all'?all:all.filter(l=>l.status==FILTER);
  return'<div class="top'+rise(0)+'"><div><h1 class=bt>Leads</h1><p class=s>'+all.length+' total · '+all.filter(l=>l.status=='new').length+' new</p></div><button class="btn rb" onclick=share() aria-label="Share client details">'+ic('share-2',20)+'</button></div>'
  +'<button class="btn p blk'+rise(1)+'" id=pa onclick=pitchAll()>'+ic('pen-line',20)+'<span class=l>Top 8 ke pitch likho</span></button>'
  +'<div class="seg'+rise(2,'margin-top:14px')+'" role=tablist>'+FILTERS.map(f=>'<button role=tab aria-selected='+(FILTER==f[0])+' class="'+(FILTER==f[0]?'on':'')+'" onclick="FILTER=\''+f[0]+'\';render()">'+f[1]+'</button>').join('')+'</div>'
  +(a.map(card).join('')||'<div class=empty>'+ic('inbox',40)+'<span>'+(all.length?'Is filter me koi lead nahi.':'Pehle Find tab me leads dhundo.')+'</span></div>')}
let CUR=null;
const ini=s=>(String(s||'?').trim()[0]||'?').toUpperCase();
function vChats(){const a=L.filter(l=>(l.th||[]).length).sort((x,y)=>y.th[y.th.length-1].t-x.th[x.th.length-1].t);
  return'<div class="top'+rise(0)+'"><div><h1 class=bt>Chats</h1><p class=s style="display:flex;align-items:center;gap:6px">'+ic('arrow-up-right',15)+' aapne bheja &nbsp;·&nbsp; '+ic('arrow-down-left',15)+' client ka jawab</p></div></div>'
  +(a.map((l,i)=>{const m=l.th[l.th.length-1];
    return'<div class="tile cr'+rise(Math.min(i,8)+1)+'" role=button tabindex=0 onclick="CUR=\''+l.id+'\';go(\'chat\')"><div class=av>'+esc(ini(l.name))+'</div><div class=mid><div class=nm>'+esc(l.name.slice(0,60))+'</div><div class=pv>'+ic(m.d=='in'?'arrow-down-left':'arrow-up-right',14).replace('<svg','<svg style="display:inline;vertical-align:-2px;margin-right:4px"')+esc(m.x.slice(0,90))+'</div></div><div style="text-align:right"><div class=tm>'+ago(m.t)+'</div><span class="chip '+l.status+'" style="margin-top:6px">'+l.status+'</span></div></div>'}).join('')
  ||'<div class=empty>'+ic('message-circle',40)+'<span>Abhi koi chat nahi. Autopilot chalao ya pitch bhejo.</span></div>')}
function vChat(){const l=get(CUR);if(!l)return vChats();
  return'<div class="top'+rise(0,'min-height:0;align-items:center')+'"><button class="btn rb" onclick="go(\'chats\')" aria-label=Back>'+ic('arrow-left',20)+'</button><h3 style="flex:1;margin-left:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(l.name)+'</h3></div>'
  +'<div class="tile'+rise(1)+'"><div class=s>'+esc(l.src)+' · score '+l.score+'</div><div class=chips style="margin:8px 0 2px"><span class="chip dot '+l.status+'">'+l.status+'</span></div>'
  +([l.email&&'<div class=ct>'+ic('mail',16)+'<span>'+esc(l.email)+'</span></div>',l.phone&&'<div class=ct>'+ic('phone',16)+'<span>'+esc(l.phone)+'</span></div>',l.web&&'<div class=ct>'+ic('globe',16)+'<span>'+esc(l.web)+'</span></div>'].filter(Boolean).join('')||'')
  +(l.url?'<a class=ln data-ext href="'+esc(l.url)+'">'+ic('external-link',15)+'post/link kholo</a>':'')+(l.note?'<div class=s style="margin-top:8px">'+esc(l.note)+'</div>':'')+'</div>'
  +(l.th||[]).map(m=>'<div class='+(m.d=='out'?'bo':'bi')+'><small>'+(m.d=='out'?'Aap/AI':'Client')+' · '+ago(m.t)+(m.v?' · '+m.v:'')+'</small>'+(m.s?'<b>'+esc(m.s)+'</b>\n':'')+esc(m.x)+'</div>').join('')
  +'<div class=r><button class="btn p grow" onclick="rep(\''+l.id+'\')">'+ic('reply',18)+'Client ka reply add karo + AI jawab</button></div><div class=r>'+(mob(l.phone)&&l.body?'<button class=btn onclick="wa(\''+l.id+'\')">'+ic('message-circle',18)+'WhatsApp</button>':'')+'<button class=btn onclick="shareChat(\''+l.id+'\')">'+ic('share-2',18)+'Share chat</button></div>'}
async function shareChat(id){const l=get(id),t=l.name+'\n'+(l.email||'')+' '+(l.phone||'')+'\n'+(l.web||l.url||'')+'\nStatus: '+l.status+'\n\n'+(l.th||[]).map(m=>(m.d=='out'?'ME: ':'CLIENT: ')+m.x).join('\n\n');
  if(!await shareTxt(l.name,t))ok('Chat copy ho gayi')}

const FS=[['name','Your name'],['email','Your email'],['key','Gemini API key (free: aistudio.google.com/apikey)','password'],['model','Gemini model'],['port','Portfolio (sirf asli kaam: title + link)'],['cities','Cities (India)'],['types','Business types'],['kw','Keywords'],['price','Pricing (INR)'],['lang','Pitch language'],['es','EmailJS Service ID (auto-email)'],['et','EmailJS Template ID'],['ek','EmailJS Public Key','password'],['cap','Daily email limit (safe: 10)'],['tt','Telegram bot token (optional, report ke liye)','password'],['tc','Telegram chat id (optional)'],['ao','App kholte hi autopilot chalao']];
const FM=Object.fromEntries(FS.map(f=>[f[0],f]));
const SEC=[['Profile','user-round',['name','email']],['Gemini AI','sparkles',['key','model']],['Search','search',['cities','types','kw','port','price','lang']],['Autopilot','zap',['cap','ao']],['Email (EmailJS)','mail',['es','et','ek']],['Telegram report','send',['tt','tc']]];
function fld(k){const f=FM[k];
  if(k=='ao')return'<div class=sw><span style="font-size:15px">'+f[1]+'</span><button role=switch aria-label="'+f[1]+'" aria-checked='+(C.ao=='yes')+' onclick="tgl(this)"></button></div>';
  return'<label>'+f[1]+'</label><input type='+(f[2]||'text')+' value="'+esc(C[k])+'" autocomplete=off autocapitalize=off spellcheck=false'+(k=='cap'?' inputmode=numeric':'')+' oninput="C[\''+k+'\']=this.value;save()">'}
function tgl(b){C.ao=C.ao=='yes'?'no':'yes';b.setAttribute('aria-checked',C.ao=='yes');save()}
const vSet=()=>'<div class="top'+rise(0)+'"><div><h1 class=bt>Settings</h1><p class=s>Sab kuch sirf aapke phone me save hota hai. Key seedha Google ko jaati hai, kisi aur server ko nahi.</p></div></div>'
  +SEC.map((s,i)=>'<div class="tile'+rise(i+1)+'"><div class=eyebrow style="display:flex;align-items:center;gap:8px">'+ic(s[1],16)+s[0]+'</div>'+s[2].map(fld).join('')+'</div>').join('')
  +'<div class="r'+rise(8)+'"><button class="btn p" onclick="tst()">'+ic('zap',18)+'Test Gemini</button><button class="btn d" onclick="clearLeads()">'+ic('trash-2',18)+'Leads clear</button></div>';
async function clearLeads(){if(await ask('Saari leads delete karein?','Ye wapas nahi aayengi.','Delete')){L=[];save();render()}}
async function tst(){try{ok('OK: '+await ai('Reply with the word OK',{temp:0}))}catch(e){er(e.message)}}

const TABS=['find','leads','chats','set'];
function render(){const h=TAB=='find'?vFind():TAB=='leads'?vLeads():TAB=='chats'?vChats():TAB=='chat'?vChat():vSet();
  const v=$('#v');v.innerHTML=h;FX.blur(v);FX.count(v);
  TABS.forEach(t=>{const b=$('#n-'+t),on=t==TAB||(t=='chats'&&TAB=='chat');b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
let ET;
function go(t){FX.reset();TAB=t;const v=$('#v');v.classList.add('enter');clearTimeout(ET);ET=setTimeout(()=>v.classList.remove('enter'),1400);render();scrollTo(0,0)}

/* ---- boot ---- */
$('#m').addEventListener('close',()=>render());
$('#p').addEventListener('close',()=>render());
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',ic(e.dataset.i,+e.dataset.s||20)));
document.addEventListener('click',e=>{const a=e.target.closest('a[data-ext]');if(a){e.preventDefault();openUrl(a.href)}});
document.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches&&e.target.matches('.cr')){e.preventDefault();e.target.click()}});
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.btn,nav button,.seg button,.sw button,.cr'))hap()},{passive:true});
FX.spotlight();
pl('StatusBar','setStyle',{style:'DARK'});pl('StatusBar','setBackgroundColor',{color:'#000000'});
try{const A=P('App');if(A)A.addListener('backButton',()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();
  if(d){d.close();return}if(TAB=='chat')go('chats');else if(TAB!='find')go('find');else pl('App','exitApp')})}catch(e){}
go(TAB);
if(C.ao=='yes'&&C.key&&C.es&&Date.now()-(+C.last||0)>216e5)setTimeout(autopilot,1500);
