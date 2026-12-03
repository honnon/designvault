import { spawn } from 'node:child_process';
import path from 'node:path';

const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'dev', '--', '--hostname', '127.0.0.1', '--port', process.env.PORT ?? '3100'], {
  env: {
    ...process.env,
    DESIGNVAULT_PASSWORD_SALT: process.env.DESIGNVAULT_PASSWORD_SALT ?? 'qa-browser-salt-2026',
    DESIGNVAULT_ADMIN_PASSWORD: process.env.DESIGNVAULT_ADMIN_PASSWORD ?? 'AdminPass123!',
    DESIGNVAULT_DATA_DIR: process.env.DESIGNVAULT_DATA_DIR ?? path.join(process.cwd(), '.data-playwright'),
  },
  shell: true,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});


