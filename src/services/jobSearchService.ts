import path from 'path';
import { createRequire } from 'module';

export interface JobSearchParams {
  keyword: string;
  location: string;
  totalJobs: number;
  resumeText?: string;
  websites?: string[];
}

const require = createRequire(import.meta.url);

export async function searchJobsAcrossWebsites(params: JobSearchParams) {
  const scraperPath = path.resolve(
    process.cwd(),
    'Job-Seeker',
    'naukri.com',
    'scrapers',
    'multi-website-scraper.js'
  );

  const scraperModule = require(scraperPath);
  const scrapeMultipleWebsites = scraperModule.scrapeMultipleWebsites as (config: Record<string, unknown>) => Promise<unknown>;

  if (!scrapeMultipleWebsites) {
    throw new Error('Could not load multi-website scraper function');
  }

  return await scrapeMultipleWebsites({
    keyword: params.keyword,
    location: params.location,
    totalJobs: params.totalJobs,
    resumeText: params.resumeText || '',
    websites: params.websites && params.websites.length > 0 ? params.websites : undefined
  });
}
