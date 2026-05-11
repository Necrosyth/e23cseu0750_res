import puppeteer from 'puppeteer';

// Helper function for delays
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Scrapes job requirements from a given URL using Puppeteer
 * @param url The URL to scrape
 * @returns The extracted job description content
 */
export async function scrapeJobRequirements(url: string): Promise<string> {
  console.log(`Starting to scrape URL: ${url}`);
  try {
    // Launch a new browser instance in non-headless mode to make it visible
    console.log('Launching browser...');
    const browser = await puppeteer.launch({
      headless: process.env.NODE_ENV === 'production' ? true : 'new', // Use headless mode in production, new mode in dev
      defaultViewport: { width: 1366, height: 768 },
      args: [
        '--start-maximized',
        '--disable-blink-features=AutomationControlled',
        '--no-sandbox',
        '--disable-setuid-sandbox'
      ]
    });
    
    // Create a new page
    console.log('Creating new page...');
    const page = await browser.newPage();
    
    // Set a user agent to appear more like a regular browser
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // Disable webdriver to avoid detection
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      // @ts-ignore
      delete navigator.__proto__.webdriver;
    });
    
    // Navigate to the URL
    console.log(`Navigating to ${url}...`);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
    console.log('Page loaded');
    
    // Add a small delay to ensure page content is fully loaded
    await delay(2000);
    
    // Handle cookie consent if it appears
    try {
      const cookieButton = await page.$('.accept-button, .cookie-consent-button, button[data-cy="accept"]');
      if (cookieButton) {
        console.log('Clicking cookie consent button...');
        await cookieButton.click();
        await delay(1000);
      }
    } catch (error) {
      console.log('No cookie consent needed or unable to click it');
    }
    
    // Scroll the page to load all content
    console.log('Starting to scroll the page...');
    await simpleScroll(page);
    console.log('Page fully scrolled');
    
    // For Naukri specifically, try to find and click job description tabs
    if (url.includes('naukri.com')) {
      console.log('Naukri.com detected - looking for job description tabs...');
      
      // Selectors specific to Naukri.com
      const tabSelectors = [
        'a[href="#job-description"]',
        'a[href="#jd-container"]',
        'li[data-tab="job-description"]',
        'li.jd-tab',
        'div.jd',
        'div.job-desc'
      ];
      
      for (const selector of tabSelectors) {
        try {
          const elements = await page.$$(selector);
          if (elements.length > 0) {
            console.log(`Found ${elements.length} job description tab elements with selector: ${selector}`);
            await elements[0].click();
            await delay(2000);
            console.log('Clicked on job description tab');
            break;
          }
        } catch (error) {
          console.log(`Error with tab selector ${selector}: ${(error as Error).message}`);
        }
      }
    }
    
    // Try to find and click "Show More" or "See More" buttons to expand content
    console.log('Looking for "Show More" buttons to expand content...');
    
    // Use JavaScript evaluation to find buttons with text instead of :contains
    try {
      // Look for buttons with text that includes "Show More"
      await page.evaluate(() => {
        const findButtonsByText = (searchText) => {
          const elements = Array.from(document.querySelectorAll('button, a'));
          return elements.filter(el => 
            el.innerText && 
            el.innerText.toLowerCase().includes(searchText.toLowerCase())
          );
        };
        
        const showMoreButtons = findButtonsByText('Show More');
        const seeMoreButtons = findButtonsByText('See More');
        const viewMoreButtons = findButtonsByText('View More');
        
        const allButtons = [...showMoreButtons, ...seeMoreButtons, ...viewMoreButtons];
        
        for (const button of allButtons) {
          button.click();
        }
      });
      
      console.log('Clicked on any "Show More" buttons found via JavaScript');
      await delay(2000);
    } catch (error) {
      console.log(`Error finding and clicking "Show More" buttons: ${(error as Error).message}`);
    }
    
    // Standard button selectors (without :contains)
    const showMoreSelectors = [
      'button[aria-expanded="false"]',
      '.show-more-less-html__button--more',
      '.show-more-button',
      '.jobs-description__footer-button',
      // Naukri specific
      '.showMore',
      '.view-more-container',
      'a.viewMoreBtn'
    ];
    
    for (const selector of showMoreSelectors) {
      try {
        const showMoreButtons = await page.$$(selector);
        if (showMoreButtons.length > 0) {
          console.log(`Found ${showMoreButtons.length} "Show More" buttons with selector: ${selector}`);
          for (const button of showMoreButtons) {
            await button.click();
            await delay(1000); // Wait after each click
          }
        }
      } catch (error) {
        // Just log and continue if a selector fails
        console.log(`Error trying selector ${selector}: ${(error as Error).message}`);
      }
    }
    
    // Wait after expanding content
    await delay(2000);
    
    // Extract all text content from the page
    console.log('Extracting page content...');
    const content = await page.evaluate(() => {
      // Common job listing selectors to target
      const jobDescriptionSelectors = [
        // Naukri specific selectors
        '.jd-desc',
        '#jd-desc',
        '.job-desc',
        '#job-description',
        '.about-company',
        '.details-container',
        'section.job-desc',
        '.job-description-main',
        // Generic selectors
        'div.job-description',
        'div.description',
        'div.jobDescription',
        'div.job-details',
        'div#job-description',
        'section.job-desc',
        'div.jd-description',
        'div.jobDescriptionText',
        'div[data-testid="jobDescriptionText"]',
        'div.job_description',
        '.job-description',
        '.description',
        'article.description',
        '.jobs-description__content',
        '.jobs-box__html-content'
      ];
      
      // Try to find job description content using common selectors
      for (const selector of jobDescriptionSelectors) {
        const element = document.querySelector(selector);
        if (element && element.textContent) {
          console.log(`Found content using selector: ${selector}`);
          return element.textContent.trim();
        }
      }
      
      // If no specific job description found, try looking for main content
      const mainSelectors = [
        'main',
        'article',
        '.main-content',
        '#main-content',
        '.content-main',
        // Naukri specific
        '.main',
        '#root'
      ];
      
      for (const selector of mainSelectors) {
        const element = document.querySelector(selector);
        if (element && element.textContent) {
          return element.textContent.trim();
        }
      }
      
      // If no specific job description found, return the body text
      // as a fallback
      console.log('No specific job section found, using body text');
      return document.body.innerText;
    });
    
    // Save the extracted content to a file for debugging
    try {
      // Save the content to a text file for review
      const fs = require('fs');
      fs.writeFileSync('scraped-content.txt', content);
      console.log('Saved scraped content to scraped-content.txt');
      
      // Take a screenshot of the final page state
      await page.screenshot({ path: 'final-page.png', fullPage: true });
      console.log('Saved final page screenshot to final-page.png');
    } catch (fileError) {
      console.error('Error saving content or screenshot:', fileError);
    }
    
    // Log a preview of the extracted content
    console.log('Content extracted. Preview:');
    console.log(content.substring(0, 200) + '...');
    
    // Keep the browser open for 5 seconds to allow user to see it
    console.log('Waiting 5 seconds before closing browser...');
    await delay(5000);
    
    // Close the browser
    console.log('Closing browser');
    await browser.close();
    
    return content;
  } catch (error) {
    console.error('Error scraping job requirements:', error);
    throw new Error(`Failed to scrape job requirements: ${(error as Error).message}`);
  }
}

