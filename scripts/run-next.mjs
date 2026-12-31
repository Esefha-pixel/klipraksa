import { spawn } from 'node:child_process';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const mode = rawArgs[0] === 'start' ? 'start' : 'dev';

let port = process.env.PORT || '3000';
let host = '0.0.0.0';

for (const arg of rawArgs.slice(1)) {
  if (arg.startsWith('--port=')) {
    port = arg.slice('--port='.length) || port;
  } else if (arg.startsWith('--host=')) {
    host = arg.slice('--host='.length) || host;
  }
}

const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, mode, '-p', port, '-H', host], {
  stdio: 'inherit',
  env: { ...process.env, PORT: port },
});

for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => {
    if (!child.killed) {
      child.kill(sig);
    }
  });
}

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
