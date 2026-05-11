import { describe, it, expect, vi } from 'vitest';
import { calculateAtsScore } from '../scoreEngine';

// Mock the resumeParser module
vi.mock('@/utils/resumeParser', () => ({
  extractSkills: vi.fn((text) => {
    // Return different skills based on the input text
    if (text.includes('javascript')) {
      return ['JavaScript', 'React', 'Node.js', 'TypeScript', 'HTML', 'CSS'];
    } else if (text.includes('python')) {
      return ['Python', 'Django', 'Flask', 'SQL', 'AWS'];
    } else {
      return ['Communication', 'Leadership', 'Project Management'];
    }
  })
}));

describe('ATS Score Engine', () => {
  // Test for a tech resume with good matches
  it('should calculate a high score for a well-matched tech resume', () => {
    const resumeText = `
      JavaScript Developer with 5 years of experience.
      Proficient in React and Node.js development.
      Experience with TypeScript, HTML, CSS, and modern frontend frameworks.
      Developed scalable applications using RESTful APIs.
      Implemented CI/CD pipelines for automated testing and deployment.
      Bachelor's degree in Computer Science.
    `;

    const requirements = ['JavaScript', 'React', 'Node.js', 'TypeScript', 'Git'];

    const result = calculateAtsScore({
      resumeText,
      jobTitle: 'JavaScript Developer',
      requirements,
      jobType: 'tech'
    });

    // Check for a high overall score
    expect(result.score).toBeGreaterThan(75);
    
    // Check that skills were matched correctly
    expect(result.matchedSkills).toContain('JavaScript');
    expect(result.matchedSkills).toContain('React');
    expect(result.matchedSkills).toContain('Node.js');
    expect(result.matchedSkills).toContain('TypeScript');
    
    // Check that key highlights were generated
    expect(result.keyHighlights.length).toBeGreaterThan(0);
  });

  // Test for a resume with poor matches
  it('should calculate a lower score for a poorly matched resume', () => {
    const resumeText = `
      Python Developer with experience in data analysis.
      Worked with Django and Flask frameworks.
      Experience with SQL databases and AWS cloud services.
      Bachelor's degree in Statistics.
    `;

    const requirements = ['JavaScript', 'React', 'Angular', 'Vue.js', 'Node.js'];

    const result = calculateAtsScore({
      resumeText,
      jobTitle: 'Frontend Developer',
      requirements,
      jobType: 'tech'
    });

    // Check for a lower overall score
    expect(result.score).toBeLessThan(60);
    
    // Check that most skills are in the missing list
    expect(result.missingSkills).toContain('JavaScript');
    expect(result.missingSkills).toContain('React');
    expect(result.missingSkills).toContain('Angular');
    
    // Check that improvement areas were generated
    expect(result.improvementAreas.length).toBeGreaterThan(0);
  });

  // Test for a non-tech resume
  it('should evaluate a non-tech resume for a marketing position', () => {
    const resumeText = `
      Marketing Specialist with 3 years of experience.
      Led social media campaigns and content strategy.
      Experience with email marketing and SEO optimization.
      Bachelor's degree in Marketing.
      Strong communication and leadership skills.
    `;

    const requirements = ['Social Media', 'Content Marketing', 'SEO', 'Analytics'];

    const result = calculateAtsScore({
      resumeText,
      jobTitle: 'Marketing Specialist',
      requirements,
      jobType: 'marketing'
    });

    // Check for a reasonable score
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.score).toBeLessThanOrEqual(90);
    
    // Verify that the keyword analysis was performed
    expect(result.keywordDensity.topKeywords.length).toBeGreaterThan(0);
  });

  // Test formatting evaluation
  it('should evaluate resume formatting correctly', () => {
    // Resume with good formatting
    const wellFormattedResume = `
      CONTACT INFORMATION
      John Doe
      Email: john@example.com
      Phone: (123) 456-7890

      EDUCATION
      Bachelor of Science in Computer Science
      University of Example, 2015-2019

      EXPERIENCE
      Software Engineer, Tech Company Inc.
      • Developed web applications using React and Node.js
      • Implemented RESTful APIs for mobile applications
      • Collaborated with design team to improve user experience

      SKILLS
      • JavaScript • React • Node.js • TypeScript • Git
    `;

    const goodResult = calculateAtsScore({
      resumeText: wellFormattedResume,
      jobTitle: 'Software Engineer',
      requirements: ['JavaScript', 'React', 'Node.js'],
      jobType: 'tech'
    });

    // Resume with poor formatting
    const poorlyFormattedResume = `
      John Doe
      john@example.com
      Software Engineer with experience in JavaScript and React.
      I have worked on multiple projects and have a good understanding of web development.
    `;

    const poorResult = calculateAtsScore({
      resumeText: poorlyFormattedResume,
      jobTitle: 'Software Engineer',
      requirements: ['JavaScript', 'React', 'Node.js'],
      jobType: 'tech'
    });

    // Well-formatted resume should have a higher formatting score
    expect(goodResult.fileFormatting.score).toBeGreaterThan(poorResult.fileFormatting.score);
    
    // Poorly formatted resume should have more formatting issues
    expect(poorResult.fileFormatting.issues.length).toBeGreaterThan(goodResult.fileFormatting.issues.length);
  });

  // Test keyword density analysis
  it('should analyze keyword density correctly', () => {
    const resumeText = `
      JavaScript developer with 5 years of JavaScript experience.
      Proficient in JavaScript frameworks like React.
      Experience with Node.js and TypeScript.
      Developed JavaScript applications for various clients.
      JavaScript is my primary programming language.
    `;

    const result = calculateAtsScore({
      resumeText,
      jobTitle: 'JavaScript Developer',
      requirements: ['JavaScript', 'React', 'Node.js'],
      jobType: 'tech'
    });

    // Check that JavaScript is a top keyword
    const hasJavaScript = result.keywordDensity.topKeywords.some(
      keyword => keyword.keyword.toLowerCase().includes('javascript')
    );
    expect(hasJavaScript).toBe(true);
    
    // Find the JavaScript keyword entry
    const javascriptKeyword = result.keywordDensity.topKeywords.find(
      keyword => keyword.keyword.toLowerCase().includes('javascript')
    );
    
    // JavaScript should appear multiple times
    if (javascriptKeyword) {
      expect(javascriptKeyword.count).toBeGreaterThan(3);
    }
  });
}); 