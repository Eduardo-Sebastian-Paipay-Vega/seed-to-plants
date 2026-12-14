#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = [
  path.resolve(__dirname, '..', '..', '..', '..', 'scripts', 'iso-lifecycle-cli.mjs'),
  path.join(os.homedir(), 'tools', 'seed-to-plants', 'scripts', 'iso-lifecycle-cli.mjs'),
  path.join(os.homedir(), 'tools', 'developer-seed-skills', 'scripts', 'iso-lifecycle-cli.mjs'),
].find((p) => fs.existsSync(p));

if (!cliPath) {
  console.error('❌ No se encontró scripts/iso-lifecycle-cli.mjs.');
  process.exit(2);
}

try {
  execFileSync(process.execPath, [cliPath, 'exportar-docx', ...process.argv.slice(2)], {
    stdio: 'inherit',
  });
} catch (err) {
  process.exit(err.status || 1);
}
