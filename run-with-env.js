// This script runs the application with required environment variables
import { spawn } from 'child_process';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

// Get the current directory
const __dirname = dirname(fileURLToPath(import.meta.url));

// Set environment variables for the application
const env = {
  ...process.env,
  PORT: '5001',
  MONGO_URI: 'mongodb+srv://tusharharsan:Tushar%401234@cluster0.jkbq7vh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0',
  // This is a placeholder - replace with your actual Gemini API key
  VITE_GEMINI_API_KEY: 'AIzaSyAVvVopP4AKtz4S8L8oSHzYkxj0_W44vNQ',
};

// Print instructions
console.log('Starting Resume Match Analyzer with environment variables...');
console.log('NOTE: You need to replace the Gemini API key with your actual key.');
console.log('You can get a key from https://aistudio.google.com/app/apikey');
console.log('');

// Run the start-all.js script
const startProcess = spawn('node', ['start-all.js'], {
  env,
  stdio: 'inherit',
  cwd: __dirname,
});

startProcess.on('close', (code) => {
  console.log(`Process exited with code ${code}`);
}); 