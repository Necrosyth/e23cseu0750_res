/**
 * Sets up the PDF.js worker consistently across the application
 */
import * as pdfjs from 'pdfjs-dist';

export function setupPdfWorker(): void {
  if (typeof window === 'undefined' || !('Worker' in window)) {
    console.warn('Worker not available in this environment, PDF.js will use built-in fallbacks');
    return;
  }

  try {
    // Get the correct version number
    const pdfjsVersion = pdfjs.version;
    console.log('Setting up PDF.js worker for version:', pdfjsVersion);
    
    // Set an empty worker source immediately to allow PDF.js to use its built-in worker
    // This ensures we don't get "No WorkerSrc specified" errors
    pdfjs.GlobalWorkerOptions.workerSrc = '';
    
    // Import the worker directly instead of using CDN
    import('pdfjs-dist/build/pdf.worker.mjs')
      .then(worker => {
        console.log('PDF.js worker loaded from local module');
      })
      .catch(error => {
        console.warn('Could not load PDF.js worker from module:', error);
        
        // Try CDN as fallback using the exact version number
        const workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.js`;
        
        console.log('Trying to load worker from:', workerSrc);
        
        fetch(workerSrc, { method: 'HEAD' })
          .then(response => {
            if (!response.ok) {
              throw new Error(`Worker not found: ${response.status}`);
            }
            console.log('PDF.js worker loaded from unpkg CDN');
            pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
          })
          .catch(cdnError => {
            console.warn(`Could not load PDF.js worker from CDN: ${cdnError.message}`);
            // The empty worker source we set earlier will allow PDF.js to use its built-in worker
          });
      });
  } catch (error) {
    console.error('Error during PDF.js worker setup:', error);
  }
}

// Export pdfjs to avoid duplicate imports
export { pdfjs }; 