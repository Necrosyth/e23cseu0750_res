/**
 * Resume parser utility to extract structured information from various resume types
 */

type ExtractedInfo = {
  [key: string]: string | string[] | number | null;
};

/**
 * Extract structured information from a resume text
 * @param resumeText The full text of the resume
 * @param jobType The type of job (tech, marketing, healthcare, etc.)
 * @returns Structured information extracted from the resume
 */
export async function extractResumeInfo(resumeText: string, jobType: string = 'general'): Promise<ExtractedInfo> {
  try {
    // Define common sections to look for in any resume
    const sections = {
      contact: /contact|information|phone|email|address/i,
      education: /education|qualification|degree|university|college|school/i,
      experience: /experience|employment|work|history|job/i,
      skills: /skills|expertise|proficiency|competencies/i,
      projects: /projects|portfolio|works/i,
      certifications: /certification|certificate|accreditation/i,
      languages: /languages|linguistic/i
    };

    // Initialize extracted info object with common fields
    const extractedInfo: ExtractedInfo = {
      name: extractName(resumeText),
      email: extractEmail(resumeText),
      phone: extractPhone(resumeText),
      location: extractLocation(resumeText),
      education: extractEducation(resumeText),
      experience: extractExperience(resumeText),
      skills: extractSkills(resumeText, jobType),
      languages: extractLanguages(resumeText),
      certifications: extractCertifications(resumeText)
    };

    // Add job-type specific extractions
    if (jobType === 'tech') {
      extractedInfo.programmingLanguages = extractProgrammingLanguages(resumeText);
      extractedInfo.frameworks = extractFrameworks(resumeText);
      extractedInfo.databases = extractDatabases(resumeText);
      extractedInfo.tools = extractDevTools(resumeText);
    } else if (jobType === 'marketing') {
      extractedInfo.platforms = extractMarketingPlatforms(resumeText);
      extractedInfo.campaigns = extractCampaigns(resumeText);
      extractedInfo.analytics = extractAnalyticsTools(resumeText);
    } else if (jobType === 'healthcare') {
      extractedInfo.clinicalSkills = extractClinicalSkills(resumeText);
      extractedInfo.medicalLicenses = extractMedicalLicenses(resumeText);
    } else if (jobType === 'finance') {
      extractedInfo.financialSoftware = extractFinancialSoftware(resumeText);
      extractedInfo.regulations = extractFinancialRegulations(resumeText);
    }

    // Remove any empty or null fields
    for (const key in extractedInfo) {
      if (extractedInfo[key] === null || 
          (Array.isArray(extractedInfo[key]) && (extractedInfo[key] as string[]).length === 0) ||
          extractedInfo[key] === '') {
        delete extractedInfo[key];
      }
    }

    return extractedInfo;
  } catch (error) {
    console.error('Error parsing resume:', error);
    return {};
  }
}

// Helper functions for specific information extraction

