import { Router, Request, Response } from 'express';
import { searchJobsAcrossWebsites } from '@/services/jobSearchService';

const router = Router();

router.post('/search', async (req: Request, res: Response) => {
  try {
    const {
      keyword = 'software developer',
      location = 'bangalore',
      totalJobs = 30,
      resumeText = '',
      websites = []
    } = req.body || {};

    const numericTotalJobs = Math.max(1, Math.min(Number(totalJobs) || 30, 100));

    const results = await searchJobsAcrossWebsites({
      keyword: String(keyword),
      location: String(location),
      totalJobs: numericTotalJobs,
      resumeText: String(resumeText || ''),
      websites: Array.isArray(websites) ? websites.map(String) : []
    });

    return res.status(200).json({ success: true, results });
  } catch (error) {
    console.error('Job search route error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to search jobs across websites'
    });
  }
});

export default router;
