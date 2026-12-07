import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const result = spawnSync(
  process.execPath,
  [
    resolve('node_modules/supabase/dist/supabase.js'),
    'gen',
    'types',
    'typescript',
    '--remote',
    '--schema',
    'public',
  ],
  {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' },
  },
);

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.error) {
  console.error(`Could not run Supabase CLI: ${result.error.message}`);
  process.exit(1);
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const generatedTypes = result.stdout.trimStart();
if (!generatedTypes.startsWith('export type Json') || !generatedTypes.includes('export type Database')) {
  console.error('Supabase CLI returned no valid TypeScript schema; the existing type file was left untouched.');
  process.exit(1);
}

writeFileSync(resolve('src/types/database.generated.ts'), `${generatedTypes.trimEnd()}\n`, 'utf8');
console.log('Updated src/types/database.generated.ts from the linked Supabase schema.');
