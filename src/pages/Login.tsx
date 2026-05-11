import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import gsap from 'gsap';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const logoRef = useRef(null);

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Modern entrance animation
  useEffect(() => {
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 40, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'power3.out' }
    );
    gsap.fromTo(
      logoRef.current,
      { opacity: 0, y: -20 },
      { opacity: 1, y: 0, duration: 1, delay: 0.2, ease: 'power3.out' }
    );
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: 'Error',
        description: 'Please enter both email and password.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await login({ email, password });
      toast({
        title: 'Success',
        description: 'You have been logged in successfully.',
      });
      navigate('/');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-200 to-cyan-100">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0">
        {/* Decorative blurred balls */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-80 h-80 bg-blue-300 opacity-30 blur-3xl rounded-full" />
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-cyan-300 opacity-20 blur-2xl rounded-full" />
      </div>
      <div ref={cardRef} className="relative z-10 w-full max-w-md mx-auto">
        <Card className="glass shadow-2xl border border-blue-200/60 backdrop-blur-lg bg-white/70 rounded-3xl">
          <CardContent className="py-10 px-8">
            <div className="flex flex-col items-center mb-8">
              <div ref={logoRef} className="flex items-center gap-2 mb-2 select-none">
                <span className="text-3xl font-extrabold bg-gradient-to-r from-blue-600 via-purple-500 to-cyan-400 bg-clip-text text-transparent tracking-tight drop-shadow-lg">EnhanceAI</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-blue-800 mb-1">Welcome Back</h1>
              <p className="text-blue-500 font-medium">Sign in to access your resume dashboard</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-blue-700 text-sm font-semibold">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-blue-50 border-blue-200 text-blue-900 placeholder:text-blue-300 focus:border-blue-400 focus:ring-blue-200/40 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-blue-700 text-sm font-semibold">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-blue-50 border-blue-200 text-blue-900 placeholder:text-blue-300 focus:border-blue-400 focus:ring-blue-200/40 rounded-xl"
                />
              </div>
              <Button
                type="submit"
                className="w-full py-3 mt-2 text-lg font-bold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-lg shadow-blue-400/20 transition-all duration-200 transform hover:scale-105 focus:scale-100 focus:outline-none focus:ring-2 focus:ring-blue-300"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
              <div className="flex items-center my-4">
                <div className="flex-grow h-px bg-blue-200" />
                <span className="mx-3 text-blue-300 text-xs font-semibold">or</span>
                <div className="flex-grow h-px bg-blue-200" />
              </div>
              <div className="text-center">
                <p className="text-blue-500 text-sm">
                  Don't have an account?{' '}
                  <Link
                    to="/signup"
                    className="text-blue-700 hover:text-cyan-600 font-bold transition-colors duration-200"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-blue-100 py-4 bg-transparent rounded-b-3xl">
            <Link
              to="/"
              className="text-blue-400 hover:text-blue-700 text-sm transition-colors duration-200 flex items-center gap-1"
            >
              <span>←</span> Back to Home
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
} 