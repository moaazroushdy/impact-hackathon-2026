// يستخرج عناصر كل شريحة بمواضعها إلى JSON لبناء ملف PowerPoint
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const sleep = ms => new Promise(r => setTimeout(r, ms)), PORT = 9392;
const X = `[...document.querySelectorAll('section')].map(s=>{const B=s.getBoundingClientRect(),out=[];
const hex=c=>{const m=c.match(/[\\d.]+/g).map(Number);return m[3]===0?null:m.slice(0,3)};
const R=e=>{const r=e.getBoundingClientRect();return [r.left-B.left,r.top-B.top,r.width,r.height].map(v=>Math.round(v*10)/10)};
const runs=e=>{const a=[];const w=n=>{for(const c of n.childNodes){if(c.nodeType===3){const t=c.textContent.replace(/\\s+/g,' ');if(!t)continue;const cs=getComputedStyle(c.parentElement),l=c.parentElement.closest('a');a.push({t,b:+cs.fontWeight>=600,c:hex(cs.color),h:l?l.href:null})}else if(c.tagName==='BR')a.push({t:'\\v',b:false,c:[0,0,0],h:null});else w(c)}};w(e);if(a.length){a[0].t=a[0].t.trimStart();a[a.length-1].t=a[a.length-1].t.trimEnd()}return a};
const txt=e=>{const c=getComputedStyle(e);return {r:R(e),s:parseFloat(c.fontSize),lh:parseFloat(c.lineHeight),al:c.textAlign,f:c.fontFamily.split(',')[0].replace(/["']/g,''),runs:runs(e)}};
const go=e=>{const c=getComputedStyle(e),t=e.tagName;
if(t==='ASIDE'){return}
if(t==='IMG'){out.push({k:'img',r:R(e),src:e.getAttribute('src').split('/').pop(),nw:e.naturalWidth,nh:e.naturalHeight,alt:e.alt});return}
if(t==='svg'){const i='svg'+(window.__n=(window.__n||0)+1);out.push({k:'img',r:R(e),src:i+'.png',svg:e.outerHTML,nw:e.clientWidth||+e.getAttribute('width'),nh:e.clientHeight||+e.getAttribute('height'),alt:e.getAttribute('aria-label')});return}
if(t==='UL'){const z=[];[...e.children].forEach((l,i)=>{if(i)z.push({t:'\\r',b:false,c:[0,0,0],h:null});z.push(...runs(l))});const q=txt(e);q.runs=z;out.push({k:'text',cls:'ul',gap:parseFloat(getComputedStyle(e.children[0]).marginBottom),...q});return}
if(t==='TABLE'){out.push({k:'table',r:R(e),rows:[...e.rows].map(r=>({h:R(r)[3],cells:[...r.cells].map(x=>({w:R(x)[2],pt:parseFloat(getComputedStyle(x).paddingTop),...txt(x)}))}))});return}
if(/^(H1|H2|H3|P)$/.test(t)){out.push({k:'text',cls:e.className,...txt(e)});return}
if(e!==s){const bg=hex(c.backgroundColor),bw=parseFloat(c.borderTopWidth),br=parseFloat(c.borderRightWidth);if(bg)out.push({k:'box',r:R(e),bg,line:bw?hex(c.borderTopColor):null,rad:parseFloat(c.borderTopLeftRadius)});else if(bw)out.push({k:'hline',r:R(e),c:hex(c.borderTopColor),w:bw});else if(br>2)out.push({k:'rule',r:R(e),w:br,c:hex(c.borderRightColor)})}
for(const k of e.children)go(k)};go(s);const n=s.querySelector('aside');return{id:s.id,bg:hex(getComputedStyle(s).backgroundColor),notes:n?n.textContent:'',items:out}})`;
(async () => {
  const pr = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'px-'))}`, 'about:blank'], { stdio: 'ignore' });
  let t; for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch (e) { await sleep(250); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let id = 0; const P = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
  const send = (method, params) => new Promise(r => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.join(__dirname, 'local.html')).href }); await sleep(3500);
  const r = await send('Runtime.evaluate', { expression: X, returnByValue: true }); if (r.result.exceptionDetails) console.log(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  const v = r.result.result.value; fs.mkdirSync(path.join(__dirname,'../shots/svg'),{recursive:true}); await send('Page.navigate',{url:'about:blank'});await sleep(500);for(const sl of v)for(const it of sl.items)if(it.svg){await send('Runtime.evaluate',{expression:`document.documentElement.innerHTML='<body style="margin:0;background:transparent">'+${JSON.stringify(it.svg)};scrollTo(0,0)`});await send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});await sleep(250);const p=await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:it.nw,height:it.nh,scale:4}});fs.writeFileSync(path.join(__dirname,'../shots/svg',it.src),Buffer.from(p.result.data,'base64'));it.src='svg/'+it.src;delete it.svg} fs.writeFileSync(path.join(__dirname, 'layout.json'), JSON.stringify(v)); console.log(v.length, 'slides', v.reduce((a, s) => a + s.items.length, 0), 'items'); ws.close(); pr.kill(); process.exit(0);
})();
