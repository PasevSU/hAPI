'use strict';
// Помощни функции за изданието на hAPI Enterprise.
//
// Нула външни зависимости: tar.gz и zip се сглобяват на ръка (USTAR + gzip,
// ZIP с deflate), за да може изданието да се построи еднакво на Windows,
// Linux и в CI, без `tar`/`zip`/`7z` в средата.
//
// Версията има един източник на истина — `hapi_enterprise/config.yaml`.
// Интеграцията (`custom_components/hapi_enterprise/manifest.json`) трябва да
// носи същата версия; това се проверява от `scripts/verify-release.cjs`.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ADDON_DIR = 'hapi_enterprise';
const INTEGRATION_DIR = 'custom_components/hapi_enterprise';
const DIST_DIR = 'dist';
const PRODUCT = 'hAPI Enterprise';

// Никога не влизат в изданието: кешове, локално състояние и тайни.
const SKIP_DIRS = new Set(['__pycache__', 'node_modules', '.git', '.pytest_cache', '.mypy_cache', '.idea', '.vscode']);
const SKIP_FILES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', 'Desktop.ini', 'options.json', 'admin-token', '.env']);
// Архивните разширения (`.7z`, `.zip`) не са източник: те са локални сборки, които `.gitignore`
// покрива. Дотук разчитахме САМО на git, за да не влязат — и когато `git ls-files` не отговори
// навреме, `hapi_enterprise/generator.7z` влизаше в tar-а и S08 падаше („224 срещу 223“).
// Сега класът е изключен и без git.
const SKIP_EXT = new Set(['.pyc', '.pyo', '.tmp', '.log', '.swp', '.bak', '.7z', '.zip']);

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/** Чете версията на add-on-а от `config.yaml` (единствен източник на истина). */
function readAddonVersion(root = ROOT) {
  const yaml = fs.readFileSync(path.join(root, ADDON_DIR, 'config.yaml'), 'utf8');
  const m = yaml.match(/^version:\s*["']?([0-9]+\.[0-9]+\.[0-9]+)["']?\s*$/m);
  if (!m) throw new Error('config.yaml: липсва version');
  return m[1];
}

/** Чете версията на custom интеграцията от `manifest.json`. */
function readIntegrationVersion(root = ROOT) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, INTEGRATION_DIR, 'manifest.json'), 'utf8'));
  return String(manifest.version || '');
}

