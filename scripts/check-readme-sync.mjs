import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const READMES = [
  'README.md',
  'README-zh-TW.md',
  'README-en.md',
  'README-ja.md',
  'README-ko.md',
  'README-hi.md',
  'README-es.md',
  'README-pt.md',
  'README-fr.md',
  'README-de.md',
  'README-ru.md',
];

const CANONICAL_SWITCHER =
  '[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)';

const INSTALL_CMD = 'dsh plugin --profile <name> add dsh-ghg';
const CONFIG_KEYS = ['DSH_GHG_HOME'];

function countH2(text) {
  return text.split(/\r?\n/).filter((line) => /^##\s+/.test(line)).length;
}

const errors = [];
const basePath = path.join(ROOT, 'README.md');
if (!fs.existsSync(basePath)) {
  console.error('README.md not found');
  process.exit(1);
}
const baseSections = countH2(fs.readFileSync(basePath, 'utf8'));

for (const file of READMES) {
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing README file: ${file}`);
    continue;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (!content.includes(CANONICAL_SWITCHER)) {
    errors.push(`${file}: missing canonical 11-language switcher`);
  }
  const h2Count = countH2(content);
  if (h2Count !== baseSections) {
    errors.push(`${file}: expected ${baseSections} H2 sections, got ${h2Count}`);
  }
  if (!content.includes(INSTALL_CMD)) {
    errors.push(`${file}: missing install command "${INSTALL_CMD}"`);
  }
  for (const key of CONFIG_KEYS) {
    if (!content.includes(key)) {
      errors.push(`${file}: missing config key "${key}"`);
    }
  }
}

if (errors.length > 0) {
  for (const err of errors) console.error(`[readme-sync] ${err}`);
  process.exit(1);
}

console.log(
  `[readme-sync] ok: ${READMES.length} READMEs, ${baseSections} sections, canonical 11-language switcher, 1 install command, ${CONFIG_KEYS.length} config keys`
);
