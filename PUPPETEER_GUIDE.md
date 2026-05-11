# Puppeteer Integration Guide

This application uses Puppeteer and Model Context Protocol (MCP) to provide web scraping capabilities for job requirement extraction. Here's how it works and how to set it up.

## Overview

The integration allows users to:
1. Enter a URL to a job listing (e.g., from naukri.com, LinkedIn, etc.)
2. The system uses Puppeteer to scrape the job description
3. Gemini AI extracts the job requirements from the scraped content
4. The extracted requirements are displayed for the user to review and use in the resume analysis

## Setup Instructions

### Prerequisites

- Node.js 16+ installed
- NPM or Yarn package manager

### Installation

1. Install the dependencies:

```bash
npm install puppeteer @modelcontextprotocol/server-puppeteer
```

2. Configure MCP server:

The application includes an MCP configuration file (`mcp.json`) that sets up the Puppeteer server automatically.

### Configuration Options

#### NPX Method (Default)

This method opens a browser window when scraping:

```json
{
  "mcpServers": {
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"]
    }
  }
}
```

#### Docker Method (Headless)

If you prefer a headless browser (no window):

```json
{
  "mcpServers": {
    "puppeteer": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "--init",
        "-e",
        "DOCKER_CONTAINER=true",
        "mcp/puppeteer"
      ]
    }
  }
}
```

## How It Works

1. When a user enters a URL in the website scraper tab, the application calls the `/api/resume/scrape-job-requirements` endpoint.
2. The server uses Puppeteer to navigate to the URL and extract the content.
3. The extracted content is then passed to the Gemini AI model to identify and extract job requirements.
4. The extracted requirements are sent back to the frontend for display and use in resume analysis.

## Troubleshooting

If you encounter issues with the scraping functionality:

1. Make sure the URL is valid and accessible
2. Check that Puppeteer MCP server is running correctly
3. Some websites may block automated scrapers or require authentication
4. Ensure the job description is loaded on the page before scraping

## Security Considerations

- The Puppeteer integration is configured to run in a secure manner, without dangerous options by default.
- The system only scrapes publicly available job listings that users provide.
- No user credentials or personal information is stored during the scraping process.

## Feature Limitations

- The scraper may not work on all websites, especially those with anti-scraping measures.
- Some job listings may require login access, which is not supported in the current implementation.
- The AI extraction may not capture all requirements with 100% accuracy, especially for complex or unusual job descriptions.

For more information on the MCP and Puppeteer integration, see the [official MCP documentation](https://github.com/modelcontextprotocol/server-puppeteer). 