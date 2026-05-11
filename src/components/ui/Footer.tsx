import { Facebook, Linkedin, X } from 'lucide-react';
import { Button } from './button';

const footerLinks = [
  {
    heading: 'RESUME',
    links: [
      { label: 'Resume Builder', href: '#' },
      { label: 'Resume Templates', href: '#' },
      { label: 'Resume Checker', href: '#' },
      { label: 'Resume Examples', href: '#' },
      { label: 'Best Resume Format', href: '#' },
      { label: 'How to Write a Resume', href: '#' },
      { label: 'Resume Help', href: '#' },
    ],
  },
  {
    heading: 'CV',
    links: [
      { label: 'CV Builder', href: '#' },
      { label: 'CV Templates', href: '#' },
      { label: 'CV Examples', href: '#' },
      { label: 'CV Format', href: '#' },
      { label: 'How to Write a CV', href: '#' },
      { label: 'CV Help', href: '#' },
    ],
  },
  {
    heading: 'COVER LETTER',
    links: [
      { label: 'Cover Letter Builder', href: '#' },
      { label: 'Cover Letter Templates', href: '#' },
      { label: 'Cover Letter Examples', href: '#' },
      { label: 'Cover Letter Format', href: '#' },
      { label: 'How to Write a Cover Letter', href: '#' },
      { label: 'Cover Letter Help', href: '#' },
    ],
  },
  {
    heading: 'SUPPORT',
    links: [
      { label: 'About', href: '#' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Contact', href: '#' },
      { label: 'Editorial Guidelines', href: '#' },
      { label: 'Media Mentions', href: '#' },
      { label: 'Accessibility', href: '#' },
      { label: 'Affiliates', href: '#' },
      { label: 'Privacy Policy', href: '#' },
      { label: 'Terms of service', href: '#' },
      { label: 'Cookies & Tracking Policy', href: '#' },
      { label: 'Do Not Sell or Share My Personal Information', href: '#' },
    ],
  },
];

const regions = [
  'English (IN)', 'English (UK)', 'English (US)', 'Deutsch', 'Español',
  'Français (Canada)', 'Français (France)', 'Italiano', 'Polski', 'Português (Brasil)'
];

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-blue-900 via-blue-950 to-cyan-950 text-blue-100 pt-8 pb-0 mt-16">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-12 pb-10 border-b border-blue-800">
          {/* Brand/About */}
          <div className="md:w-1/4 flex flex-col items-center md:items-start text-center md:text-left">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl font-extrabold bg-gradient-to-r from-blue-400 via-blue-200 to-cyan-400 bg-clip-text text-transparent tracking-tight">EnhanceAI</span>
              <span className="w-3 h-3 bg-cyan-400 rounded-full"></span>
            </div>
            <p className="text-sm text-blue-200 mb-4 max-w-xs">
              EnhanceAI is a career site fueled by the best career experts and a community of job seekers. We share knowledge, tips, and tools to help everyone find their dream job.
            </p>
            <Button className="bg-yellow-400 text-blue-900 font-semibold px-6 py-2 rounded-full shadow hover:bg-yellow-300 transition mb-4">Create My Resume</Button>
            <div className="flex gap-4 mb-4">
              <a href="#" aria-label="X"><X className="w-5 h-5 hover:text-yellow-400 transition" /></a>
              <a href="#" aria-label="Facebook"><Facebook className="w-5 h-5 hover:text-yellow-400 transition" /></a>
              <a href="#" aria-label="LinkedIn"><Linkedin className="w-5 h-5 hover:text-yellow-400 transition" /></a>
            </div>
            <div className="text-xs text-blue-300 mb-1">Call us: <span className="text-blue-100 font-medium ml-1">800-985-7561</span></div>
            <div className="text-xs text-blue-300">Email: <span className="text-blue-100 font-medium ml-1">support@enhanceai.com</span></div>
          </div>
          {/* Link Columns */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-8">
            {footerLinks.map(col => (
              <div key={col.heading}>
                <div className="font-bold text-blue-100 mb-3 text-sm tracking-wide">{col.heading}</div>
                <ul className="space-y-2">
                  {col.links.map(link => (
                    <li key={link.label}>
                      <a href={link.href} className="text-blue-200 hover:text-yellow-400 text-sm transition-colors duration-200">{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        {/* Region Selector */}
        <div className="py-4 flex flex-col items-center justify-center text-xs text-blue-300">
          <span className="mb-2">CHOOSE YOUR REGION</span>
          <div className="flex flex-wrap gap-3 justify-center">
            {regions.map(region => (
              <span key={region} className="hover:text-yellow-400 cursor-pointer transition-colors duration-200">{region}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
} 