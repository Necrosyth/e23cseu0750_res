import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { Button } from './button';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Settings, Trash2 } from 'lucide-react';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'HR Screening', to: '/analyze' },
  { label: 'Resume Score', to: '/resume-score' },
  { label: 'Job Listings', to: '/job-listings' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Docs', to: '/docs' },
];

export default function Navbar() {
  const navRef = useRef(null);
  const navigate = useNavigate();
  const { isAuthenticated, user, logout, isLoading } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);

  useEffect(() => {
    gsap.fromTo(
      navRef.current,
      { y: -60, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: 'power3.out' }
    );
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      // Optionally handle error
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem('gemini_api_key');
    setApiKeySaved(!!saved);
  }, []);

  const handleSaveApiKey = () => {
    if (!apiKeyInput.trim()) return;
    sessionStorage.setItem('gemini_api_key', apiKeyInput.trim());
    setApiKeyInput('');
    setApiKeySaved(true);
    setSettingsOpen(false);
  };

  const handleClearApiKey = () => {
    sessionStorage.removeItem('gemini_api_key');
    setApiKeySaved(false);
    setApiKeyInput('');
  };

  const handleClearAllData = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.reload();
  };

  return (
    <nav
      ref={navRef}
      className="sticky top-0 z-50 w-full bg-gradient-to-r from-blue-100/80 via-blue-50/90 to-cyan-100/80 shadow-lg backdrop-blur-md border-b border-blue-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer select-none" onClick={() => navigate('/')}> 
          <span className="text-2xl font-extrabold bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-400 bg-clip-text text-transparent tracking-tight">EnhanceAI</span>
        </div>
        {/* Nav Links */}
        <div className="hidden md:flex gap-6 items-center">
          {navLinks.map(link => (
            <Link
              key={link.label}
              to={link.to}
              className="text-base font-medium text-blue-900 hover:text-blue-600 transition-colors duration-200 px-2 py-1 rounded-lg hover:bg-blue-100"
            >
              {link.label}
            </Link>
          ))}
        </div>
        {/* Actions */}
        <div className="flex gap-2 items-center">
          <Button
            variant="outline"
            className="!border-blue-200 !text-blue-700 hover:!bg-blue-50 hover:!text-blue-900 transition-colors duration-200"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button
            variant="outline"
            className="!border-red-200 !text-red-700 hover:!bg-red-50 hover:!text-red-900 transition-colors duration-200"
            onClick={handleClearAllData}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear Data
          </Button>
          {isAuthenticated ? (
            <>
              <span className="text-blue-700 font-semibold px-4 py-2 rounded-lg bg-blue-100/70">Signed in{user?.email ? `: ${user.email}` : ''}</span>
              <Button
                variant="outline"
                className="!border-blue-200 !text-blue-700 hover:!bg-blue-50 hover:!text-blue-900 transition-colors duration-200 [box-shadow:3px_3px_rgb(59_130_246)] hover:translate-x-[2px] hover:translate-y-[2px] hover:[box-shadow:0px_0px_rgb(59_130_246)] !bg-transparent"
                onClick={handleLogout}
                disabled={isLoading}
              >
                {isLoading ? 'Logging out...' : 'Logout'}
              </Button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-md border border-blue-200 bg-transparent px-6 font-medium text-blue-700 transition-all duration-100 [box-shadow:3px_3px_rgb(59_130_246)] hover:translate-x-[2px] hover:translate-y-[2px] hover:[box-shadow:0px_0px_rgb(59_130_246)] hover:bg-blue-50"
              >
                Sign in
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-md border border-blue-200 bg-transparent px-6 font-medium text-blue-700 transition-all duration-100 [box-shadow:3px_3px_rgb(59_130_246)] hover:translate-x-[2px] hover:translate-y-[2px] hover:[box-shadow:0px_0px_rgb(59_130_246)] hover:bg-blue-50"
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </div>
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gemini API Settings</DialogTitle>
            <DialogDescription>
              Your API key is stored only in this browser session and sent only to Google&apos;s Gemini API.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="password"
              placeholder={apiKeySaved ? '•••••••• (key saved in session)' : 'Paste Gemini API key'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <div className="flex gap-2">
              <Button onClick={handleSaveApiKey} disabled={!apiKeyInput.trim()}>
                Save Key
              </Button>
              <Button variant="outline" onClick={handleClearApiKey}>
                Clear Key
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  );
}
