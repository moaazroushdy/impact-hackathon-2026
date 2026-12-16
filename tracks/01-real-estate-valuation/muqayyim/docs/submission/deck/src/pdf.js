// يفتح local.html ويقيس الفراغ أسفل كل شريحة ثم يصوّر ويطبع PDF.  node pdf.js <outdir>
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const BR = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p)), sleep = ms => new Promise(r => setTimeout(r, ms)), PORT = 9391, OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const pr = spawn(BR, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'pd-'))}`, '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let t; for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch (e) { await sleep(250); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let id = 0; const P = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
  const send = (method, params) => new Promise(r => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); return r.result.exceptionDetails ? 'ERR ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.join(__dirname, 'local.html')).href }); await sleep(3500); await ev('document.fonts.ready.then(()=>1)');
  console.log('fonts', await ev("[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight))].join(', ')"), '| broken images', await ev("[...document.images].filter(i=>!i.naturalWidth).length"));
  console.log(await ev(`[...document.querySelectorAll('section')].map(s => { const f = s.querySelector('.foot').getBoundingClientRect(), b = s.getBoundingClientRect(); let m = 0, o = ''; s.querySelectorAll('p:not(.foot):not(.pg),ul,h1,h2,h3,table,img,.card').forEach(e => { const r = e.getBoundingClientRect(); m = Math.max(m, r.bottom); if (r.left < b.left + 120 || r.right > b.right - 120) o += ' X:' + e.tagName + e.textContent.slice(0, 20); }); s.querySelectorAll('.card').forEach(c => { const cb = c.getBoundingClientRect().bottom; [...c.children].forEach(k => { if (k.getBoundingClientRect().bottom > cb - 8) o += ' CLIP:' + c.textContent.slice(0, 16); }); }); return s.id + ' free ' + Math.round(f.top - m) + (f.height > 40 ? ' FOOT2' : '') + o; }).join('\\n')`));
  const n = await ev("document.querySelectorAll('section').length");
  for (let i = 0; i < n; i++) { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: i * 1080, width: 1920, height: 1080, scale: .6 } }); fs.writeFileSync(path.join(OUT, String(i + 1).padStart(2, '0') + '.png'), Buffer.from(r.result.data, 'base64')); }
  const p = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true }); fs.writeFileSync(path.join(OUT, 'deck.pdf'), Buffer.from(p.result.data, 'base64'));
  console.log('pdf', Math.round(fs.statSync(path.join(OUT, 'deck.pdf')).size / 1024) + ' KB'); ws.close(); pr.kill(); process.exit(0);
})();
