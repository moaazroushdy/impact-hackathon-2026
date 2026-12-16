// خريطة الغلاف: محافظات مصر، والملوّن منها له أسعار في النموذج الأولي
const fs = require('fs'), { execFileSync } = require('child_process'), path = require('path'), { pathToFileURL } = require('url');
global.window = {}; require(process.argv[2]); const G = window.MuqayyimGeo, W = 1000, H = 900, k = H / 10.2, cx = Math.cos(27 * Math.PI / 180);
const XY = (a, b) => [((a / 1000 - 24.6) * cx * k + 10).toFixed(1), ((31.9 - b / 1000) * k).toFixed(1)];
const C = { 'البحر الأحمر': '#F0B35F', 'الجيزة': '#D79A50', 'القاهرة': '#C98B45', 'الإسكندرية': '#B98549', 'مطروح': '#A67C4A' };
let found = []; const d = G.govs.map(g => { if (C[g.ar]) found.push(g.ar); return `<path fill="${C[g.ar] || '#1F5C68'}" stroke="#0D3F49" stroke-width="2.5" stroke-linejoin="round" d="${g.r.map(r => { let x = r[0], y = r[1], s = 'M' + XY(x, y); for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; s += 'L' + XY(x, y); } return s + 'Z'; }).join('')}"/>`; }).join('');
fs.writeFileSync('hero.html', `<body style="margin:0"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${d}</svg>`);
execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--default-background-color=00000000', '--force-device-scale-factor=2', `--window-size=${W},${H}`, `--screenshot=${path.resolve('shots/hero.png')}`, pathToFileURL(path.resolve('hero.html')).href], { stdio: 'ignore' });
console.log(found.join('، '), fs.statSync('shots/hero.png').size);
