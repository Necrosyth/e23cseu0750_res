import { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ResumeViewPage from "./pages/ResumeViewPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import History from "./pages/History";
import gsap from "gsap";
import Navbar from './components/ui/Navbar';
import Landing from './pages/Landing';
import ResumeAnalyzer from "./pages/ResumeAnalyzer";
import Pricing from "./pages/Pricing";
import ResumeScore from "./pages/ResumeScore";
import JobListings from "./pages/JobListings";
import Footer from './components/ui/Footer';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import Docs from './pages/Docs';

const queryClient = new QueryClient();

// Page transition component
const PageTransitions = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();

  useEffect(() => {
    // Animation for page transitions
    gsap.to(document.body, {
      opacity: 1,
      duration: 0.5,
      ease: "power2.out",
      clearProps: "all"
    });

    // On location change, fade out and in
    gsap.fromTo(
      "main",
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    );
  }, [location]);

  return <>{children}</>;
};

const App = () => (
  <AppShell />
);

const AppShell = () => {
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('privacy_notice_ack') === 'true';
  });

  const acknowledgePrivacy = () => {
    window.localStorage.setItem('privacy_notice_ack', 'true');
    setPrivacyAccepted(true);
  };

  return (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="min-h-screen bg-[#FDFEFE] flex flex-col justify-between">
            {!privacyAccepted && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-900 flex items-center justify-between gap-3">
                <span>
                  Resume data is sent to Google Gemini API for processing. Do not upload data of candidates who have not consented to AI processing.
                </span>
                <Button variant="outline" className="h-8" onClick={acknowledgePrivacy}>Acknowledge</Button>
              </div>
            )}
            <Navbar />
            <div className="flex-1">
              <Routes>
                <Route
                  path="/"
                  element={
                    <PageTransitions>
                      <main><Landing /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/login"
                  element={
                    <PageTransitions>
                      <main><Login /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/signup"
                  element={
                    <PageTransitions>
                      <main><Signup /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <PageTransitions>
                      <main><History /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/resume/:id"
                  element={
                    <PageTransitions>
                      <main><ResumeViewPage /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/analyze"
                  element={
                    <PageTransitions>
                      <main><Index /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/resume-score"
                  element={
                    <PageTransitions>
                      <main><ResumeScore /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/job-listings"
                  element={
                    <PageTransitions>
                      <main><JobListings /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/pricing"
                  element={
                    <PageTransitions>
                      <main><Pricing /></main>
                    </PageTransitions>
                  }
                />
                <Route
                  path="/docs"
                  element={
                    <PageTransitions>
                      <main><Docs /></main>
                    </PageTransitions>
                  }
                />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route
                  path="*"
                  element={
                    <PageTransitions>
                      <main><NotFound /></main>
                    </PageTransitions>
                  }
                />
              </Routes>
            </div>
            <Footer />
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);
};

export default App;
