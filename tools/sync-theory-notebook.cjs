// Run after rendering v4. Keep the original PNGs and WAVs byte-for-byte.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'output/theory-notebook-v4');
const mini = path.join(root, 'miniprogram');
const pages = JSON.parse(fs.readFileSync(path.join(source, 'pages.json'), 'utf8'));
const links = JSON.parse(fs.readFileSync(path.join(source, 'audio-links.json'), 'utf8'));
const examples = JSON.parse(fs.readFileSync(path.join(source, 'audio/examples.json'), 'utf8'));
const packages = [
  { id: 'notation', first: 1, last: 7 },
  { id: 'rhythm', first: 8, last: 11 },
  { id: 'rhythm-more', first: 12, last: 12 },
  { id: 'intervals', first: 13, last: 16 },
  { id: 'chords', first: 17, last: 20 },
  { id: 'accompaniment', first: 21, last: 23 },
  { id: 'keys', first: 24, last: 28 }
];
const sections = [
  { title: '键盘与识谱', description: '找到音的位置', first: 1, last: 7 },
  { title: '节拍与节奏', description: '数稳拍子 · 7 段声音示范', first: 8, last: 12 },
  { title: '音程与和弦', description: '听懂音与音的关系', first: 13, last: 19 },
  { title: '即兴伴奏', description: '和弦连接与左手伴奏型', first: 20, last: 23 },
  { title: '调号与临时记号', description: '在真实谱面上判断', first: 24, last: 28 }
];

function write(relative, content) {
  const file = path.join(mini, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const manifest = pages.map((page) => {
  const pack = packages.find(({ first, last }) => page.page >= first && page.page <= last);
  if (!pack) throw new Error(`No reading package for page ${page.page}`);
  const folder = `notebook-${pack.id}`;
  const file = `${String(page.page).padStart(2, '0')}.png`;
  fs.mkdirSync(path.join(mini, folder, 'images'), { recursive: true });
  fs.copyFileSync(path.join(source, page.file), path.join(mini, folder, 'images', file));
  const tracks = links.filter((link) => link.page === page.page).map((link) => {
    const example = examples.find((item) => item.filename === link.filename);
    if (!example) throw new Error(`Missing audio metadata: ${link.filename}`);
    fs.mkdirSync(path.join(mini, folder, 'audio'), { recursive: true });
    fs.copyFileSync(path.join(source, 'audio', link.filename), path.join(mini, folder, 'audio', link.filename));
    return {
      id: link.filename.replace('.wav', ''), name: link.name,
      src: `/${folder}/audio/${link.filename}`, bpm: example.bpm,
      duration: example.duration_seconds,
      // Match the original button artwork, with a larger transparent tap area.
      style: `left:${(link.rect[0] / 9).toFixed(3)}%;top:${((link.rect[1] + link.rect[3] / 2) / 14.4).toFixed(3)}%;width:${(link.rect[2] / 9).toFixed(3)}%;`,
      labelStyle: `height:${(link.rect[3] * 750 / 900).toFixed(3)}rpx;`
    };
  });
  return { number: page.page, title: page.title, packageId: pack.id,
    route: `/${folder}/index?page=${page.page}`, image: `/${folder}/images/${file}`, tracks };
});

for (const pack of packages) {
  const folder = `notebook-${pack.id}`;
  const imageFolder = path.join(mini, folder, 'images');
  const expectedImages = new Set(manifest.filter(page => page.packageId === pack.id).map(page => path.basename(page.image)));
  for (const file of fs.readdirSync(imageFolder)) {
    if (/^\d{2}\.png$/.test(file) && !expectedImages.has(file)) fs.unlinkSync(path.join(imageFolder, file));
  }
  write(`${folder}/index.js`, `const createReader = require('../notebook/reader');\nPage(createReader('${pack.id}'));\n`);
  write(`${folder}/index.wxml`, '<include src="../notebook/reader.wxml" />\n');
  write(`${folder}/index.wxss`, '@import "../notebook/reader.wxss";\n');
  write(`${folder}/index.json`, JSON.stringify({ navigationBarTitleText: '乐理手札', backgroundColor: '#FBF6EA' }, null, 2) + '\n');
}

write('notebook/content.js', 'module.exports = ' + JSON.stringify({ pages: manifest, sections }, null, 2) + ';\n');
const appPath = path.join(mini, 'app.json');
const app = JSON.parse(fs.readFileSync(appPath, 'utf8'));
app.subPackages = [
  ...(app.subPackages || []).filter((pack) => !packages.some(({ id }) => pack.root === `notebook-${id}`)),
  ...packages.map(({ id }) => ({ root: `notebook-${id}`, pages: ['index'] }))
];
fs.writeFileSync(appPath, JSON.stringify(app, null, 2) + '\n');

function size(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).reduce((total, entry) => {
    const file = path.join(folder, entry.name);
    return total + (entry.isDirectory() ? size(file) : fs.statSync(file).size);
  }, 0);
}
const sizes = packages.map(({ id }) => ({ package: id, bytes: size(path.join(mini, `notebook-${id}`)) }));
for (const pack of sizes) {
  if (pack.bytes >= 2 * 1024 * 1024) throw new Error(`Reading package exceeds 2 MiB: ${pack.package}`);
}
console.log(JSON.stringify({ pages: manifest.length, audio: links.length, packages: sizes }, null, 2));
