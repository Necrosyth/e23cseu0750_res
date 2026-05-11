import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import authRoutes from './routes/auth';
import resumeRoutes from './routes/resume';
import { setupPuppeteerMCPServer } from '@/services/puppeteerService';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Make environment variables available to the entire application
process.env.VITE_GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY || '';
console.log('Loaded Gemini API key:', process.env.VITE_GEMINI_API_KEY ? 'Yes (length: ' + process.env.VITE_GEMINI_API_KEY.length + ')' : 'No');

const app = express();
// Allow requests from any origin for development purposes
app.use(cors({
  origin: '*',
  credentials: true
}));

// Increase JSON payload limit to handle large resume data with OCR content
app.use(express.json({ 
  limit: '50mb',
  // Add custom error handler for JSON parsing issues
  type: 'application/json',
  verify: (req, res, buf) => {
    // Log large payload warnings
    const sizeInMB = (buf.length / (1024 * 1024)).toFixed(2);
    if (buf.length > 10 * 1024 * 1024) {
      console.warn(`Large payload detected: ${sizeInMB} MB`);
    }
  }
}));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

// Add middleware to handle payload too large errors
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'Request payload too large. Please reduce the size of your data and try again.',
      error: 'Payload Too Large'
    });
  }
  next(error);
});

// Add a basic API health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Set up API routes
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);

// This MONGO_URI is having format issues, let's modify it to use a local fallback more reliably
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/resume_match_analyzer';
console.log('MongoDB Connection URI:', MONGO_URI.replace(/\/\/.*@/, '//****:****@')); // Hide credentials in logs

// Initialize the server
async function initServer() {
  try {
    // Setup MCP Puppeteer server
    await setupPuppeteerMCPServer();

    // Start the Express server
    const PORT = process.env.PORT || 5002;
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);

      // Then try to connect to MongoDB
      console.log('Attempting to connect to MongoDB...');
      mongoose.connect(MONGO_URI)
        .then(() => {
          console.log('Connected to MongoDB successfully');
        })
        .catch(err => {
          console.error('MongoDB connection error:', err);
          console.log('Attempting to connect to local MongoDB instance...');

          // Try connecting to local MongoDB as fallback
          const localMongoURI = 'mongodb://localhost:27017/resume_match_analyzer';
          mongoose.connect(localMongoURI)
            .then(() => {
              console.log('Connected to local MongoDB successfully');
            })
            .catch(localErr => {
              console.error('Local MongoDB connection error:', localErr);
              console.log('Starting MongoDB memory server...');

              // If you want to automatically start the MongoDB memory server, you could do it here
              try {
                const { spawn } = require('child_process');
                const mongoProcess = spawn('npm', ['run', 'dev:mongodb'], {
                  stdio: 'inherit',
                  shell: true
                });

                // Log process events
                mongoProcess.on('error', (error) => {
                  console.error('Failed to start MongoDB memory server:', error);
                });
              } catch (spawnError) {
                console.error('Failed to start MongoDB memory server:', spawnError);
                console.log('API server will continue running without MongoDB. Some features will not work.');
                console.log('Try using the dev:mongodb script to start a MongoDB memory server manually.');
              }
            });
        });
    });

    // Handle server shutdown
    process.on('SIGINT', async () => {
      try {
        if (mongoose.connection.readyState === 1) {
          await mongoose.connection.close();
          console.log('MongoDB connection closed');
        }
        server.close(() => {
          console.log('API server closed');
          process.exit(0);
        });
      } catch (err) {
        console.error('Error during shutdown:', err);
        process.exit(1);
      }
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
  }
}

// Start the server
initServer();