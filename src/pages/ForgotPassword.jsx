import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import findlyLogo from '../assets/findly-logo.svg';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const { resetPassword, updatePassword, isPasswordRecovery, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    const { error: resetError } = await resetPassword(trimmedEmail);
    setSubmitting(false);

    if (resetError) {
      setError(resetError.message || 'Unable to send reset email. Please try again.');
      return;
    }

    setSuccessMessage(
      `Password reset instructions have been sent to ${trimmedEmail}. Check your inbox and spam folder.`
    );
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error: updateError } = await updatePassword(newPassword);
    setSubmitting(false);

    if (updateError) {
      setError(updateError.message || 'Unable to update password.');
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <img src={findlyLogo} alt="Findly logo" className="w-12 h-12 mx-auto" />
          <h1 className="text-2xl font-bold text-[#701C35]">
            {isPasswordRecovery ? 'Set a New Password' : 'Reset Your Password'}
          </h1>
          <p className="text-sm text-[#75636B]">
            {isPasswordRecovery
              ? 'Enter your new password below to regain access to your Findly account.'
              : 'Enter the email address linked to your account and we will send a reset link.'}
          </p>
        </div>

        {!isConfigured && (
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] space-y-1">
            <p className="font-semibold text-[#701C35]">Supabase configuration required</p>
            <p>
              Add <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
              <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> to your{' '}
              <span className="font-mono">.env</span> file to send reset emails.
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

        {isPasswordRecovery ? (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-[#2B1720] mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#75636B] hover:text-[#701C35] cursor-pointer"
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-sm font-medium text-[#2B1720] mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="confirm-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720]"
                />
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
                  Updating Password...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  Update Password
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-[#2B1720] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-email"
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

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Reset Link...
                </>
              ) : (
                'Send Password Reset Link'
              )}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-[#E8DDE1] flex items-center justify-between text-xs">
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-semibold text-[#701C35] hover:text-[#501226]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Log In
          </Link>
          <Link to="/signup" className="font-semibold text-[#75636B] hover:text-[#701C35]">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
