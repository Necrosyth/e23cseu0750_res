// This script is for developers who don't have MongoDB installed
// It runs a MongoDB memory server for development/testing
import { MongoMemoryServer } from 'mongodb-memory-server';

async function startDevMongoDB() {
  console.log('Starting MongoDB Memory Server for development...');
  
  try {
    // Create a MongoDB memory server
    // Try to use port 27017 by default (what the app expects)
    // but fall back to a random port if 27017 is in use
    const mongoServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'resume_match_analyzer',
        ip: '127.0.0.1',  // Explicitly set to localhost IP
        port: 27017,
        // Auto_Port: true, // Use if 27017 fails
      },
    });
    
    const uri = mongoServer.getUri();
    console.log(`\n✅ MongoDB Memory Server is running at: ${uri}`);
    console.log(`\nMake sure your .env file has MONGO_URI=${uri}`);
    console.log('\nNOTE: This is an in-memory database. All data will be lost when the server is stopped!');
    console.log('Press Ctrl+C to stop the server\n');
    
    // Keep the script running
    process.stdin.resume();
    
    // Handle shutdown
    const cleanup = async () => {
      console.log('\nStopping MongoDB Memory Server...');
      try {
        await mongoServer.stop();
        console.log('MongoDB Memory Server stopped successfully');
      } catch (err) {
        console.error('Error stopping MongoDB Memory Server:', err);
      }
      process.exit(0);
    };
    
    // Handle various termination signals
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('SIGHUP', cleanup);
    
    // If the process crashes, try to clean up
    process.on('uncaughtException', async (err) => {
      console.error('Uncaught exception:', err);
      await cleanup();
    });

  } catch (err) {
    console.error('Error starting MongoDB Memory Server:', err);
    
    if (err.message && err.message.includes('address already in use')) {
      console.log('\n⚠️ Port 27017 is already in use. This could mean:');
      console.log('  - Another instance of this script is running');
      console.log('  - A real MongoDB server is already running');
      console.log('  - Another application is using port 27017\n');
      
      console.log('Try the following:');
      console.log('1. Stop any MongoDB servers or applications using port 27017');
      console.log('2. Modify the script to use a different port');
      console.log('3. Or update your .env file to point to an existing MongoDB server');
    }
    
    process.exit(1);
  }
}

startDevMongoDB(); 