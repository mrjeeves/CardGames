// Prepare a validated public build locally. No network calls or publishing.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';

// Regenerate into build/ so verification never overwrites a published page.
execFileSync(process.execPath,['build.cjs','--check'],{stdio:'inherit'});
const html = readFileSync('build/Quilted Cards.html');
const standalone=readFileSync('CardGames.html');
assert(standalone.equals(html),'Rebuild the offline HTML before packaging');

const check = process.argv[2] === '--check';
if (!process.argv[2]) throw Error('Pass a validated .amsapp path or --check');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const file = 'CardGames.amsapp';
const data = readFileSync(check ? file : process.argv[2]);
const end = data.indexOf(10, 8);
assert.equal(data.toString('ascii', 0, 8), 'AMSAPP2\n');
assert(end > 8 && end <= 131080);
const app = JSON.parse(data.toString('utf8', 8, end));
const { icon: encodedIcon, page: { bundle, html: inline, ...options }, ...header } = app;
assert.deepEqual({ ...header, page: options }, JSON.parse(readFileSync('manifest.json', 'utf8')),
  'AMS header differs from the editable manifest');
assert.equal(inline, '');
assert.equal(app.format, 'ams.app/v1');
assert.equal(app.id, 'game.room');
assert.equal(app.name, 'Quilted Cards');
assert.equal(app.visibility, 'public');
assert.equal(app.view, 'page');
assert.match(app.version, /^\d+\.\d+\.\d+$/);
assert(!app.signal && !app.requests?.length && !app.network);
const { multiplayer, players, dropIn } = options;
assert(multiplayer === true && players === 2 && dropIn === true);
const archive = data.subarray(end + 1);
assert.equal(archive.length, bundle.bytes);
assert.equal(sha256(archive), bundle.sha256);
const indexEnd = 4 + archive.readUInt32BE(0);
const index = JSON.parse(archive.toString('utf8', 4, indexEnd));
assert.deepEqual(index, [['index.html', bundle.unpacked, archive.length - indexEnd]]);
const page = gunzipSync(archive.subarray(indexEnd), { maxOutputLength: 64 * 1024 * 1024 });
assert.equal(page.length, bundle.unpacked);
assert(page.includes('<title>Quilted Cards</title>'));
assert(page.equals(Buffer.from(html)), 'Package differs from the game built from this checkout');
assert.match(encodedIcon, /^data:image\/png;base64,/);
const icon = Buffer.from(encodedIcon.split(',')[1], 'base64');
assert.equal(icon.readUInt32BE(0), 0x89504e47);
// AMS resizes the 256px source to a PNG under its 32 KiB limit.
assert(icon.length<=32768);
if(check)assert(readFileSync('icon.png').equals(icon), 'Published icon differs from the package');

const tag = 'v' + app.version;
const raw = 'https://raw.githubusercontent.com/mrjeeves/CardGames/' + tag + '/';
const releases = 'https://github.com/mrjeeves/CardGames/releases';
const packageName = 'QuiltedCards.amsapp';
const offlineName = 'QuiltedCards.html';
const metadata = {
  id: app.id, name: app.name, version: app.version,
  description: app.description,
  url: raw + file, bytes: data.length, sha256: sha256(data),
  icon: raw + 'icon.png', multiplayer, players, dropIn,
  release: releases + '/tag/' + tag,
  download: releases + '/download/' + tag + '/' + packageName,
  offline: releases + '/download/' + tag + '/' + offlineName
};
const json = JSON.stringify(metadata, null, 2) + '\n';
if (check) {
  assert.equal(readFileSync('latest.json', 'utf8'), json);
} else {
  writeFileSync(file, data);
  writeFileSync('icon.png',icon);
  writeFileSync('latest.json', json);
}
// New download names and the stable aliases carry byte-identical files.
writeFileSync('build/'+packageName,data);
writeFileSync('build/'+offlineName,html);
console.log(tag, data.length, metadata.sha256);
