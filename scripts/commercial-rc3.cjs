'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { matchesPublishedGzipHash, gzipPinned } = require('./firebase-gzip-custody.cjs');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const mapDigest = map => digest(JSON.stringify(Object.fromEntries(Object.entries(map).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0))));
const PROFILE = 'commercial-qualification-rc3';
const SITE = 'kahrelum-public-hosting';
const MANIFEST_HASH = 'db072e6d075b944a08d127032738b6bd176f2ecad2e4d8eda5004a554d70e8bf';
const HASH = /^[a-f0-9]{64}$/;

function scope(bytes = fs.readFileSync(path.join(__dirname, 'commercial-rc3-manifest.json'))) {
  assert.equal(digest(bytes), MANIFEST_HASH, 'Unapproved RC3 manifest');
  const m = JSON.parse(bytes);
  assert.equal(m.site, SITE);
  assert.equal(m.schema, 'KAHRELUM_COMMERCIAL_RC3_V1');
  assert.equal(new Set(m.scope.map(row => row.path)).size, 12);
  assert.equal(new Set(m.scope.map(row => row.route)).size, 12);
  assert.equal(m.scope.filter(row => row.baseSha256 === null).length, 2);
  return m.scope;
}

function checkCandidate(root) {
  return scope().map(row => {
    const bytes = fs.readFileSync(path.join(root, row.path.slice(1)));
    assert.equal(digest(bytes), row.candidateSha256, 'Unapproved RC3 candidate: ' + row.path);
    return { ...row, bytes };
  });
}

async function buildRc3(root, live, readPublic) {
  const entries = checkCandidate(root);
  assert.equal(live.version.status, 'FINALIZED', 'Unfinalized baseline');
  assert.equal(live.version.name.split('/').pop(), 'd04bcbdf56f04bcb', 'RC5 baseline release drift');
  assert.equal(live.files.length, 9311, 'RC5 baseline inventory count drift');
  assert.equal(mapDigest(live.fileMap), '9fdd7ed85ed0319154f8cb09a92c52427ddeaf282489bd91f4aed76cdd973245', 'RC5 baseline inventory hash drift');
  assert.match(live.version.name, /^projects\/[^/]+\/sites\/kahrelum-public-hosting\/versions\/[A-Za-z0-9_-]+$/);
  assert.equal(live.files.length, Object.keys(live.fileMap).length, 'Incomplete or duplicate live inventory');
  for (const {path, hash} of live.files) {
    assert.match(hash, HASH);
    assert.equal(live.fileMap[path], hash);
  }
  const desired = { ...live.fileMap }, blobs = {};
  for (const row of entries) {
    const baseHash = live.fileMap[row.path];
    if (row.baseSha256 === null) {
      assert(!baseHash, 'New path already exists: ' + row.path);
      assert.equal((await readPublic(row.route)).status, 404, 'New route no longer returns 404: ' + row.route);
    } else {
      assert(baseHash, 'Expected live path is missing: ' + row.path);
      const { status, bytes } = await readPublic(row.route);
      assert.equal(status, 200, 'Unexpected status for live route: ' + row.route);
      assert.equal(digest(bytes), row.baseSha256, 'Live route drift: ' + row.route);
      assert(matchesPublishedGzipHash(bytes, baseHash), 'Firebase hash mismatch: ' + row.path);
    }
    const compressed = gzipPinned(row.bytes), hash = digest(compressed);
    assert.notEqual(baseHash, hash, 'Unexpected unchanged RC3 route: ' + row.path);
    desired[row.path] = hash;
    blobs[hash] = compressed;
  }
  const changedPaths = Object.keys(desired).filter(p => desired[p] !== live.fileMap[p]).sort();
  assert.deepEqual(changedPaths, entries.map(row => row.path).sort(), 'Unapproved inventory delta');
  assert.equal(Object.keys(desired).length, live.files.length + 2);
  return { desired, blobs, changedPaths, expectedConfig: live.config, baseMapHash: mapDigest(live.fileMap) };
}

async function verifyRc3(origin, read, root) {
  const routes = [];
  for (const {route,candidateSha256} of checkCandidate(root)) {
    const {status, bytes} = await read(origin, route);
    assert.equal(status, 200, 'RC3 served route failed: ' + route);
    assert.equal(digest(bytes), candidateSha256, 'RC3 served bytes differ: ' + route);
    routes.push({route, status, sha256: candidateSha256});
  }
  return routes;
}

function assertPromotionBinding(receipt, live, overlay, source, requested, approvedVersion) {
  assert.equal(requested, PROFILE, 'RC3 requires explicit profile selection');
  assert.equal(receipt.releaseProfile, PROFILE);
  assert.equal(receipt.site, SITE);
  assert(source.clean, 'RC3 promotion requires a clean checkout');
  assert.equal(receipt.sourceCommit, source.commit, 'RC3 source commit differs from preview');
  assert.equal(receipt.baseVersion, live.version.name, 'RC3 baseline version drift');
  assert.equal(receipt.rc3BaseMapHash, overlay.baseMapHash, 'RC3 baseline inventory drift');
  assert.deepEqual(receipt.expectedConfig, live.config);
  assert.deepEqual(receipt.desiredFiles, overlay.desired, 'RC3 receipt contains an unauthorized file delta');
  assert.deepEqual(receipt.changedPaths, overlay.changedPaths);
  assert.match(approvedVersion || '', /^[A-Za-z0-9_-]+$/, 'Set KAHRELUM_RC3_APPROVED_PREVIEW_VERSION only after explicit founder authorization');
  assert.equal(receipt.previewVersion?.split('/').pop(), approvedVersion, 'Wrong preview version authorization');
  const url = new URL(receipt.previewUrl);
  assert(url.protocol === 'https:' && !url.username && !url.password && url.port === '' &&
    url.pathname === '/' && !url.search && !url.hash &&
    /^safe-overlay-[a-f0-9]{12}$/.test(receipt.previewChannel || '') &&
    url.hostname.startsWith(SITE + '--' + receipt.previewChannel + '-') && url.hostname.endsWith('.web.app'),
    'Unexpected RC3 preview origin');
}

async function checkRollback(live, readVersion, readFiles) {
  const base = live.version.name;
  const restored = await readVersion(base);
  assert.equal(restored.name, base, 'Rollback version identity mismatch');
  assert.equal(restored.status, 'FINALIZED', 'Rollback version unavailable');
  assert.deepEqual(restored.config, live.config, 'Rollback config differs');
  const files = await readFiles(base);
  assert.equal(files.length, Object.keys(live.fileMap).length, 'Rollback inventory count differs');
  assert.deepEqual(Object.fromEntries(files.map(x => [x.path,x.hash])), live.fileMap, 'Rollback inventory differs');
  return { rollbackVersion: base, rollbackMapHash: mapDigest(live.fileMap), rollbackFiles: files.length };
}

module.exports = { PROFILE, scope, checkCandidate, buildRc3, verifyRc3, checkRollback, assertPromotionBinding };
