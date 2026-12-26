import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const DATA = path.resolve(process.env.SAMJHAO_DATA ?? path.join(ROOT, '.data'));
fs.mkdirSync(DATA, { recursive: true });

// This project's own .env.local wins over keys exported in the shell, so an old exported key can't shadow it.
const file = path.join(ROOT, '.env.local');
const own: Record<string, string> = {};
if (fs.existsSync(file)) {
  for (const row of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = row.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) own[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

export const env = (name: string): string => own[name] || process.env[name] || '';
/** Only from this project's own file when there is one, so that a key for something else, exported in the shell, is never used. */
export const ours = (name: string): string => (fs.existsSync(file) ? own[name] : process.env[name]) || '';
