import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import User from '../models/User';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const router = Router();

// Set up multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// These routes don't require authentication for testing purposes
router.post('/scrape-job-requirements', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Import the Puppeteer service
    const { scrapeJobRequirements } = await import('@/services/puppeteerService');

    // Scrape the job requirements
    const content = await scrapeJobRequirements(url);

    // Return the scraped content
    return res.json({ success: true, content });
  } catch (error) {
    console.error('Error in scrape job requirements route:', error);
    return res.status(500).json({ error: 'Failed to scrape job requirements' });
  }
});

// Route for analyzing job URLs
router.post('/analyze-job-url', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Import the Puppeteer service
    const { scrapeJobRequirements } = await import('@/services/puppeteerService');

    // Scrape the job requirements
    const content = await scrapeJobRequirements(url);

    // Import the document service
    const { extractJobRequirementsFromWebsite } = await import('@/services/documentService');

    // Extract requirements from the website content
    const requirements = await extractJobRequirementsFromWebsite(content);

    // Return the extracted requirements
    return res.json({ success: true, requirements });
  } catch (error) {
    console.error('Error in analyze job URL route:', error);
    return res.status(500).json({ error: 'Failed to analyze job URL' });
  }
});

router.post('/extract-requirements-from-document', async (req, res) => {
  try {
    const { documentText } = req.body;

    if (!documentText) {
      return res.status(400).json({ error: 'Document text is required' });
    }

    // Import the document service
    const { extractJobRequirementsFromDocument } = await import('@/services/documentService');

    // Extract requirements from the document
    const requirements = await extractJobRequirementsFromDocument(documentText);

    // Return the extracted requirements
    return res.json({ success: true, requirements });
  } catch (error) {
    console.error('Error extracting requirements from document:', error);
    return res.status(500).json({ error: 'Failed to extract requirements from document' });
  }
});

router.post('/extract-requirements-from-website', async (req, res) => {
  try {
    const { websiteContent } = req.body;

    if (!websiteContent) {
      return res.status(400).json({ error: 'Website content is required' });
    }

    try {
      // Import the document service
      const { extractJobRequirementsFromWebsite, mockExtractRequirements } = await import('@/services/documentService');

      // Try to extract requirements using the Gemini API first
      let requirements;
      try {
        requirements = await extractJobRequirementsFromWebsite(websiteContent);
      } catch (extractError) {
        console.log('Error using Gemini extraction, falling back to mock extraction:', extractError);
        requirements = mockExtractRequirements(websiteContent);
      }

      // Return the extracted requirements
      return res.json({ success: true, requirements });
    } catch (serviceError) {
      console.error('Service error in requirements extraction:', serviceError);

      // Use a simplified fallback extraction if everything else fails
      const basicExtraction = websiteContent
        .split(/[.!?]+/)
        .map(s => s.trim())
        .filter(s =>
          s.length > 15 &&
          s.length < 100 &&
          (s.toLowerCase().includes('experience') ||
           s.toLowerCase().includes('skill') ||
           s.toLowerCase().includes('require'))
        )
        .slice(0, 5);

      return res.json({
        success: true,
        requirements: basicExtraction,
        note: 'Using basic fallback extraction due to service error'
      });
    }
  } catch (error) {
    console.error('Error extracting requirements from website:', error);
    return res.status(500).json({ error: 'Failed to extract requirements from website' });
  }
});

// Add a route for extracting text from files
router.post('/extract-text', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // For now, just return the file buffer as text for testing
    // In a real implementation, you would use specific libraries based on file type
    const text = req.file.buffer.toString('utf-8');

    return res.json({ success: true, text });
  } catch (error) {
    console.error('Error extracting text from file:', error);
    return res.status(500).json({ error: 'Failed to extract text from file' });
  }
});

// All other routes require authentication
router.use(requireAuth);

// Create a new resume
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, data, originalFileContent, originalFileName } = req.body;

    // Validate input
    if (!title || !data) {
      return res.status(400).json({ message: 'Title and data are required' });
    }

    // Get user from middleware
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Create new resume with original file content
    const resumeData: any = {
      title,
      data,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Add original file content if provided
    if (originalFileContent) {
      resumeData.originalFileContent = originalFileContent;
    }

    // Add original file name if provided
    if (originalFileName) {
      resumeData.originalFileName = originalFileName;
    }

    user.resumes.push(resumeData);

    // Save user with new resume
    await user.save();

    // Get the newly created resume
    const newResume = user.resumes[user.resumes.length - 1];

    return res.status(201).json({
      message: 'Resume created successfully',
      resume: {
        id: newResume._id,
        title: newResume.title,
        createdAt: newResume.createdAt,
        updatedAt: newResume.updatedAt
      }
    });
  } catch (error) {
    console.error('Create resume error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Get all resumes for the user
router.get('/', async (req: Request, res: Response) => {
  try {
    // Get user from middleware
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Return resumes with limited data
    const resumes = user.resumes.map(resume => ({
      id: resume._id,
      title: resume.title,
      createdAt: resume.createdAt,
      updatedAt: resume.updatedAt
    }));

    return res.status(200).json({ resumes });
  } catch (error) {
    console.error('Get resumes error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Get a specific resume
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get user from middleware
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Find resume
    const resume = user.resumes.find(resume => resume._id.toString() === id);
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    return res.status(200).json({ resume });
  } catch (error) {
    console.error('Get resume error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Update a resume
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, data, originalFileContent, originalFileName } = req.body;

    // Get user from middleware
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Find resume index
    const resumeIndex = user.resumes.findIndex(resume => resume._id.toString() === id);
    if (resumeIndex === -1) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Update resume fields if provided
    if (title) {
      user.resumes[resumeIndex].title = title;
    }

    if (data) {
      user.resumes[resumeIndex].data = data;
    }

    if (originalFileContent !== undefined) {
      user.resumes[resumeIndex].originalFileContent = originalFileContent;
    }

    if (originalFileName !== undefined) {
      user.resumes[resumeIndex].originalFileName = originalFileName;
    }

    // Update updatedAt timestamp
    user.resumes[resumeIndex].updatedAt = new Date();

    // Save changes
    await user.save();

    return res.status(200).json({
      message: 'Resume updated successfully',
      resume: {
        id: user.resumes[resumeIndex]._id,
        title: user.resumes[resumeIndex].title,
        updatedAt: user.resumes[resumeIndex].updatedAt
      }
    });
  } catch (error) {
    console.error('Update resume error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Delete a resume
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get user from middleware
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Find resume index
    const resumeIndex = user.resumes.findIndex(resume => resume._id.toString() === id);
    if (resumeIndex === -1) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Remove resume from array
    user.resumes.splice(resumeIndex, 1);

    // Save changes
    await user.save();

    return res.status(200).json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Delete resume error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;