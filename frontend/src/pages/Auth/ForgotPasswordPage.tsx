import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { authService } from '../../services/authService';
import { Logo } from '../../components/common/Logo';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      setSuccessMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F2E9] px-4 py-12">
      <div className="w-full max-w-md border border-[#E7E5DF] bg-[#FCFBF7] p-8 rounded-sm">
        <Link to="/" className="inline-block">
          <Logo />
        </Link>

        <h1 className="mt-7 font-editorial text-2xl text-[#263D32]">Reset your password</h1>
        <p className="mt-2 text-sm text-[#5F645E]">
          Enter your registered email address to request a password reset link.
        </p>

        {successMessage ? (
          <div className="mt-6 border border-[#263D32]/25 bg-[#F6F2E9] p-4 rounded-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#263D32]" />
              <p className="text-xs leading-relaxed text-[#292D29]">{successMessage}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.org"
            />
            {error && (
              <p role="alert" className="text-xs text-[#9B2C2C]">
                {error}
              </p>
            )}
            <Button type="submit" loading={loading} className="w-full">
              Send reset instructions
            </Button>
          </form>
        )}

        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#263D32] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
