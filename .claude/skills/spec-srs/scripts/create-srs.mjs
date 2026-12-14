#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const enginePath = [
  path.resolve(__dirname, '..', '..', '..', '..', 'scripts', 'iso-lifecycle-cli.mjs'),
  path.join(os.homedir(), 'tools', 'seed-to-plants', 'scripts', 'iso-lifecycle-cli.mjs'),
  path.join(os.homedir(), 'tools', 'developer-seed-skills', 'scripts', 'iso-lifecycle-cli.mjs'),
].find((p) => fs.existsSync(p));

if (!enginePath) {
  console.error('❌ No se encontró scripts/iso-lifecycle-cli.mjs.');
  process.exit(2);
}

const { createComponentArtifacts, validateSingleDoc } = await import(pathToFileURL(enginePath).href);

const args = process.argv.slice(2);
const opts = { dir: process.cwd(), force: false, json: false, verify: false, id: '', title: '', brs: '', esc: '', api: '', module: '', rationale: '' };
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir' && args[i + 1]) opts.dir = path.resolve(args[++i]);
  else if (args[i] === '--id' && args[i + 1]) opts.id = args[++i];
  else if (args[i] === '--title' && args[i + 1]) opts.title = args[++i];
  else if (args[i] === '--brs' && args[i + 1]) opts.brs = args[++i];
  else if (args[i] === '--esc' && args[i + 1]) opts.esc = args[++i];
  else if (args[i] === '--api' && args[i + 1]) opts.api = args[++i];
  else if (args[i] === '--module' && args[i + 1]) opts.module = args[++i];
  else if (args[i] === '--rationale' && args[i + 1]) opts.rationale = args[++i];
  else if (args[i] === '--force') opts.force = true;
  else if (args[i] === '--json') opts.json = true;
  else if (args[i] === '--verify') opts.verify = true;
}

const comp = opts.id ? 'rf' : 'srs';
const res = createComponentArtifacts(opts.dir, comp, opts);
const validation = opts.verify ? validateSingleDoc(opts.dir, 'srs', null, { explicit: true }) : null;

if (opts.json) {
  console.log(JSON.stringify({ ...res, validation }, null, 2));
} else {
  console.log(`✅ SRS atómico multi-formato generado en ${res.dir} (${res.created.length} archivo(s))`);
  for (const f of res.created) console.log(`  - ${path.relative(opts.dir, f)}`);
}
if (validation && !validation.passed) process.exit(1);
