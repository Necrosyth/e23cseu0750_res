import type { CandidateProfile } from '@/types/Screening';

export type LinkedInParseResult = {
  profile?: CandidateProfile;
  rawText: string;
  source: 'json' | 'text';
};

const safeArray = (value: any) => (Array.isArray(value) ? value : []);
const safeString = (value: any) => (typeof value === 'string' ? value : '');
const safeNumber = (value: any) => (typeof value === 'number' ? value : 0);

const mapPositions = (positions: any[]) =>
  positions.map((position) => ({
    company: safeString(position.companyName || position.company || position.organization),
    role: safeString(position.title || position.role),
    duration: safeString(position.dateRange || position.duration || ''),
    domain: safeString(position.industry || position.domain || ''),
    highlights: safeArray(position.highlights || position.description ? [position.description] : [])
  }));

const mapEducation = (education: any[]) =>
  education.map((item) => ({
    degree: safeString(item.degree || item.degreeName || item.fieldOfStudy),
    institution: safeString(item.schoolName || item.institution || item.school),
    year: safeNumber(item.endYear || item.graduationYear || item.year)
  }));

const mapProjects = (projects: any[]) =>
  projects.map((item) => ({
    name: safeString(item.name || item.projectName),
    description: safeString(item.description || ''),
    technologies: safeArray(item.technologies || item.tech || [])
  }));

const mapSkills = (skills: any[]) =>
  skills
    .map((skill) => (typeof skill === 'string' ? skill : skill?.name))
    .filter(Boolean) as string[];

export const parseLinkedInInput = (input: string): LinkedInParseResult => {
  const trimmed = input.trim();
  if (!trimmed) {
    return { rawText: '', source: 'text' };
  }

  try {
    const json = JSON.parse(trimmed);
    const firstName = safeString(json.firstName || json.profile?.firstName);
    const lastName = safeString(json.lastName || json.profile?.lastName);
    const fullName = safeString(json.fullName || json.profile?.fullName || `${firstName} ${lastName}`.trim());
    const positions = safeArray(json.positions || json.experience || json.positionGroups || json.profile?.positions);
    const education = safeArray(json.education || json.profile?.education);
    const skills = mapSkills(safeArray(json.skills || json.profile?.skills || []));
    const certifications = mapSkills(safeArray(json.certifications || json.profile?.certifications || []));
    const projects = safeArray(json.projects || json.profile?.projects || []);
    const totalExperienceYears = safeNumber(json.totalExperienceYears || json.profile?.totalExperienceYears);

    const profile: CandidateProfile = {
      name: fullName,
      email: safeString(json.email || json.profile?.email),
      phone: safeString(json.phone || json.profile?.phone),
      currentTitle: safeString(json.headline || json.profile?.headline || json.currentTitle),
      totalExperienceYears,
      skills,
      workHistory: mapPositions(positions),
      education: mapEducation(education),
      certifications,
      projects: mapProjects(projects),
      communicationSample: safeString(json.summary || json.profile?.summary || json.about || '')
    };

    return {
      profile,
      rawText: JSON.stringify(json, null, 2),
      source: 'json'
    };
  } catch {
    return { rawText: trimmed, source: 'text' };
  }
};
