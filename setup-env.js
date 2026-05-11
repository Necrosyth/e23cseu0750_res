// This script creates a .env file with required environment variables
import fs from 'fs';
import path from 'path';

const envContent = `PORT=5000
MONGO_URI=mongodb://localhost:27017/resume_match_analyzer
# Add other environment variables below as needed
`;

const envPath = path.resolve(process.cwd(), '.env');

try {
  fs.writeFileSync(envPath, envContent, 'utf8');
  console.log(`✅ Created .env file at ${envPath}`);
  console.log('Local MongoDB URI has been set');
} catch (error) {
  console.error('❌ Error creating .env file:', error);
} 