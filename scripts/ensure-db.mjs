import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pgsqlDir = path.join(rootDir, 'pgsql');
const pgCtl = path.join(pgsqlDir, 'bin', process.platform === 'win32' ? 'pg_ctl.exe' : 'pg_ctl');
const dataDir = path.join(pgsqlDir, 'data');
const logFile = path.join(pgsqlDir, 'postgres.log');

if (!fs.existsSync(pgCtl) || !fs.existsSync(dataDir)) {
  console.error(`[db] PostgreSQL tidak ditemukan di ${pgsqlDir}`);
  process.exit(1);
}

const action = process.argv[2] === 'stop' ? 'stop' : 'start';
const status = spawnSync(pgCtl, ['-D', dataDir, 'status'], { stdio: 'ignore' });

if (action === 'stop') {
  if (status.status !== 0) process.exit(0);
  const res = spawnSync(pgCtl, ['-D', dataDir, 'stop'], { stdio: 'inherit' });
  process.exit(res.status ?? 1);
}

if (status.status === 0) {
  console.log('[db] PostgreSQL sudah berjalan.');
  process.exit(0);
}

console.log('[db] Menyalakan PostgreSQL...');
const res = spawnSync(pgCtl, ['-D', dataDir, '-l', logFile, 'start'], { stdio: 'inherit' });
process.exit(res.status ?? 1);
