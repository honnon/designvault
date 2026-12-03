import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scryptSync } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const action = process.argv[2] ?? 'setup';
loadLocalConfig();
const databaseUrl = process.env.DATABASE_URL;

function loadLocalConfig() {
  const file = path.join(root, '.env.local');
  if (!existsSync(file)) return;

  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    const value = match[2];
    const quote = value[0];
    process.env[match[1]] = value.length >= 2 && (quote === '"' || quote === "'") && value.at(-1) === quote
      ? value.slice(1, -1)
      : value;
  }
}

if (!databaseUrl || databaseUrl.includes('replace-with')) {
  console.error('Set DATABASE_URL to a local development PostgreSQL database; the example placeholder is not usable.');
  process.exit(1);
}

const psql = resolvePsql();

function resolvePsql() {
  const executable = process.platform === 'win32' ? 'psql.exe' : 'psql';
  if (process.env.PG_BIN) {
    const configured = path.basename(process.env.PG_BIN).toLowerCase() === executable.toLowerCase()
      ? process.env.PG_BIN
      : path.join(process.env.PG_BIN, executable);
    if (existsSync(configured)) return configured;
    throw new Error(`PG_BIN does not contain ${executable}.`);
  }

  if (process.platform === 'win32') {
    const installRoot = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'PostgreSQL');
    if (existsSync(installRoot)) {
      const installations = readdirSync(installRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(installRoot, entry.name, 'bin', executable))
        .reverse();
      const installedPsql = installations.find(existsSync);
      if (installedPsql) return installedPsql;
    }
  }

  return executable;
}

function runSql(file, variables = []) {
  const result = spawnSync(psql, [
    '--no-psqlrc',
    '--set=ON_ERROR_STOP=1',
    `--dbname=${databaseUrl}`,
    ...variables.map(([name, value]) => `--set=${name}=${value}`),
    `--file=${path.join(root, 'database', file)}`,
  ], { cwd: root, env: process.env, stdio: 'inherit', windowsHide: true });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`psql failed while running database/${file} (exit ${result.status ?? 'unknown'}).`);
  }
}

function createSeedVariables() {
  const salt = process.env.DESIGNVAULT_DB_SEED_SALT;
  if (!salt || salt.length < 16 || salt.includes('replace-with')) {
    throw new Error('Set DESIGNVAULT_DB_SEED_SALT to a local-only random salt of at least 16 characters.');
  }

  const accounts = [
    { parameter: 'admin_password_hash', environmentName: 'DESIGNVAULT_DB_ADMIN_PASSWORD', userId: 'dev-admin' },
    { parameter: 'member_password_hash', environmentName: 'DESIGNVAULT_DB_MEMBER_PASSWORD', userId: 'dev-member' },
    { parameter: 'seller_password_hash', environmentName: 'DESIGNVAULT_DB_SELLER_PASSWORD', userId: 'dev-seller' },
  ].map((account) => ({ ...account, password: process.env[account.environmentName] }));
  for (const { environmentName, password } of accounts) {
    if (!password || password.length < 16 || password.includes('replace-with')) {
      throw new Error(`Set ${environmentName} to a local-only password of at least 16 characters.`);
    }
  }
  if (new Set(accounts.map(({ password }) => password)).size !== accounts.length) {
    throw new Error('Use a different local-only password for each seeded account.');
  }

  return accounts.map(({ parameter, password, userId }) => [
    parameter,
    scryptSync(password, `${salt}:${userId}`, 64).toString('hex'),
  ]);
}

try {
  if (action === 'schema') {
    runSql('schema.sql');
  } else if (action === 'seed') {
    runSql('seed-dev.sql', createSeedVariables());
  } else if (action === 'verify') {
    runSql('verify.sql');
  } else if (action === 'setup') {
    const seedVariables = createSeedVariables();
    runSql('schema.sql');
    runSql('seed-dev.sql', seedVariables);
    runSql('verify.sql');
  } else {
    throw new Error(`Unknown action "${action}". Use setup, schema, seed, or verify.`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
