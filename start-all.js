// This script starts all required services for the application

import { spawn } from 'node:child_process';
import { platform } from 'node:os';

// Determine if we're on Windows to handle shell requirements
const isWindows = platform() === 'win32';
const shellOption = isWindows;

console.log('Starting all services...');

// Start MongoDB memory server
console.log('Starting MongoDB memory server...');
const mongoProcess = spawn('npm', ['run', 'dev:mongodb'], { 
  stdio: 'inherit',
  shell: shellOption
});

// Give MongoDB a moment to start up
setTimeout(() => {
  // Start Puppeteer MCP server
  console.log('Starting Puppeteer MCP server...');
  const puppeteerProcess = spawn('npm', ['run', 'start:mcp'], { 
    stdio: 'inherit',
    shell: shellOption
  });

  // Start main application (frontend + backend)
  console.log('Starting main application...');
  const appProcess = spawn('npm', ['run', 'dev'], { 
    stdio: 'inherit',
    shell: shellOption
  });

  // Handle process termination
  const cleanup = () => {
    console.log('Shutting down all services...');
    
    // On Windows, we need to use taskkill to properly terminate the processes
    if (isWindows) {
      try {
        spawn('taskkill', ['/pid', mongoProcess.pid, '/f', '/t'], { shell: true });
        spawn('taskkill', ['/pid', puppeteerProcess.pid, '/f', '/t'], { shell: true });
        spawn('taskkill', ['/pid', appProcess.pid, '/f', '/t'], { shell: true });
      } catch (error) {
        console.error('Error during cleanup:', error);
      }
    } else {
      // On Unix-like systems
      mongoProcess.kill();
      puppeteerProcess.kill();
      appProcess.kill();
    }
    
    process.exit(0);
  };

  // Listen for termination signals
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', cleanup);

  // Handle child process errors
  mongoProcess.on('error', (error) => {
    console.error('MongoDB process error:', error);
  });

  puppeteerProcess.on('error', (error) => {
    console.error('Puppeteer process error:', error);
  });

  appProcess.on('error', (error) => {
    console.error('Application process error:', error);
  });

}, 2000); // Wait 2 seconds for MongoDB to initialize 