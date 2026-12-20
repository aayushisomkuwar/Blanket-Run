import React, { useState } from 'react';
import { authService } from '../../services/authService';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { appConfig, ROLE_HOME_ROUTES, ROLE_LABELS } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_USERS } from '../../mock/users';
import { UserRole } from '../../types';
import { Logo } from '../../components/common/Logo';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SafeImage } from '../../components/common/SafeImage';
import { EDITORIAL_IMAGES } from '../../constants/images';

export function LoginPage() {
  const { login, loginWithDemoRole, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() => authService.consumeSessionNotice() ?? '');

  const navigateAfterAuth = (role: UserRole) => {
    const target = fromPath && fromPath.startsWith(ROLE_HOME_ROUTES[role]) ? fromPath : ROLE_HOME_ROUTES[role];
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    try {
      const user = await login({ email, password });
      showToast('Welcome back', `Signed in as ${user.fullName}`, 'success');
      navigateAfterAuth(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setError('');
    try {
      const user = await loginWithDemoRole(role);
      showToast('Demo session started', `Viewing ${ROLE_LABELS[role]} workspace`, 'info');
      navigateAfterAuth(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open demo account.');
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F6F2E9] lg:grid-cols-12">
      {/* Left editorial photo panel */}
      <div className="relative hidden overflow-hidden bg-[#263D32] lg:col-span-5 lg:block">
        <SafeImage
          src={EDITORIAL_IMAGES.missionBundles}
          alt="Folded woollen blankets tied with cotton twine"
          fallbackTitle="Blanket Run"
          className="h-full w-full object-cover opacity-80"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#192820]/90 via-[#192820]/40 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-10 text-[#FCFBF7]">
          <p className="text-xs font-medium text-[#D99A61]">Blanket Run</p>
          <p className="mt-2 font-editorial text-2xl leading-snug">
            Every donation deserves a destination.
          </p>
          <p className="mt-3 text-sm text-[#FCFBF7]/80">
            Coordinating collection centres, community shelters, and volunteers across
            one reliable winter supply chain.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="inline-block">
            <Logo />
          </Link>

          <h1 className="mt-8 font-editorial text-3xl text-[#263D32]">Sign in to your workspace</h1>
          <p className="mt-2 text-sm text-[#5F645E]">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-medium text-[#263D32] underline underline-offset-4">
              Create an account
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.org"
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="p-1 text-[#5F645E] hover:text-[#292D29]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#263D32] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {error && (
              <p role="alert" className="border border-[#9B2C2C]/30 bg-[#FCFBF7] px-3 py-2 text-xs text-[#9B2C2C] rounded-sm">
                {error}
              </p>
            )}

            <Button type="submit" loading={isLoading} className="w-full" size="lg">
              Sign in
            </Button>
          </form>

          {/* Clearly labelled development demo accounts (mock mode only) */}
          {appConfig.isMockAuth && (
            <div className="mt-8 border-t border-[#D5D2C9] pt-6">
              <p className="text-xs font-semibold text-[#292D29]">
                Demo mode accounts (frontend preview only)
              </p>
              <p className="mt-1 text-xs text-[#5F645E]">
                Choose a role below to explore the workspace. Production authentication
                connects to Amazon Cognito via <span className="font-mono">authService.ts</span>.
              </p>
              <div className="mt-4 space-y-2">
                {([UserRole.COLLECTION_CENTRE, UserRole.SHELTER, UserRole.VOLUNTEER] as UserRole[]).map(
                  (role) => {
                    const demo = DEMO_USERS[role];
                    return (
                      <button
                        key={role}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleDemoLogin(role)}
                        className="flex w-full items-center justify-between border border-[#E7E5DF] bg-[#FCFBF7] px-4 py-3 text-left rounded-sm transition-colors hover:border-[#263D32] disabled:opacity-60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#263D32]">{ROLE_LABELS[role]}</p>
                          <p className="truncate font-mono text-[11px] text-[#5F645E]">
                            {demo.email}
                          </p>
                        </div>
                        <span className="ml-3 shrink-0 text-xs font-medium text-[#263D32]">
                          Enter →
                        </span>
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
