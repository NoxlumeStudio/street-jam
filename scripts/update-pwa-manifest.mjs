import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const CORE_FILES = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './art.js',
  './music.js',
  './songs.js',
  './world.js',
  './progress.js',
  './pwa.js',
  './manifest.json',
  './pwa-assets.json',
  './icons/icon.svg',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

function readAppVersion() {
  const progressSrc = fs.readFileSync(path.join(rootDir, 'progress.js'), 'utf8');
  const m = progressSrc.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
  const raw = m ? m[1] : 'Ver.4.0';
  return raw.replace(/^Ver\./i, 'v').replace(/[^a-zA-Z0-9._-]/g, '');
}

function collectGameAssets() {
  const assetSet = new Set();

  // 1. All direct game sprites under assets/*.webp
  const assetsDir = path.join(rootDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(webp|png|jpg|jpeg|svg)$/i.test(entry.name)) {
        assetSet.add(`./assets/${entry.name}`);
      }
    }
  }

  // 2. Any referenced override sprites in art.js (e.g., assets/aistudio/*.webp)
  const artSrc = fs.readFileSync(path.join(rootDir, 'art.js'), 'utf8');
  const refs = artSrc.matchAll(/['"](assets\/[^'"]+\.(?:webp|png|jpg|jpeg|svg))['"]/gi);
  for (const m of refs) {
    const rel = m[1];
    if (fs.existsSync(path.join(rootDir, rel))) {
      assetSet.add(`./${rel}`);
    }
  }

  return [...assetSet].sort();
}

function computeContentHash(files) {
  const hash = crypto.createHash('sha256');
  for (const rel of files) {
    if (rel === './' || rel === './pwa-assets.json') continue;
    const fullPath = path.join(rootDir, rel.replace(/^\.\//, ''));
    if (!fs.existsSync(fullPath)) continue;
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(fullPath));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 10);
}

const appVer = readAppVersion();
const assetFiles = collectGameAssets();
const hash = computeContentHash([...CORE_FILES, ...assetFiles]);
const cacheVersion = `${appVer}-${hash}`;

const manifestData = {
  appId: 'street-jam',
  cachePrefix: 'street-jam-pwa-',
  version: cacheVersion,
  coreFiles: CORE_FILES,
  assetFiles
};

fs.writeFileSync(
  path.join(rootDir, 'pwa-assets.json'),
  JSON.stringify(manifestData, null, 2) + '\n',
  'utf8'
);

const swPath = path.join(rootDir, 'sw.js');
const swSrc = fs.readFileSync(swPath, 'utf8');
const updatedSw = swSrc.replace(
  /const APP_CACHE_VERSION = '[^']+';/,
  `const APP_CACHE_VERSION = '${cacheVersion}';`
);
if (updatedSw === swSrc && !swSrc.includes(`'${cacheVersion}'`)) {
  throw new Error('Failed to sync APP_CACHE_VERSION in sw.js');
}
fs.writeFileSync(swPath, updatedSw, 'utf8');

console.log(`[PWA sync] version=${cacheVersion} | core=${CORE_FILES.length} | assets=${assetFiles.length}`);
