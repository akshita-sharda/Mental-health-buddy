// Optional integration: serve this frontend through the existing Python website.
// Copies static files only. No database, API, or model file is modified.
import { cp, mkdir, readFile, writeFile, access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspace = path.dirname(frontend);
const source = path.join(frontend, 'dist');
const target = path.join(workspace, 'website', 'dist');
const backup = path.join(workspace, 'legacy', 'before-universe-buddy');
await access(path.join(workspace, 'website', 'server.py'));
const html = await readFile(path.join(source, 'index.html'), 'utf8');
if (!html.includes('Universe Buddy')) throw new Error('Build Universe Buddy before syncing.');

// Keep the original UI available for restoration. Existing backups are preserved.
let backedUp = false;
try { await access(backup); backedUp = true; } catch {}
if (!backedUp) {
  await mkdir(backup, { recursive: true });
  let previousExists = false;
  try { await access(path.join(target, 'index.html')); previousExists = true; } catch {}
  if (previousExists) await cp(target, backup, { recursive: true });
  else await writeFile(path.join(backup, 'README.md'), 'Fresh checkout: no previous static interface to back up.\n');
}
await mkdir(path.join(target, 'assets'), { recursive: true });
await cp(path.join(source, 'assets'), path.join(target, 'assets'), { recursive: true });
await writeFile(path.join(target, 'index.html'), html);
console.log('Universe Buddy copied to website/dist. Previous UI backed up in legacy/before-universe-buddy.');
