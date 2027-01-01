// Fails when a pull request changes the app but not its version, or when the version has no changelog entry.
// Development tools don't count: only the packages that end up in the app.
// Usage: node scripts/check-version.mjs <base ref>, for example origin/main
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const APP = ['src', 'public', 'index.html', 'vite.config.ts', '.env.production'];
const base = process.argv[2];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const fail = text => { console.error(text); process.exit(1); };
if (!base) fail('Falta la rama contra la que comparar.');

const pkg = JSON.parse(readFileSync('package.json', 'utf8')), old = JSON.parse(git('show', `${base}:package.json`));
const version = pkg.version, before = old.version;
const packages = JSON.stringify(pkg.dependencies) !== JSON.stringify(old.dependencies) ? 'package.json (dependencies)' : '';
const changed = [git('diff', '--name-only', base, '--', ...APP).trim(), packages].filter(Boolean).join('\n');

if (changed && version === before) fail(`La app cambió y la versión sigue en ${version}. Subila: npm version <nueva> --no-git-tag-version\n${changed}`);
if (!readFileSync('CHANGELOG.md', 'utf8').split('\n').some(l => l.startsWith(`## ${version} `))) fail(`Falta la entrada "## ${version} — fecha" en CHANGELOG.md.`);
console.log(version === before ? `Sin cambios en la app: sigue en ${version}.` : `Versión: ${before} → ${version}.`);
