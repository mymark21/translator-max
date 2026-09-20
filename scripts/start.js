const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const standaloneServer = path.join(rootDir, '.next', 'standalone', 'server.js');

if (fs.existsSync(standaloneServer)) {
  console.log('> Starting Next.js in optimized standalone mode...');

  // Double check that assets exist, run copy script if needed
  const copyScript = path.join(__dirname, 'copy-standalone-assets.js');
  if (fs.existsSync(copyScript)) {
    try {
      require(copyScript);
    } catch (_) {}
  }

  // Run the standalone server
  const port = process.env.PORT || 3000;
  const hostname = process.env.HOSTNAME || '0.0.0.0';
  process.env.PORT = String(port);
  process.env.HOSTNAME = String(hostname);

  require(standaloneServer);
} else {
  console.log('> Standalone server not found, falling back to standard next start...');
  const nextBin = path.join(rootDir, 'node_modules', '.bin', 'next');
  const child = spawn(nextBin, ['start'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
    } else {
      process.exit(code || 0);
    }
  });

  const forwardSignal = (sig) => {
    if (child && !child.killed) {
      child.kill(sig);
    }
  };

  process.on('SIGINT', () => forwardSignal('SIGINT'));
  process.on('SIGTERM', () => forwardSignal('SIGTERM'));
}
