import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  UserPlus,
  User,
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import findlyLogo from '../assets/findly-logo.svg';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { user, signUp, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }

    setSubmitting(true);
    const { data, error: signUpError } = await signUp({
      fullName: trimmedName,
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message || 'Unable to create account. Please try again.');
      return;
    }

    if (data?.session) {
      navigate('/dashboard', { replace: true });
      return;
    }

    setSuccessMessage(
      'Account created! Please check your email inbox to confirm your address before logging in.'
    );
    setFullName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <img src={findlyLogo} alt="Findly logo" className="w-12 h-12 mx-auto" />
          <h1 className="text-2xl font-bold text-[#701C35]">Create your Findly account</h1>
          <p className="text-sm text-[#75636B]">
            Sign up to track lost reports, verify item claims, and get instant AI match alerts.
          </p>
        </div>

        {!isConfigured && (
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] space-y-1">
            <p className="font-semibold text-[#701C35]">Supabase configuration required</p>
            <p>
              Add <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> to your{' '}
              <span className="font-mono">.env</span> file to enable account registration.
            </p>
          </div>
        )}

        {successMessage && (
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#701C35] shrink-0 mt-0.5" />
            <span>{successMessage}</span>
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
            <label htmlFor="signup-name" className="block text-sm font-medium text-[#2B1720] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Maya Patel"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720] placeholder:text-[#75636B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-medium text-[#2B1720] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-email"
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
            <label htmlFor="signup-password" className="block text-sm font-medium text-[#2B1720] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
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

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="block text-sm font-medium text-[#2B1720] mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720] placeholder:text-[#75636B]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#75636B] hover:text-[#701C35] cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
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
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Sign Up
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-[#75636B] pt-2 border-t border-[#E8DDE1]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#701C35] hover:text-[#501226]">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
