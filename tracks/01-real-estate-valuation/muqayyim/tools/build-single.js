// Builds dist/muqayyim.html: the whole platform in one file (styles, data, engine, app inlined).
// The file opens by double-click and can be uploaded anywhere a single HTML page is accepted.
const fs = require('fs'), path = require('path');
const web = path.join(__dirname, '..', 'web'), out = path.join(__dirname, '..', 'dist');
const read = f => fs.readFileSync(path.join(web, f), 'utf8');
const js = f => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>';

let html = read('index.html');
const swap = (needle, value) => {
  if (!html.includes(needle)) throw new Error('index.html no longer contains: ' + needle);
  html = html.replace(needle, () => value);
};
for (const f of ['styles.css', 'page-sources.css', 'page-map.css', 'page-new.css']) swap(`<link rel="stylesheet" href="${f}">`, '<style>\n' + read(f) + '\n</style>');
for (const f of ['data-real.js', 'external-test.js', 'method-test.js', 'geo.js', 'price-points.js', 'rent-points.js', 'rent-model.js', 'material-points.js', 'land-data.js', 'land-model.js', 'ads-import.js', 'engine.js', 'page-sources.js', 'page-rent.js', 'page-map.js', 'page-decisions.js', 'app.js']) swap(`<script src="${f}"></script>`, js(f));

fs.mkdirSync(out, { recursive: true });
const file = path.join(out, 'muqayyim.html');
fs.writeFileSync(file, html);
console.log(file, (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
