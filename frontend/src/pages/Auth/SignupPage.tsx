import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { appConfig, ROLE_HOME_ROUTES } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { UserRole } from '../../types';
import { classNames } from '../../utils/format';
import { Logo } from '../../components/common/Logo';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';

const ROLE_OPTIONS: { value: UserRole; label: string; desc: string }[] = [
  {
    value: UserRole.COLLECTION_CENTRE,
    label: 'Collection Centre',
    desc: 'Log and manage clothing, bedding, food, hygiene, and custom donations.',
  },
  {
    value: UserRole.SHELTER,
    label: 'Shelter',
    desc: 'Request winter supplies and confirm deliveries.',
  },
  {
    value: UserRole.VOLUNTEER,
    label: 'Volunteer',
    desc: 'Claim pickup routes and transport donations.',
  },
];

function parseRoleParam(param: string | null): UserRole {
  if (param === UserRole.SHELTER) return UserRole.SHELTER;
  if (param === UserRole.VOLUNTEER) return UserRole.VOLUNTEER;
  return UserRole.COLLECTION_CENTRE;
}

export function SignupPage() {
  const [searchParams] = useSearchParams();
  const { signup, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>(() => parseRoleParam(searchParams.get('role')));
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [location, setLocation] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const needsOrganization =
    role === UserRole.COLLECTION_CENTRE || role === UserRole.SHELTER;

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (needsOrganization && !organizationName.trim()) {
      nextErrors.organizationName = 'Organization name is required for this role.';
    }
    if (!location.trim()) nextErrors.location = 'Enter your city or neighbourhood.';
    if (contactNumber.trim().length < 7) {
      nextErrors.contactNumber = 'Enter a valid contact number.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (
      !appConfig.isMockAuth &&
      (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password))
    ) {
      // Same rule the AWS backend enforces (Cognito pool policy), so users see the problem before submitting.
      nextErrors.password = 'Use upper case, lower case and a number.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    try {
      const user = await signup({
        fullName,
        email,
        password,
        role,
        organizationName: needsOrganization ? organizationName : undefined,
        location,
        contactNumber,
      });
      showToast(
        'Account created',
        appConfig.isMockAuth
          ? 'Demo profile active for this session.'
          : 'Welcome to Blanket Run.',
        'success',
      );
      navigate(ROLE_HOME_ROUTES[user.role], { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F2E9] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link
            to="/login"
            className="text-sm font-medium text-[#263D32] hover:underline underline-offset-4"
          >
            Sign in instead
          </Link>
        </div>

        <div className="mt-8 border border-[#E7E5DF] bg-[#FCFBF7] p-6 sm:p-10 rounded-sm">
          <h1 className="font-editorial text-3xl text-[#263D32]">Join Blanket Run</h1>
          <p className="mt-2 text-sm text-[#5F645E]">
            Select your role to set up a coordination workspace.
            {appConfig.isMockAuth && ' Registration currently runs in local demo mode.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
            {/* Role selection */}
            <fieldset>
              <legend className="mb-2.5 text-xs font-semibold text-[#292D29]">
                Choose your role
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {ROLE_OPTIONS.map((opt) => {
                  const active = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRole(opt.value)}
                      className={classNames(
                        'rounded-sm border p-3.5 text-left transition-colors cursor-pointer',
                        active
                          ? 'border-[#263D32] bg-[#F6F2E9]'
                          : 'border-[#E7E5DF] bg-[#FCFBF7] hover:border-[#718B73]',
                      )}
                      aria-pressed={active}
                    >
                      <p className="text-sm font-semibold text-[#263D32]">{opt.label}</p>
                      <p className="mt-1 text-xs leading-snug text-[#5F645E]">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
                placeholder="Your full name"
              />
              <Input
                label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                placeholder="you@example.org"
              />
            </div>

            {needsOrganization && (
              <Input
                label="Organization name"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                error={errors.organizationName}
                placeholder={
                  role === UserRole.SHELTER
                    ? 'e.g. St. Jude Night Shelter'
                    : 'e.g. Northside Community Hub'
                }
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Location"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                error={errors.location}
                placeholder="Neighbourhood, city"
              />
              <Input
                label="Contact number"
                type="tel"
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                error={errors.contactNumber}
                placeholder="+91 98000 00000"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                hint={appConfig.isMockAuth ? 'Minimum 8 characters' : 'Minimum 8 characters, with upper case, lower case and a number'}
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
              <Input
                label="Confirm password"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={errors.confirmPassword}
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs text-[#9B2C2C]">
                {formError}
              </p>
            )}

            <div className="pt-2">
              <Button type="submit" loading={isLoading} size="lg" className="w-full">
                Create account
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
