#!/usr/bin/env node
/**
 * bseg — Alias CLI para el Flujo BSEG (Fase 0 + Fase 1).
 * Mapea `bseg sync global` -> `node scripts/seed.mjs sync-global`
 * y delega cualquier otro subcomando a `scripts/seed.mjs`.
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedScript = path.join(__dirname, 'seed.mjs');
const rawArgs = process.argv.slice(2);

let mappedArgs = rawArgs;
if (rawArgs[0] === 'sync' && rawArgs[1] === 'global') {
  mappedArgs = ['sync-global', ...rawArgs.slice(2)];
}

const result = spawnSync(process.execPath, [seedScript, ...mappedArgs], { stdio: 'inherit' });
process.exit(result.status ?? 1);
