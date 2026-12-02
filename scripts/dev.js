const { spawn } = require('child_process');

const frontendCommand = process.platform === 'win32'
  ? [process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm run dev']]
  : ['npm', ['run', 'dev']];

const processes = [
  spawn(process.execPath, ['server.js'], { cwd: 'backend', stdio: 'inherit' }),
  spawn(frontendCommand[0], frontendCommand[1], { cwd: 'DriveXpress', stdio: 'inherit' })
];

const stop = () => {
  processes.forEach((child) => child.kill());
  process.exit();
};

processes.forEach((child) => child.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`A development service stopped with exit code ${code}.`);
    stop();
  }
}));

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
