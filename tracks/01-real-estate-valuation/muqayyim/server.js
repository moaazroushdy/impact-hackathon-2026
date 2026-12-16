// خادم مُقيِّم: يقدّم الواجهة من مجلد web ويعرض المحرك نفسه عبر واجهات REST.
// التشغيل: npm start  ←  http://localhost:4173   (المنفذ من PORT، ومفتاح اختياري من MUQAYYIM_API_KEY)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createEngine } = require('./web/engine.js');

const PORT = +process.env.PORT || 4173;
const API_KEY = process.env.MUQAYYIM_API_KEY || '';
const WEB = path.join(__dirname, 'web');
const STATE_FILE = path.join(__dirname, 'data', 'decisions.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

const engine = createEngine();
// القرارات المسجّلة عبر الواجهات تُحفظ في ملف وتُعاد عند إعادة التشغيل
try { JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).reverse().forEach(d => engine.addDecision(Object.assign({}, d, { user: true }))); } catch (e) { /* لا ملف بعد */ }
function persist() { fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true }); fs.writeFileSync(STATE_FILE, JSON.stringify(engine.state.decisions.filter(d => d.user), null, 2)); }

function send(res, status, body, type) { res.writeHead(status, { 'Content-Type': type || MIME['.json'], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); }

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    if (API_KEY && req.headers['x-api-key'] !== API_KEY) return send(res, 401, { error: 'مفتاح الواجهة مفقود أو غير صحيح. أرسله في الترويسة X-API-Key.' });
    if (!['GET', 'POST'].includes(req.method)) return send(res, 405, { error: 'الطرق المدعومة: GET و POST.' });
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      let body = null;
      if (req.method === 'POST') { try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'جسم الطلب ليس JSON صالحًا.' }); } }
      const out = engine.handle(req.method, url.pathname, Object.fromEntries(url.searchParams), body);
      if (req.method === 'POST' && /^\/api\/v1\/(decisions|objections(\/resolve)?)\/*$/.test(url.pathname) && out.status < 300) persist();
      send(res, out.status, out.json);
    });
    return;
  }
  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = path.normalize(path.join(WEB, rel));
  if (!file.startsWith(WEB + path.sep)) return send(res, 403, { error: 'مسار غير مسموح.' });
  fs.readFile(file, (err, data) => err ? send(res, 404, { error: 'الملف غير موجود.' }) : send(res, 200, data, MIME[path.extname(file)] || 'application/octet-stream'));
}).listen(PORT, () => console.log(`مُقيِّم يعمل على http://localhost:${PORT}  (${engine.real.stats.clean} إعلان سكني فعلي، ${engine.stats.clean} سجل محاكاة)`));