/** Записва една и съща версия в config.yaml, manifest.json и баджовете в основните документи. */
function writeVersion(version, root = ROOT) {
  if (!SEMVER.test(String(version))) throw new Error('Невалидна версия: ' + version);
  const cfgPath = path.join(root, ADDON_DIR, 'config.yaml');
  const cfg = fs.readFileSync(cfgPath, 'utf8');
  const nextCfg = cfg.replace(/^version:\s*["']?[^"'\n]+["']?\s*$/m, `version: "${version}"`);
  if (nextCfg === cfg && !cfg.includes(`version: "${version}"`)) throw new Error('config.yaml: version не е намерена');
  fs.writeFileSync(cfgPath, nextCfg);

  // manifest.json се сменя по текст, не чрез JSON.stringify: иначе всяко вдигане на
  // версията превръща файла в един ред и diff-ът изглежда като преписан файл.
  const manPath = path.join(root, INTEGRATION_DIR, 'manifest.json');
  const manText = fs.readFileSync(manPath, 'utf8');
  const manifest = JSON.parse(manText);
  manifest.version = version;
  const nextMan = /"version"\s*:\s*"[^"]*"/.test(manText)
    ? manText.replace(/"version"\s*:\s*"[^"]*"/, `"version": "${version}"`)
    : JSON.stringify(manifest, null, 2) + '\n';
  fs.writeFileSync(manPath, nextMan);

  // Баджовете за версия в документите се обновяват заедно с кода, за да не изостават.
  const BADGE = /(img\.shields\.io\/badge\/version-)[0-9.]+(-)/;
  for (const doc of ['README.md', 'BG.md', 'DE.md', path.posix.join(ADDON_DIR, 'README.md')]) {
    const file = path.join(root, doc);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (!BADGE.test(text)) continue;
    fs.writeFileSync(file, text.replace(BADGE, `$1${version}$2`));
  }

  // Enterprise Control Center показва версията от едно място — `window.HAPI_VERSION`.
  // Без тази стъпка UI-ят показва стара версия след всяко издание (тестът ui-version
  // пази съответствието, но е по-добре да не се стига дотам).
  const uiData = path.join(root, ADDON_DIR, 'ui', 'data.js');
  if (fs.existsSync(uiData)) {
    const text = fs.readFileSync(uiData, 'utf8');
    const marker = /window\.HAPI_VERSION\s*=\s*'[0-9.]+'/;
    if (!marker.test(text)) throw new Error('ui/data.js: липсва window.HAPI_VERSION');
    // Повторно пускане със същата версия не е грешка: файлът вече е верен.
    const next = text.replace(marker, `window.HAPI_VERSION = '${version}'`);
    if (next !== text) fs.writeFileSync(uiData, next);
  }

  // `package.json` и `package-lock.json` носят СВОЯ версия и дотук се вдигаха на ръка —
  // при 0.69.245 и двете останаха на стара стойност. Не влизат в архивите, но подвеждат
  // всеки, който чете метаданните на хранилището. Сменя се САМО определеният брой първи
  // срещания (в lock файла версията на проекта стои на две места — коренът и `packages[""]`),
  // а не всички `"version"` в дървото на зависимостите.
  for (const [pkgFile, hits] of [
    ['package.json', 1],
    ['package-lock.json', 2],
  ]) {
    const file = path.join(root, pkgFile);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      continue; // чужд/повреден файл не се пипа
    }
    if (!parsed.version || parsed.version === version) continue;
    let seen = 0;
    const next = text.replace(/"version":\s*"[^"]*"/g, (m) => (seen++ < hits ? m.replace(/"[^"]*"$/, `"${version}"`) : m));
    if (next !== text) fs.writeFileSync(file, next);
  }
  return version;
}

const posix = (p) => p.split(path.sep).join('/');

/**
 * Обхожда дърво и връща файловете, които влизат в изданието, сортирани по път.
 * Пътищата са POSIX (с `/`) — така архивите са еднакви на всички платформи.
 */
function walk(dirAbs, prefix, out = []) {
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const abs = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      walk(abs, prefix + '/' + entry.name, out);
    } else if (entry.isFile()) {
      if (SKIP_EXT.has(path.extname(entry.name).toLowerCase())) continue;
      const st = fs.statSync(abs);
      out.push({
        path: posix(prefix + '/' + entry.name),
        abs,
        size: st.size,
        mode: entry.name.endsWith('.sh') ? 0o755 : 0o644,
        mtime: Math.floor(st.mtimeMs / 1000),
      });
    }
  }
  return out;
}

/**
 * Пътищата, които git игнорира (`.gitignore`), относителни към корена и с `/`.
 *
 * Защо съществува: архивът на изданието се строи от файловата система, а тя не е същата
 * на всяка машина. Измерено в 0.69.212: `hapi_enterprise/generator.7z` (локален, игнориран
 * файл) влезе само в МОЯ архив — 212 файла срещу 211 в CI — и `reports/RELEASE-STATUS.md`,
 * който цитира бройката от `dist/RELEASE.json`, стана различен на двете места. Затова в
 * изданието влиза само това, което е в хранилището.
 *
 * Без git (или извън хранилище) списъкът е празен — тогава поведението е старото и
 * `git ls-files` не е задължителен за строежа.
 *
 * 0.69.225 — FAIL-CLOSED, а не тихо празно множество. Измерено: в `hapi_enterprise/` лежеше
 * локалният `generator.7z` (git го игнорира). Когато `git` върнеше грешка (заключен индекс,
 * бавен диск), тази функция връщаше празно множество, `build-release` включваше файла в
 * tar-а, а `verify-release` S08 падаше с „архивът има 224 файла, дървото 223“ — тоест сборката
 * можеше да публикува локален файл. Сега грешка на git СПИРА строежа с ясна причина.
 */
