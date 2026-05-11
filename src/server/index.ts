import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import authRoutes from './routes/auth';
import resumeRoutes from './routes/resume';
import jobsRoutes from './routes/jobs';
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
app.use(express.json());
app.use(cookieParser());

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
app.use('/api/jobs', jobsRoutes);

// Hardcoded Atlas connection string
const MONGO_URI = 'mongodb://localhost:27017/resume_match_analyzer';
console.log('MongoDB Connection URI:', MONGO_URI.replace(/\/\/.*@/, '//****:****@'));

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
          // No fallback, just log error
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
