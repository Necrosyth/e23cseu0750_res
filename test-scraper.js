// Test script for the Puppeteer scraper
// Run this with: node test-scraper.js <url>

import puppeteer from 'puppeteer';
import fs from 'fs/promises';

// Helper function for delays using Promise
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function scrapeUrl(url) {
  console.log(`Starting to scrape URL: ${url}`);
  try {
    // Launch a new browser instance in non-headless mode
    console.log('Launching browser...');
    const browser = await puppeteer.launch({
      headless: false,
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
    
    // Set extra HTTP headers to appear more human-like
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'sec-ch-ua': '"Not A(Brand";v="99", "Google Chrome";v="121", "Chromium";v="121"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"'
    });
    
    // Set consistent viewport
    await page.setViewport({ width: 1366, height: 768 });
    
    // Disable webdriver to avoid detection
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      delete navigator.__proto__.webdriver;
    });
    
    // Navigate to the URL with extended timeout
    console.log(`Navigating to ${url}...`);
    await page.goto(url, { 
      waitUntil: 'networkidle2', 
      timeout: 60000 
    });
    console.log('Page loaded');
    
    // Take initial screenshot
    console.log('Taking initial screenshot...');
    await page.screenshot({ path: 'screenshot-initial.png' });
    console.log('Initial screenshot saved');

    // Handle cookie consent for Naukri if it appears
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
    
    // Check if there's a login wall that needs to be handled
    const hasLoginWall = await page.evaluate(() => {
      return document.body.innerText.includes('Please log in') || 
             document.body.innerText.includes('Sign in') ||
             document.querySelector('.login-form') !== null;
    });
    
    if (hasLoginWall) {
      console.log('Detected login wall. Job sites often require authentication.');
      console.log('Consider using a different job site or logging in manually.');
    }
    
    // Try both scrolling methods
    console.log('First attempt: Manual scrolling...');
    await simpleScroll(page);
    
    // Wait for a moment after scrolling
    console.log('Waiting for dynamic content to load...');
    await delay(3000);
    
    // Take a screenshot after scrolling
    console.log('Taking screenshot after scrolling...');
    await page.screenshot({ path: 'screenshot-after-scroll.png', fullPage: true });
    console.log('Post-scroll screenshot saved');
    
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
          console.log(`Error with tab selector ${selector}: ${error.message}`);
        }
      }
    }
    
    // Take another screenshot after tab interaction
    await page.screenshot({ path: 'screenshot-after-tab.png', fullPage: true });
    console.log('Post-tab interaction screenshot saved');
    
    // Try to find and click "Show More" or "See More" buttons to expand content
    console.log('Looking for "Show More" buttons to expand content...');
    const showMoreSelectors = [
      'button[aria-expanded="false"]',
      'button:contains("Show More")',
      'button:contains("See More")',
      'a:contains("Show More")',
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
        console.log(`Error trying selector ${selector}: ${error.message}`);
      }
    }
    
    // Wait after expanding content
    await delay(2000);
    
    // Take another screenshot after expanding content
    console.log('Taking screenshot after expanding content...');
    await page.screenshot({ 
      path: 'screenshot-expanded.png', 
      fullPage: true 
    });
    console.log('Expanded screenshot saved');
    
    // Extract all text content from the page
    console.log('Extracting page content...');
    const content = await page.evaluate(() => {
      // First, look for job description sections with common selectors - Naukri specific first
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
        if (element && element.textContent.trim().length > 100) {
          console.log(`Found content using selector: ${selector}`);
          return {
            source: selector,
            text: element.textContent.trim()
          };
        }
      }
      
      // If no specific job description found, fall back to looking for the main content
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
        if (element && element.textContent.trim().length > 200) {
          return {
            source: selector,
            text: element.textContent.trim()
          };
        }
      }
      
      // As a last resort, return the body text
      return {
        source: 'body',
        text: document.body.innerText
      };
    });
    
    // Log where content was found
    console.log(`Content found using selector: ${content.source}`);
    
    // Log a preview of the extracted content
    console.log('\n===== CONTENT PREVIEW (first 500 chars) =====\n');
    console.log(content.text.substring(0, 500) + '...');
    console.log('\n==========================================\n');
    
    // Log more extensive content
    console.log('\n===== EXTENDED CONTENT (first 2000 chars) =====\n');
    console.log(content.text.substring(0, 2000) + '...');
    console.log('\n==========================================\n');
    
    // Save the content to a file
    console.log('Saving content to scraped-content.txt');
    await fs.writeFile('scraped-content.txt', content.text);
    
    // Keep the browser open for visual confirmation
    console.log('Browser will stay open for 30 seconds for visual confirmation...');
    await delay(30000);
    
    // Close the browser
    console.log('Closing browser');
    await browser.close();
    
    console.log('Scraping completed successfully');
    return content.text;
  } catch (error) {
    console.error('Error during scraping:', error);
    return null;
  }
}

// Simple scrolling function that works with all Puppeteer versions
async function simpleScroll(page) {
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
      
      // Take a screenshot at this position
      await page.screenshot({ path: `scroll-step-${i}.png` });
      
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
    
    // Final full-page screenshot
    await page.screenshot({ path: 'scroll-complete.png', fullPage: true });
    console.log('Full page screenshot taken after scrolling');
    
    // Scroll back to top
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
  } catch (error) {
    console.error('Error during simple scroll:', error);
  }
}

// Get URL from command line arguments
const url = process.argv[2];
if (!url) {
  console.error('Please provide a URL to scrape');
  console.error('Usage: node test-scraper.js <url>');
  process.exit(1);
}

// Run the scraper
scrapeUrl(url).catch(console.error); 