/**
 * Sets up the Puppeteer MCP server using the NPX method
 * @returns A promise that resolves when the server is configured
 */
export async function setupPuppeteerMCPServer(): Promise<void> {
  try {
    // Initialize the MCP server configuration for Puppeteer
    // This is a placeholder that would be replaced with actual MCP integration code
    console.log('Setting up Puppeteer MCP server...');
    
    // In a production environment, you would actually handle the server initialization here
    
    return Promise.resolve();
  } catch (error) {
    console.error('Error setting up Puppeteer MCP server:', error);
    throw new Error(`Failed to set up Puppeteer MCP server: ${(error as Error).message}`);
  }
}

/**
 * Simple scrolling function that works with all Puppeteer versions
 * @param page The Puppeteer page object
 */
async function simpleScroll(page: puppeteer.Page): Promise<void> {
  console.log('Starting simple scrolling process...');
  
  try {
    // Get the initial page height
    const initialHeight = await page.evaluate(() => document.body.scrollHeight);
    console.log(`Initial page height: ${initialHeight}px`);
    
    // Take several screenshots at different scroll positions
    for (let i = 0; i < 10; i++) {
      // Scroll down by 500px each time
      await page.evaluate(() => {
        window.scrollBy(0, 500);
      });
      
      // Wait a moment for content to load
      await delay(1000);
      
      console.log(`Scroll step ${i} completed`);
      
      // Check if we've reached the bottom
      const isAtBottom = await page.evaluate(() => {
        return window.innerHeight + window.scrollY >= document.body.scrollHeight;
      });
      
      if (isAtBottom) {
        console.log('Reached the bottom of the page');
        break;
      }
    }
    
    // Scroll back to top
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
  } catch (error) {
    console.error('Error during simple scroll:', error);
  }
} 