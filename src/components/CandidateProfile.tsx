import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Mail, Phone, MapPin, Linkedin, Github, Globe, Award, BookOpen, Briefcase, Code } from 'lucide-react';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface CandidateProfileProps {
  extractedInfo: {
    [key: string]: string | string[] | number | null;
  };
  matchPercentage: number;
}

const CandidateProfile = ({ extractedInfo, matchPercentage }: CandidateProfileProps) => {
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Animation for the profile card
    if (profileRef.current) {
      gsap.from(profileRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power2.out'
      });

      // Animate profile sections
      gsap.from('.profile-section', {
        opacity: 0,
        y: 15,
        stagger: 0.1,
        duration: 0.5,
        ease: 'power2.out',
        delay: 0.3
      });
    }
  }, []);

  // Helper function to get initials from name
  const getInitials = (name: string | null | undefined): string => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Get basic candidate information with fallbacks
  const name = extractedInfo.fullName || extractedInfo.name || 'Candidate';
  const email = extractedInfo.email || null;
  const phone = extractedInfo.phoneNumber || extractedInfo.phone || null;
  const location = extractedInfo.location || extractedInfo.address || null;
  const linkedin = extractedInfo.linkedin || null;
  const github = extractedInfo.github || null;
  const website = extractedInfo.website || extractedInfo.portfolio || null;
  
  // Education information
  const education = extractedInfo.education || extractedInfo.qualifications || null;
  const degrees = extractedInfo.degrees || null;
  
  // Experience information
  const yearsOfExperience = extractedInfo.yearsOfExperience || null;
  const companies = extractedInfo.companies || null;
  const positions = extractedInfo.positions || null;
  
  // Skills information
  const skills = extractedInfo.skills || [];
  const programmingLanguages = extractedInfo.programmingLanguages || null;
  const certifications = extractedInfo.certifications || null;
  
  // Additional information
  const projects = extractedInfo.projects || null;
  const achievements = extractedInfo.achievements || extractedInfo.awards || null;
  
  // Determine experience level label
  const getExperienceLevel = (years: number): string => {
    if (years < 1) return 'Entry Level';
    if (years <= 2) return 'Junior';
    if (years <= 5) return 'Mid-Level';
    if (years <= 8) return 'Senior';
    if (years <= 12) return 'Lead/Principal';
    return 'Director/Executive';
  };

  // Match score color
  const matchScoreColor =
    matchPercentage >= 80 ? 'bg-emerald-500 text-white' :
    matchPercentage >= 60 ? 'bg-amber-500 text-white' :
    'bg-rose-500 text-white';

  return (
    <div ref={profileRef} className="space-y-6">
      <Card className="shadow-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        {/* Header with avatar and basic info */}
        <div className="bg-white p-6 flex flex-col md:flex-row gap-6 items-center md:items-start">
          <div className="relative">
            <Avatar className="h-24 w-24 border-4 border-white">
              <AvatarFallback className="text-2xl bg-secondary text-secondary-foreground">
                {getInitials(name as string)}
              </AvatarFallback>
            </Avatar>
            <div className={`absolute -bottom-2 -right-2 rounded-full px-2 py-1 text-xs font-bold ${matchScoreColor}`}>
              {matchPercentage}% Match
            </div>
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">{name}</h2>
            <div className="text-black mb-3">
              {positions && Array.isArray(positions) && positions.length > 0 ? (
                <p>{positions[0]}</p>
              ) : (
                <p>Professional</p>
              )}
              {yearsOfExperience && (
                <p className="text-sm">
                  {yearsOfExperience} years experience • {getExperienceLevel(yearsOfExperience as number)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 justify-center md:justify-start">
              {email && (
                <a 
                  href={`mailto:${email}`} 
                  className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 transition text-black rounded-full px-3 py-1 text-sm"
                >
                  <Mail className="h-3 w-3" />
                  <span>Email</span>
                </a>
              )}
              {phone && (
                <a 
                  href={`tel:${phone}`} 
                  className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 transition text-black rounded-full px-3 py-1 text-sm"
                >
                  <Phone className="h-3 w-3" />
                  <span>Phone</span>
                </a>
              )}
              {location && (
                <div className="flex items-center gap-1 bg-gray-100 text-black rounded-full px-3 py-1 text-sm">
                  <MapPin className="h-3 w-3" />
                  <span>{location}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Social profiles */}
        {(linkedin || github || website) && (
          <div className="bg-gray-50 px-6 py-3">
            <div className="flex flex-wrap gap-4 justify-center md:justify-start">
              {linkedin && (
                <a 
                  href={linkedin as string} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-700 hover:text-primary transition"
                >
                  <Linkedin className="h-4 w-4" />
                  <span>LinkedIn</span>
                </a>
              )}
              {github && (
                <a 
                  href={github as string} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-700 hover:text-primary transition"
                >
                  <Github className="h-4 w-4" />
                  <span>GitHub</span>
                </a>
              )}
              {website && (
                <a 
                  href={website as string} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-gray-700 hover:text-primary transition"
                >
                  <Globe className="h-4 w-4" />
                  <span>Website</span>
                </a>
              )}
            </div>
          </div>
        )}
        
        {/* Profile content */}
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left column: Experience and Companies */}
            <div className="space-y-6">
              {/* Experience section */}
              {(companies || positions) && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <Briefcase className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Professional Experience</h3>
                  </div>
                  <div className="space-y-3">
                    {companies && Array.isArray(companies) && companies.length > 0 && (
                      <div>
                        <h4 className="text-sm text-muted-foreground mb-1">Companies</h4>
                        <ul className="list-disc list-inside space-y-1">
                          {companies.map((company, index) => (
                            <li key={index}>{company}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {positions && Array.isArray(positions) && positions.length > 0 && (
                      <div>
                        <h4 className="text-sm text-muted-foreground mb-1">Positions Held</h4>
                        <ul className="list-disc list-inside space-y-1">
                          {positions.map((position, index) => (
                            <li key={index}>{position}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Education section */}
              {(education || degrees) && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Education</h3>
                  </div>
                  <div className="space-y-3">
                    {education && Array.isArray(education) && education.length > 0 && (
                      <div>
                        <h4 className="text-sm text-muted-foreground mb-1">Institutions</h4>
                        <ul className="list-disc list-inside space-y-1">
                          {education.map((edu, index) => (
                            <li key={index}>{edu}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {degrees && Array.isArray(degrees) && degrees.length > 0 && (
                      <div>
                        <h4 className="text-sm text-muted-foreground mb-1">Degrees</h4>
                        <ul className="list-disc list-inside space-y-1">
                          {degrees.map((degree, index) => (
                            <li key={index}>{degree}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* Middle column: Skills and Programming Languages */}
            <div className="space-y-6">
              {/* Skills section */}
              {skills && Array.isArray(skills) && skills.length > 0 && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <Code className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Skills & Expertise</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {skills.map((skill, index) => (
                      <Badge key={index} variant="outline" className="bg-secondary/20">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                  
                  {programmingLanguages && Array.isArray(programmingLanguages) && programmingLanguages.length > 0 && (
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-2">Programming Languages</h4>
                      <div className="flex flex-wrap gap-2">
                        {programmingLanguages.map((lang, index) => (
                          <Badge key={index} variant="secondary">
                            {lang}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {/* Certifications section */}
              {certifications && Array.isArray(certifications) && certifications.length > 0 && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <Award className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Certifications</h3>
                  </div>
                  <ul className="list-disc list-inside space-y-1">
                    {certifications.map((cert, index) => (
                      <li key={index}>{cert}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            {/* Right column: Projects and Achievements */}
            <div className="space-y-6">
              {/* Projects section */}
              {projects && Array.isArray(projects) && projects.length > 0 && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <Code className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Projects</h3>
                  </div>
                  <div className="space-y-3">
                    {projects.slice(0, 3).map((project, index) => (
                      <div key={index} className="border-l-2 border-primary pl-3">
                        <p className="font-medium">{project.split('\n')[0]}</p>
                        {project.split('\n').length > 1 && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {project.split('\n').slice(1).join(' ').substring(0, 100)}
                            {project.split('\n').slice(1).join(' ').length > 100 ? '...' : ''}
                          </p>
                        )}
                      </div>
                    ))}
                    {projects.length > 3 && (
                      <p className="text-sm text-muted-foreground">+ {projects.length - 3} more projects</p>
                    )}
                  </div>
                </div>
              )}
              
              {/* Achievements section */}
              {achievements && Array.isArray(achievements) && achievements.length > 0 && (
                <div className="profile-section">
                  <div className="flex items-center gap-2 mb-3">
                    <Award className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Achievements</h3>
                  </div>
                  <ul className="list-disc list-inside space-y-1">
                    {achievements.map((achievement, index) => (
                      <li key={index}>{achievement}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CandidateProfile; 