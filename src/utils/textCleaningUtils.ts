/**
 * Utilities for cleaning and improving text extracted from PDFs and documents
 */

/**
 * Clean extracted text to improve readability and remove gibberish
 */
export function cleanExtractedText(text: string): string {
  if (!text || text.length < 10) return text;
  
  try {
    // Replace gibberish characters
    let cleaned = text
      // Remove null bytes and other control characters
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Replace common PDF artifacts (replacement character and other unicode oddities)
      .replace(/[\uFFFD\uFEFF\u200B]/g, '')
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      // Fix line breaks - add newline where likely paragraph breaks occur
      .replace(/(?<=[a-z,;:])(?=[A-Z])/g, '\n')
      // Remove duplicate line breaks
      .replace(/\n{3,}/g, '\n\n');
      
    // Only keep lines with significant readable content (at least 40% alphanumeric)
    const lines = cleaned.split('\n');
    const filteredLines = lines.filter(line => {
      if (line.trim().length < 3) return false;
      
      // Calculate percentage of alphanumeric characters
      const alphanumeric = line.replace(/[^a-zA-Z0-9]/g, '').length;
      const ratio = alphanumeric / line.trim().length;
      
      return ratio >= 0.4;
    });
    
    cleaned = filteredLines.join('\n');
    
    return cleaned;
  } catch (error) {
    console.error('Error during text cleaning:', error);
    return text; // Return original if cleaning fails
  }
}

/**
 * Format and clean certificate text to extract key information
 */
export function formatCertificateText(text: string): string {
  if (!text || text.length < 20) return text;
  
  try {
    // Clean the text first
    const cleanedText = cleanExtractedText(text);
    
    // Extract key information using regex patterns
    const nameMatch = cleanedText.match(/(?:certif(?:ies|icate)|awarded to|presented to|this is to certify that)\s+([A-Z][a-z]+ [A-Z][a-z]+)/i);
    const dateMatch = cleanedText.match(/(?:dated|date|issued|day|on the)\s+(\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?[A-Za-z]+,?\s+\d{4})/i);
    const courseMatch = cleanedText.match(/(?:course|program|certification|completion of)\s+([^.,]+)/i);
    
    // Format the extracted data
    let formattedText = "## Certificate Information\n\n";
    
    if (nameMatch) {
      formattedText += `**Recipient:** ${nameMatch[1].trim()}\n\n`;
    }
    
    if (courseMatch) {
      formattedText += `**Course/Program:** ${courseMatch[1].trim()}\n\n`;
    }
    
    if (dateMatch) {
      formattedText += `**Date:** ${dateMatch[1].trim()}\n\n`;
    }
    
    formattedText += "## Full Certificate Text\n\n" + cleanedText;
    
    return formattedText;
  } catch (error) {
    console.error('Error formatting certificate text:', error);
    return text; // Return original if formatting fails
  }
}

/**
 * Detect if text is likely a certificate
 */
export function isCertificateText(text: string): boolean {
  if (!text || text.length < 20) return false;
  
  const lowerText = text.toLowerCase();
  
  // Look for certificate indicators
  const indicators = [
    'certificate', 
    'certification',
    'certify',
    'awarded to',
    'presented to',
    'achievement',
    'completion',
    'successfully completed',
    'this is to certify'
  ];
  
  return indicators.some(indicator => lowerText.includes(indicator));
}

/**
 * Check if text is primarily gibberish
 */
export function isGibberishText(text: string): boolean {
  if (!text || text.length < 20) return true;
  
  // Sample the text (first 1000 chars max)
  const sample = text.substring(0, 1000);
  
  // Check for high frequency of non-printable or unusual characters
  const unusualCharCount = sample.split('').filter(char => {
    const code = char.charCodeAt(0);
    return (code < 32 || code > 126) && 
           code !== 9 && // tab
           code !== 10 && // line feed
           code !== 13; // carriage return
  }).length;
  
  const unusualRatio = unusualCharCount / sample.length;
  
  // Check for absence of common English words
  const hasCommonWords = 
    text.includes(' the ') ||
    text.includes(' and ') ||
    text.includes(' to ') ||
    text.includes(' of ') ||
    text.includes(' in ') ||
    text.includes(' is ');
  
  return (unusualRatio > 0.15) || !hasCommonWords;
} 