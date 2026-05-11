import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { extractPdfText, isImageBasedPage } from '../extractText';

// Mock the dependencies
vi.mock('tesseract.js', () => ({
  createWorker: vi.fn(() => Promise.resolve({
    setProgressHandler: vi.fn(),
    recognize: vi.fn(() => Promise.resolve({
      data: { 
        text: 'Mocked OCR result text', 
        confidence: 85 
      }
    })),
    terminate: vi.fn()
  }))
}));

vi.mock('pdfjs-dist', () => {
  // Create a mock for a PDF page
  const createMockPage = (hasText: boolean) => ({
    getTextContent: () => Promise.resolve({
      items: hasText 
        ? [{ str: 'Sample text content for testing' }, { str: 'More sample text' }] 
        : [{ str: '' }]
    }),
    getViewport: () => ({ width: 800, height: 600 }),
    render: () => ({ promise: Promise.resolve() })
  });

  return {
    getDocument: vi.fn(() => ({
      promise: Promise.resolve({
        numPages: 2,
        getPage: (pageNum: number) => {
          // First page has text, second page is image-based
          return Promise.resolve(createMockPage(pageNum === 1));
        }
      })
    })),
    GlobalWorkerOptions: {
      workerSrc: ''
    },
    version: '2.0.0'
  };
});

vi.mock('idb-keyval', () => ({
  get: vi.fn(() => Promise.resolve(null)),
  set: vi.fn(() => Promise.resolve())
}));

// Mock canvas for browser environment
global.document = {
  ...global.document,
  createElement: vi.fn(() => ({
    getContext: vi.fn(() => ({
      // Stub canvas context methods
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(100) }))
    })),
    width: 0,
    height: 0,
  }))
} as any;

describe('PDF Text Extraction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should extract text from a text-based PDF', async () => {
    // Create a mock PDF file
    const mockPdfFile = new File(['mock pdf content'], 'test.pdf', { 
      type: 'application/pdf' 
    });

    const result = await extractPdfText(mockPdfFile);

    // Text from the text-based page should be included
    expect(result.text).toContain('Sample text content for testing');
    
    // Since page 2 is mocked as an image page, it should trigger OCR
    expect(result.text).toContain('Mocked OCR result text');
    
    // Page 2 should be marked as potentially having errors (it's OCR'd)
    expect(result.pageErrors).toContain(2);
    
    // Page 1 should not be in the error list (it's text-based)
    expect(result.pageErrors).not.toContain(1);
  });

  it('should detect image-based pages correctly', async () => {
    // Mock a page with very little text
    const imagePage = {
      getTextContent: () => Promise.resolve({
        items: [{ str: '' }]
      })
    };

    // Mock a page with sufficient text
    const textPage = {
      getTextContent: () => Promise.resolve({
        items: Array(25).fill({ str: 'text' })
      })
    };

    // Test image-based page detection
    expect(await isImageBasedPage(imagePage)).toBe(true);
    expect(await isImageBasedPage(textPage)).toBe(false);
  });

  it('should handle cache hits', async () => {
    const { get } = require('idb-keyval');
    
    // Mock a cache hit
    get.mockResolvedValueOnce({
      text: 'Cached PDF text',
      pageErrors: [3]
    });

    const mockPdfFile = new File(['mock pdf content'], 'cached.pdf', { 
      type: 'application/pdf' 
    });

    const result = await extractPdfText(mockPdfFile);

    // Should return cached result
    expect(result.text).toBe('Cached PDF text');
    expect(result.pageErrors).toEqual([3]);
    
    // Should not call PDF.js extraction
    const { getDocument } = require('pdfjs-dist');
    expect(getDocument).not.toHaveBeenCalled();
  });

  it('should report progress if callback provided', async () => {
    const progressCallback = vi.fn();
    
    const mockPdfFile = new File(['mock pdf content'], 'test.pdf', { 
      type: 'application/pdf' 
    });

    await extractPdfText(mockPdfFile, { onProgress: progressCallback });

    // Should call progress callback at least once per page
    expect(progressCallback).toHaveBeenCalledTimes(2);
    
    // First call should be for page 1
    expect(progressCallback).toHaveBeenCalledWith(1, expect.any(Number));
  });
}); 