function gitLsIgnored(root, prefixArgs = []) {
  return spawnSync('git', [...prefixArgs, 'ls-files', '--others', '--ignored', '--exclude-standard', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
}

/**
 * Пътят на хранилището, който git сам съобщава при отказ за чужд собственик
 * (`fatal: detected dubious ownership in repository at '<път>'`), или null.
 * Нужен е, защото при мрежов диск/UNC git вижда ДРУГ път от този, по който е отворен
 * проектът — напр. `A:\PROJECT\hAPI\hAPI` срещу `//192.168.50.1/HDD (at HDD)/PROJECT/hAPI/hAPI`.
 */
function dubiousRepositoryPath(stderr) {
  const match = /dubious ownership in repository at '(.+)'/.exec(String(stderr || ''));
  return match ? match[1] : null;
}

function ignoredPaths(root = ROOT) {
  let res = gitLsIgnored(root);
  if (res.error && res.error.code === 'ENOENT') return new Set(); // git липсва — извън хранилище
  // 0.69.246 — ИЗВЪНРЕПОЗИТОРЕН ПЪТ (мрежов диск, UNC, друга машина). Измерено: `git ls-files`
  // отказва с „detected dubious ownership ... owned by (inconvertible)“ и целият строеж спираше на
  // „Изграждане“ без причина в кода. Затова се пита ПАК, но само с `-c safe.directory=<път>` за
  // ТОЧНО това хранилище: глобалната git конфигурация не се пипа, а всяка друга грешка остава
  // fail-closed, както е описано по-горе.
  if (res.status !== 0) {
    const repoPath = dubiousRepositoryPath(res.stderr);
    if (repoPath) res = gitLsIgnored(root, ['-c', 'safe.directory=' + repoPath]);
  }
  if (res.status !== 0) {
    throw new Error(
      'release-lib: `git ls-files --others --ignored` се провали (' +
        String((res.stderr || '').trim() || res.status) +
        ') — не може да се разбере кои файлове не влизат в изданието',
    );
  }
  return new Set(String(res.stdout || '').split('\0').filter(Boolean).map(posix));
}

/** `walk` без игнорираните от git файлове — това е списъкът, който влиза в изданието. */
function archiveEntries(root, dirAbs, prefix) {
  const ignored = ignoredPaths(root);
  return walk(dirAbs, prefix).filter((entry) => !ignored.has(entry.path));
}

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const sha256File = (file) => sha256(fs.readFileSync(file));

// ── Самостоятелен GUI пакет (Windows Edition, W8) ─────────────────────────────
// Какво съдържа и защо точно това: интерфейсът (`hapi_enterprise/ui/`) и двата стартера,
// които го отварят от диска, плюс упътването до тях. Backend НЕ влиза — този пакет е за
// машина, която няма add-on, и точно това го прави различен от add-on архива.
// Един източник на истина: същият списък се ползва от `build-release.cjs` и от теста
// `tests/gui-package.cjs`, иначе „пакетът съдържа“ и „тестът проверява“ се разминават.
const GUI_FILES = ['START_HAPI_GUI.pyw', 'START_HAPI_GUI.bat', 'START_HAPI_GUI.txt'];

function guiPackage(addonDirAbs, root = ROOT, version = readAddonVersion(root)) {
  const uiDir = path.join(addonDirAbs, 'ui');
  if (!fs.existsSync(path.join(uiDir, 'index.html'))) {
    throw new Error('липсва ' + path.join(ADDON_DIR, 'ui', 'index.html') + ' — GUI пакетът няма какво да отвори');
  }
  const entries = assertSafeEntryPaths(archiveEntries(root, uiDir, ADDON_DIR + '/ui'), 'gui');
  for (const name of GUI_FILES) {
    const abs = path.join(root, name);
    if (!fs.existsSync(abs)) throw new Error('липсва стартер за GUI пакета: ' + name);
    const st = fs.statSync(abs);
    entries.push({
      path: name,
      abs,
      size: st.size,
      mode: name.endsWith('.sh') ? 0o755 : 0o644,
      mtime: Math.floor(st.mtimeMs / 1000),
    });
  }
  // Входната точка се проверява, а не се предполага: без нея пакетът е папка с файлове.
  const hasIndex = entries.some((e) => e.path === ADDON_DIR + '/ui/index.html');
  if (!hasIndex) throw new Error('GUI пакетът не съдържа ' + ADDON_DIR + '/ui/index.html');
  return { version, entries, entrypoints: GUI_FILES.slice(0, 2), uiDir: ADDON_DIR + '/ui' };
}

// Архивните записи трябва да са относителни и да не излизат от папката (zip-slip / tar-slip).
// Иначе распаковането пише извън дървото — затова се проверява и при строеж, и при проверка.
function assertSafeEntryPaths(entries, label = 'архив') {
  for (const entry of entries) {
    const name = String((entry && entry.path) || '');
    const bad = (why) => { throw new Error(`${label}: ${why}: ${JSON.stringify(name)}`); };
    if (!name) bad('запис без име');
    if (name.startsWith('/') || /^[A-Za-z]:/.test(name)) bad('абсолютен път');
    if (name.includes('\\')) bad('обратни наклонени черти');
    const parts = name.split('/');
    if (parts.includes('..')) bad('изход от папката (..)');
    if (parts.includes('.') || parts.includes('')) bad('непозволен сегмент в пътя');
  }
  return entries;
}

// ── tar.gz (USTAR) ────────────────────────────────────────────────────────────
const octal = (value, width) => {
  const s = Math.max(0, Math.floor(value)).toString(8);
  return s.length >= width ? s.slice(-width) : '0'.repeat(width - 1 - s.length) + s + '\0';
};

function tarHeader(name, size, mtime, mode, type) {
  const buf = Buffer.alloc(512, 0);
  buf.write(name, 0, 100, 'utf8');
  buf.write(octal(mode, 8), 100, 8, 'ascii');
  buf.write(octal(0, 8), 108, 8, 'ascii');
  buf.write(octal(0, 8), 116, 8, 'ascii');
  buf.write(octal(size, 12), 124, 12, 'ascii');
  buf.write(octal(mtime, 12), 136, 12, 'ascii');
  buf.write('        ', 148, 8, 'ascii'); // chksum се смята с осем интервала
  buf.write(type, 156, 1, 'ascii');
  buf.write('ustar\0', 257, 6, 'ascii');
  buf.write('00', 263, 2, 'ascii');
  buf.write('root', 265, 32, 'ascii');
  buf.write('root', 297, 32, 'ascii');
  let sum = 0;
  for (const byte of buf) sum += byte;
  buf.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii');
  return buf;
}

/** Разширения, които се пакетират като ТЕКСТ — за тях краят на редовете се привежда към LF. */
const TEXT_EXT = /\.(js|cjs|mjs|json|md|txt|ya?ml|html|css|py|pyw|bat|ps1|sh|toml|cfg|ini|gitignore|gitattributes|prettierrc|env)$/i;

/**
 * Данните на запис. Текстовите файлове се пакетират с LF независимо от това какъв край на
 * редовете има работното копие: иначе `SHA256SUMS.txt` зависи от проверката (CRLF клон при
 * Windows срещу LF при `git clone`) и „същото“ издание излиза с други байтове.
 */
function entryData(e) {
  if (e.data) return e.data;
  const data = fs.readFileSync(e.abs);
  if (!TEXT_EXT.test(e.abs) || data.includes(0)) return data;
  const text = data.toString('utf8');
  if (!text.includes('\r\n')) return data;
  return Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8');
}

/** Сглобява .tar.gz от записи `{path, abs|data, mode, mtime}`. */
function buildTarGz(entries) {
  const chunks = [];
  for (const e of entries) {
    const data = entryData(e);
    if (Buffer.byteLength(e.path) > 100) throw new Error('Твърде дълъг път за USTAR: ' + e.path);
    chunks.push(tarHeader(e.path, data.length, e.mtime || 0, e.mode || 0o644, '0'), data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) chunks.push(Buffer.alloc(pad, 0));
  }
  chunks.push(Buffer.alloc(1024, 0));
  return zlib.gzipSync(Buffer.concat(chunks), { level: 9 });
}

/** Разчита .tar.gz обратно до записи (ползва се от проверката на изданието). */
function readTarGz(buf) {
  const raw = zlib.gunzipSync(buf);
  const out = [];
  let offset = 0;
  while (offset + 512 <= raw.length) {
    const header = raw.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const name = header.toString('utf8', 0, 100).replace(/\0.*$/, '');
    const size = parseInt(header.toString('ascii', 124, 136).replace(/\0.*$/, '').trim() || '0', 8);
    const mode = parseInt(header.toString('ascii', 100, 108).replace(/\0.*$/, '').trim() || '0', 8);
    const type = header.toString('ascii', 156, 157);
    offset += 512;
    const data = raw.subarray(offset, offset + size);
    offset += size + ((512 - (size % 512)) % 512);
    if (type === '0' || type === '\0') out.push({ path: name, size, mode, data });
  }
  return out;
}

// ── zip (deflate) ─────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const dosTime = (mtime) => {
  const d = new Date((mtime || 0) * 1000);
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { time: time & 0xffff, date: date & 0xffff };
};

/** Сглобява .zip (deflate) от записи `{path, abs|data, mode, mtime}`. */
function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const e of entries) {
    const data = entryData(e);
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const name = Buffer.from(e.path, 'utf8');
    const crc = crc32(data);
    const { time, date } = dosTime(e.mtime);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 имена
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, packed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4); // Unix, zip 3.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(((e.mode || 0o644) & 0o777) << 16, 38); // външни атрибути (права)
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralBuf, end]);
}