function extractName(text: string): string | null {
  // Simple heuristic: First line might be the name
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  if (lines.length > 0) {
    const firstLine = lines[0].trim();
    // Check if it's likely a name (no special characters, not too long)
    if (firstLine.length < 50 && !/[@#$%^&*()_+=[\]{}|\\/<>]/.test(firstLine)) {
      return firstLine;
    }
  }
  return null;
}

function extractEmail(text: string): string | null {
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  const matches = text.match(emailRegex);
  return matches ? matches[0] : null;
}

function extractPhone(text: string): string | null {
  // Match various phone number formats
  const phoneRegex = /(\+\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?(\d{3}[-.\s]?\d{4})/g;
  const matches = text.match(phoneRegex);
  return matches ? matches[0] : null;
}

function extractLocation(text: string): string | null {
  // This is a simplified approach, actual implementation would be more complex
  const locationSection = text.match(/(?:Address|Location|City|State)[:|\s]+([^\n]+)/i);
  return locationSection ? locationSection[1].trim() : null;
}

function extractEducation(text: string): string[] {
  const educationSection = extractSection(text, /education|qualification|academic/i, 500);
  if (!educationSection) return [];
  
  // Look for degree patterns
  const degreeRegex = /(?:Bachelor|Master|PhD|B\.?A|B\.?S|B\.?E|M\.?A|M\.?S|M\.?B\.?A|Ph\.?D)\.?(?:\s+(?:of|in|on))?\s+[A-Za-z\s]+/gi;
  const degrees = educationSection.match(degreeRegex) || [];
  
  // Look for school/university patterns
  const schoolRegex = /(?:University|College|Institute|School)\s+of\s+[A-Za-z\s]+|[A-Za-z\s]+(?:University|College|Institute|School)/gi;
  const schools = educationSection.match(schoolRegex) || [];
  
  return [...degrees, ...schools].filter((item, index, self) => 
    self.indexOf(item) === index && item.trim().length > 0
  );
}

function extractExperience(text: string): string[] {
  const experienceSection = extractSection(text, /experience|employment|work history/i, 1000);
  if (!experienceSection) return [];
  
  // Try to extract job titles and companies
  const jobTitleRegex = /(?:^|\n)([A-Z][A-Za-z\s]+)(?:\s+at|\s*[-|–]\s*|\s*,\s*)([A-Za-z0-9\s\.]+)/gm;
  const matches = [...experienceSection.matchAll(jobTitleRegex)];
  
  const results: string[] = [];
  for (const match of matches) {
    if (match[1] && match[2]) {
      results.push(`${match[1].trim()} at ${match[2].trim()}`);
    }
  }
  
  return results;
}

export function extractSkills(text: string, jobType: string): string[] {
  const skillsSection = extractSection(text, /skills|expertise|proficiencies|competencies/i, 500);
  if (!skillsSection) return [];
  
  // Extract comma or bullet separated skills
  const skillsList = skillsSection
    .split(/[,•·\-\n]/)
    .map(skill => skill.trim())
    .filter(skill => 
      skill.length > 0 && 
      skill.length < 50 && 
      !/^(and|or|with|the|at|[0-9])$/i.test(skill)
    );
  
  return skillsList;
}

function extractLanguages(text: string): string[] {
  const languageSection = extractSection(text, /languages|linguistic/i, 200);
  if (!languageSection) return [];
  
  // Common languages to look for
  const commonLanguages = [
    'English', 'Spanish', 'French', 'German', 'Chinese', 'Mandarin', 'Japanese',
    'Hindi', 'Arabic', 'Portuguese', 'Russian', 'Italian', 'Korean', 'Dutch',
    'Turkish', 'Swedish', 'Polish', 'Vietnamese', 'Thai', 'Persian'
  ];
  
  const foundLanguages = commonLanguages.filter(lang => 
    new RegExp(`\\b${lang}\\b`, 'i').test(languageSection)
  );
  
  // Also check for any language followed by proficiency level
  const languagePatterns = /([A-Za-z]+)\s*(?::|-)?\s*(?:fluent|native|professional|intermediate|beginner|advanced)/gi;
  const matches = [...languageSection.matchAll(languagePatterns)];
  for (const match of matches) {
    if (match[1] && !foundLanguages.includes(match[1])) {
      foundLanguages.push(match[1]);
    }
  }
  
  return foundLanguages;
}

function extractCertifications(text: string): string[] {
  const certSection = extractSection(text, /certification|certificate|accreditation/i, 300);
  if (!certSection) return [];
  
  // Look for certification patterns
  const certLines = certSection.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0 && line.length < 100);
  
  return certLines;
}

// Job-specific extraction functions

function extractProgrammingLanguages(text: string): string[] {
  const commonLanguages = [
    'JavaScript', 'Python', 'Java', 'C\\+\\+', 'C#', 'PHP', 'TypeScript',
    'Ruby', 'Swift', 'Kotlin', 'Go', 'Rust', 'Scala', 'Perl', 'Haskell',
    'Objective-C', 'R', 'Dart', 'Groovy', 'Lua', 'MATLAB', 'Shell'
  ];
  
  return findKeywords(text, commonLanguages);
}

function extractFrameworks(text: string): string[] {
  const commonFrameworks = [
    'React', 'Angular', 'Vue', 'Express', 'Django', 'Flask', 'Spring',
    'ASP\\.NET', 'Laravel', 'Ruby on Rails', 'Symfony', 'Next\\.js',
    'Svelte', 'TensorFlow', 'PyTorch', 'Ember', 'Meteor', 'Gatsby',
    'jQuery', 'Bootstrap', 'Tailwind'
  ];
  
  return findKeywords(text, commonFrameworks);
}

function extractDatabases(text: string): string[] {
  const commonDatabases = [
    'MySQL', 'PostgreSQL', 'MongoDB', 'SQLite', 'Oracle', 'SQL Server',
    'MariaDB', 'Redis', 'Cassandra', 'Elasticsearch', 'DynamoDB',
    'Firestore', 'Neo4j', 'Couchbase', 'Firebase'
  ];
  
  return findKeywords(text, commonDatabases);
}

function extractDevTools(text: string): string[] {
  const commonTools = [
    'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Docker', 'Kubernetes',
    'Jenkins', 'Travis CI', 'CircleCI', 'Jira', 'Confluence', 'Slack',
    'VS Code', 'IntelliJ', 'Eclipse', 'Postman', 'Swagger', 'npm', 'yarn',
    'Webpack', 'Babel', 'ESLint'
  ];
  
  return findKeywords(text, commonTools);
}

function extractMarketingPlatforms(text: string): string[] {
  const platforms = [
    'Google Ads', 'Facebook Ads', 'Instagram', 'Twitter', 'LinkedIn',
    'TikTok', 'Pinterest', 'YouTube', 'Snapchat', 'HubSpot', 'Marketo',
    'Mailchimp', 'Constant Contact', 'Hootsuite', 'Buffer', 'Sprout Social'
  ];
  
  return findKeywords(text, platforms);
}

function extractCampaigns(text: string): string[] {
  const campaignSection = extractSection(text, /campaign|marketing initiative|promotion/i, 500);
  if (!campaignSection) return [];
  
  const campaignLines = campaignSection.split('\n')
    .map(line => line.trim())
    .filter(line => 
      line.length > 10 && 
      line.length < 100 &&
      /campaign|initiative|promotion|launch|strategy/i.test(line)
    );
  
  return campaignLines;
}

function extractAnalyticsTools(text: string): string[] {
  const tools = [
    'Google Analytics', 'Adobe Analytics', 'Mixpanel', 'Amplitude',
    'Tableau', 'Power BI', 'Looker', 'Hotjar', 'Crazy Egg', 'SEMrush',
    'Ahrefs', 'Moz', 'Google Search Console', 'Google Tag Manager'
  ];
  
  return findKeywords(text, tools);
}

function extractClinicalSkills(text: string): string[] {
  const skills = [
    'Patient Care', 'Vital Signs', 'Medical Records', 'EHR', 'EMR',
    'Patient Assessment', 'Medication Administration', 'Diagnostics',
    'Treatment Planning', 'Wound Care', 'Injections', 'Phlebotomy',
    'Triage', 'CPR', 'BLS', 'ACLS', 'PALS'
  ];
  
  return findKeywords(text, skills);
}

function extractMedicalLicenses(text: string): string[] {
  const licenseSection = extractSection(text, /license|certification|credential/i, 300);
  if (!licenseSection) return [];
  
  const licenseLines = licenseSection.split('\n')
    .map(line => line.trim())
    .filter(line => 
      line.length > 5 && 
      line.length < 100 &&
      /license|certified|registered|board/i.test(line)
    );
  
  return licenseLines;
}

function extractFinancialSoftware(text: string): string[] {
  const software = [
    'QuickBooks', 'SAP', 'Oracle Financials', 'Sage', 'Xero', 'NetSuite',
    'Microsoft Dynamics', 'FreshBooks', 'Wave', 'Zoho Books', 'Intacct',
    'BlackLine', 'Hyperion', 'Bloomberg Terminal', 'FactSet', 'Capital IQ'
  ];
  
  return findKeywords(text, software);
}

function extractFinancialRegulations(text: string): string[] {
  const regulations = [
    'GAAP', 'IFRS', 'SOX', 'GDPR', 'SEC', 'Basel', 'Dodd-Frank',
    'AML', 'KYC', 'FATCA', 'FINRA', 'FBAR', 'CRS', 'EMIR'
  ];
  
  return findKeywords(text, regulations);
}

// Helper functions

function extractSection(text: string, sectionRegex: RegExp, maxLength: number = 500): string | null {
  // Get the part of the text that might contain the section
  const sectionMatch = text.match(new RegExp(`(?:${sectionRegex.source})(?:s|:|\\n)?(.{1,${maxLength}})`, 'i'));
  return sectionMatch ? sectionMatch[1] : null;
}

function findKeywords(text: string, keywords: string[]): string[] {
  return keywords.filter(keyword => 
    new RegExp(`\\b${keyword}\\b`, 'i').test(text)
  );
}

export default extractResumeInfo; 