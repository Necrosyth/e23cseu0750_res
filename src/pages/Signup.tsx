import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import gsap from 'gsap';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { signup, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const tl = gsap.timeline({
      onComplete: () => {
        document.querySelectorAll('.signup-form-item').forEach(el => {
          el.style.opacity = '';
          el.style.transform = '';
        });
      }
    });
    tl.from('.signup-split', { opacity: 0, y: 30, duration: 0.6, ease: 'power2.out' });
    tl.from('.signup-form-item', { opacity: 0, y: 10, stagger: 0.1, duration: 0.4, ease: 'power2.out' }, '-=0.2');
    return () => { tl.kill(); };
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) {
      toast({ title: 'Error', description: 'Please fill in all fields.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match.', variant: 'destructive' });
      return;
    }
    try {
      await signup({ email, password, confirmPassword });
      toast({ title: 'Success', description: 'Your account has been created successfully.' });
      navigate('/');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Signup failed';
      toast({ title: 'Signup Failed', description: errorMessage, variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="w-full max-w-4xl mx-auto rounded-3xl shadow-2xl bg-white flex overflow-hidden" style={{ minHeight: '600px' }}>
        {/* Left Panel */}
        <div className="hidden md:flex w-1/2 flex-col justify-center items-center px-10 bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 text-white relative rounded-l-3xl">
          <div className="absolute top-6 left-8 flex items-center gap-2">
            {/* Placeholder for logo */}
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center font-bold text-lg">E</div>
            <span className="font-semibold text-xl tracking-tight">EnhanceAI</span>
          </div>
          <div className="max-w-xs text-center">
            <h2 className="text-2xl font-bold mb-2">Welcome Back!</h2>
            <p className="mb-6 text-blue-100">To keep connected with us please login with your personal info</p>
            <Button
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10 hover:text-white w-full font-semibold"
              onClick={() => navigate('/login')}
            >
              SIGN IN
            </Button>
          </div>
          <div className="absolute bottom-6 left-8 text-xs text-blue-100/60">© {new Date().getFullYear()} EnhanceAI</div>
        </div>

        {/* Right Panel (Signup Form) */}
        <div className="signup-split flex-1 flex flex-col justify-center items-center bg-white px-4 py-12 rounded-r-3xl">
          <Card className="w-full max-w-md shadow-none border-0 bg-transparent">
            <CardContent className="py-8 px-6">
              <h2 className="text-2xl font-bold text-center text-blue-700 mb-2">Create Account</h2>
              {/* Social icons row */}
              <div className="flex justify-center gap-4 mb-4">
                <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 text-slate-400 border border-slate-200"><i className="fas fa-user" /></span>
                <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 text-slate-400 border border-slate-200"><i className="fas fa-envelope" /></span>
                <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 text-slate-400 border border-slate-200"><i className="fas fa-lock" /></span>
              </div>
              <div className="text-center text-xs text-slate-400 mb-4">or use your email for registration:</div>
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="signup-form-item">
                  <Label htmlFor="email" className="text-slate-500 text-sm font-medium">Email</Label>
                  <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="bg-slate-100 border-slate-200 text-slate-700" />
                </div>
                <div className="signup-form-item">
                  <Label htmlFor="password" className="text-slate-500 text-sm font-medium">Password</Label>
                  <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="bg-slate-100 border-slate-200 text-slate-700" />
                </div>
                <div className="signup-form-item">
                  <Label htmlFor="confirm-password" className="text-slate-500 text-sm font-medium">Confirm Password</Label>
                  <Input id="confirm-password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="bg-slate-100 border-slate-200 text-slate-700" />
                </div>
                <Button type="submit" className="w-full signup-form-item bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-semibold shadow-md transition-all duration-200 rounded-full py-3 text-base mt-4 mb-2" disabled={isLoading}>
                  {isLoading ? 'Creating account...' : 'SIGN UP'}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="flex justify-center py-4">
              <span className="text-slate-400 text-sm">Already have an account?{' '}
                <Link to="/login" className="text-blue-700 hover:text-blue-900 font-bold transition-colors duration-200">Sign in</Link>
              </span>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Add this to your global CSS file
const styles = `
@keyframes float {
  0% {
    transform: translate(0, 0) rotate(0deg);
    opacity: 0.1;
  }
  50% {
    transform: translate(100px, 100px) rotate(180deg);
    opacity: 0.2;
  }
  100% {
    transform: translate(0, 0) rotate(360deg);
    opacity: 0.1;
  }
}
`; 