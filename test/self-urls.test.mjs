// Self-URLs. The repo was renamed DEONTO-FLASH and GitHub Pages paths are
// case-sensitive: /deonto-flash/ is a 404 for crawlers, curl and og:image
// consumers (the redirect stub at the old path needs JavaScript). Every reference
// to the site or the repo must spell the name exactly as GitHub serves it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOM = 'DEONTO-FLASH';
const BASE = `https://fschmutz.github.io/${NOM}/`;

// Any spelling of the repo name, in a Pages URL, a github.com or raw URL or a
// root-absolute path (quoted, in url() or unquoted after =); group 1 is the name
// as written. The name must end there: `.git`, `,` or `>` after it still count.
const MOTIF = /(?:github\.io\/|(?:github\.com|githubusercontent\.com)\/fschmutz\/|["'(=]\/)(deonto-flash)(?![\w-])/gi;

function mauvaisesReferences(texte) {
  const trouvees = [];
  for (const m of texte.matchAll(MOTIF)) {
    if (m[1] !== NOM) trouvees.push(m[0]);
  }
  return trouvees;
}

test('le détecteur refuse toute autre casse du nom', () => {
  for (const mauvais of [
    'https://fschmutz.github.io/deonto-flash/',
    'https://fschmutz.github.io/deonto-flash',
    'https://fschmutz.github.io/Deonto-Flash/assets/og.png',
    'https://github.com/fschmutz/deonto-flash/wiki',
    'https://github.com/fschmutz/deonto-flash)',
    '<link href="/deonto-flash/css/app.css">',
    "url('/deonto-flash/fonts/x.woff2')",
    'git clone https://github.com/fschmutz/deonto-flash.git',
    '<https://fschmutz.github.io/deonto-flash>',
    'https://fschmutz.github.io/deonto-flash, y',
    '[app](fschmutz.github.io/deonto-flash]',
    '<a href=/deonto-flash/x>',
    'https://raw.githubusercontent.com/fschmutz/deonto-flash/main/README.md'
  ]) {
    assert.equal(mauvaisesReferences(mauvais).length, 1, mauvais);
  }
  for (const bon of [
    BASE,
    'https://github.com/fschmutz/DEONTO-FLASH/wiki',
    '<link href="/DEONTO-FLASH/css/app.css">',
    "localStorage.getItem('deonto-flash:v1')",
    "const CACHE = 'deonto-flash-2026.08.28.1';",
    '"name": "deonto-flash"'
  ]) {
    assert.deepEqual(mauvaisesReferences(bon), [], bon);
  }
});

test('aucun fichier suivi ne référence le site ou le dépôt sous une autre casse', () => {
  // Every tracked text file naming the repo in any case (binary files skipped
  // by -I). This file holds the wrong spellings on purpose, as fixtures.
  const fichiers = execFileSync('git', ['grep', '-I', '-l', '-i', '-z', 'deonto-flash'], { cwd: RACINE, encoding: 'utf8' })
    .split('\0')
    .filter((f) => f && f !== 'test/self-urls.test.mjs');
  assert.ok(fichiers.includes('index.html'), 'git grep n’a pas vu index.html');
  const fautes = [];
  for (const f of fichiers) {
    const texte = readFileSync(join(RACINE, f), 'utf8');
    for (const r of mauvaisesReferences(texte)) fautes.push(`${f}: ${r}`);
  }
  assert.deepEqual(fautes, []);
});

test('index.html annonce l’adresse réelle du site', () => {
  const html = readFileSync(join(RACINE, 'index.html'), 'utf8');
  assert.ok(html.includes(`<link rel="canonical" href="${BASE}">`), 'canonical');
  assert.ok(html.includes(`<meta property="og:url" content="${BASE}">`), 'og:url');
  for (const m of html.matchAll(/content="(https:\/\/fschmutz\.github\.io\/[^"]+)"/g)) {
    assert.ok(m[1].startsWith(BASE), m[1]);
    const local = m[1].slice(BASE.length);
    if (local) assert.ok(existsSync(join(RACINE, local)), `${m[1]} absent du dépôt`);
  }
});

test('404.html charge ses ressources sous le vrai chemin, et elles existent', () => {
  const html = readFileSync(join(RACINE, '404.html'), 'utf8');
  const absolus = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(absolus.length >= 3, 'la 404 doit charger ses styles et pointer vers l’accueil');
  for (const chemin of absolus) {
    assert.ok(chemin.startsWith(`/${NOM}/`), chemin);
    const local = chemin.slice(NOM.length + 2);
    if (local) assert.ok(existsSync(join(RACINE, local)), `${chemin} absent du dépôt`);
  }
});