/** Разчита .zip обратно до записи (deflate или store). */
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('zip: липсва central directory');
  const count = buf.readUInt16LE(eocd + 10);
  let cursor = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) throw new Error('zip: счупен central directory');
    const method = buf.readUInt16LE(cursor + 10);
    const compSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const extAttr = buf.readUInt32LE(cursor + 38);
    const localOffset = buf.readUInt32LE(cursor + 42);
    const name = buf.toString('utf8', cursor + 46, cursor + 46 + nameLen);
    const localNameLen = buf.readUInt16LE(localOffset + 26);
    const localExtraLen = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLen + localExtraLen;
    const packed = buf.subarray(start, start + compSize);
    const data = method === 8 ? zlib.inflateRawSync(packed) : Buffer.from(packed);
    out.push({ path: name, size: data.length, mode: (extAttr >>> 16) & 0o777, data });
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** Разчита архив по разширение — еднакъв интерфейс за проверките. */
function readArchive(buf, name) {
  return name.endsWith('.zip') ? readZip(buf) : readTarGz(buf);
}

const fmtBytes = (n) => {
  const v = Number(n) || 0;
  if (v < 1024) return v + ' B';
  if (v < 1048576) return (v / 1024).toFixed(1) + ' KB';
  return (v / 1048576).toFixed(2) + ' MB';
};

module.exports = {
  ROOT,
  PRODUCT,
  ADDON_DIR,
  INTEGRATION_DIR,
  DIST_DIR,
  SEMVER,
  readAddonVersion,
  readIntegrationVersion,
  writeVersion,
  walk,
  ignoredPaths,
  archiveEntries,
  sha256,
  sha256File,
  crc32,
  buildTarGz,
  readTarGz,
  buildZip,
  readZip,
  readArchive,
  assertSafeEntryPaths,
  guiPackage,
  GUI_FILES,
  fmtBytes,
};
