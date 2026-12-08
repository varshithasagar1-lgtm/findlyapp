import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Mail, Lock, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import findlyLogo from '../assets/findly-logo.svg';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, signIn, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/dashboard';
  const bannerMessage = location.state?.message || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn({
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);

    if (signInError) {
      setError(signInError.message || 'Unable to log in. Please check your credentials.');
      return;
    }

    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <img src={findlyLogo} alt="Findly logo" className="w-12 h-12 mx-auto" />
          <h1 className="text-2xl font-bold text-[#701C35]">Welcome back to Findly</h1>
          <p className="text-sm text-[#75636B]">
            Log in with your campus account to manage reports, claims, and AI matches.
          </p>
        </div>

        {!isConfigured && (
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] space-y-1">
            <p className="font-semibold text-[#701C35]">Supabase configuration required</p>
            <p>
              Add <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> to your{' '}
              <span className="font-mono">.env</span> file to enable live sign-in.
            </p>
          </div>
        )}

        {bannerMessage && !error && (
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#701C35] shrink-0" />
            <span>{bannerMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3.5 text-xs font-medium text-[#701C35] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#2B1720] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720] placeholder:text-[#75636B]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-[#2B1720]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#701C35] hover:text-[#501226]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720] placeholder:text-[#75636B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#75636B] hover:text-[#701C35] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Logging In...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Log In
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-[#75636B] pt-2 border-t border-[#E8DDE1]">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-[#701C35] hover:text-[#501226]">
            Create a Findly account
          </Link>
        </p>
      </div>
    </div>
  );
}
