// Builds engine/rules.json from the rule files, so the engine always runs on the
// settings written in rules/ (the rules are the source of truth, not the code).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = {};
const walk = d => readdirSync(d).forEach(f => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  if (!f.endsWith('.md') || f.startsWith('_') || f === 'README.md' || f === 'glossary.md') return;
  const m = readFileSync(p, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  if (!m) return;
  const fm = YAML.parse(m[1]);
  if (!fm || !fm.id) return;
  out[fm.id] = { tier: fm.tier, title: fm.title, status: fm.status, settings: fm.settings || {} };
});
walk(join(root, 'rules'));
walk(join(root, 'defences'));
walk(join(root, 'blocks'));
writeFileSync(join(root, 'engine', 'rules.json'), JSON.stringify(out, null, 1));
console.log(`rules.json: ${Object.keys(out).length} rules`);
