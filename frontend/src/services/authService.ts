import { appConfig } from '../config/env';
import { DEMO_USERS } from '../mock/users';
import { simulateLatency } from '../mock/store';
import { ApiError, UserProfile, UserRole } from '../types';
import { apiRequest, registerAuthTokenProvider } from './api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  organizationName?: string;
  location: string;
  contactNumber: string;
}

/**
 * In-memory auth session state.
 * Intentionally avoids storing sensitive authentication tokens in localStorage.
 */
let activeSessionUser: UserProfile | null = null;
let activeIdToken: string | null = null;

registerAuthTokenProvider(async () => activeIdToken);

/** One-time message shown on the login page after a session was ended automatically. */
let pendingSessionNotice: string | null = null;

/**
 * Centralized auth adapter ready for Amazon Cognito (Member 2).
 * Provisional backend contract:
 * - POST /auth/signup
 * - POST /auth/login
 * - POST /auth/forgot-password
 */
export const authService = {
  getCurrentUser(): UserProfile | null {
    return activeSessionUser;
  },

  async login(payload: LoginPayload): Promise<UserProfile> {
    if (appConfig.isMockAuth) {
      await simulateLatency(350);
      const email = payload.email.trim().toLowerCase();
      if (!email || !payload.password) {
        throw new ApiError('Please enter both your email and password.', 400, 'VALIDATION_ERROR');
      }

      const matchedDemo = Object.values(DEMO_USERS).find(
        (u) => u.email.toLowerCase() === email,
      );

      if (matchedDemo) {
        activeSessionUser = matchedDemo;
        activeIdToken = null;
        return matchedDemo;
      }

      throw new ApiError(
        'In demo mode, please use one of the clearly labelled demo accounts below or register a new profile.',
        401,
        'DEMO_ACCOUNT_REQUIRED',
      );
    }

    const result = await apiRequest<{ user: UserProfile; idToken?: string }>('/auth/login', {
      method: 'POST',
      requiresAuth: false,
      body: payload,
    });
    activeSessionUser = result.user;
    activeIdToken = result.idToken ?? null;
    return result.user;
  },

  async loginWithDemoRole(role: UserRole): Promise<UserProfile> {
    if (!appConfig.isMockAuth) {
      throw new ApiError('Demo login is disabled outside mock mode.', 403, 'DEMO_DISABLED');
    }
    await simulateLatency(220);
    const demoUser = DEMO_USERS[role];
    activeSessionUser = demoUser;
    activeIdToken = null;
    return demoUser;
  },

  async signup(payload: SignupPayload): Promise<UserProfile> {
    if (appConfig.isMockAuth) {
      await simulateLatency(400);
      const newUser: UserProfile = {
        id: `usr-${payload.role.slice(0, 2)}-${Math.floor(100 + Math.random() * 900)}`,
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        role: payload.role,
        organizationName: payload.organizationName?.trim() || undefined,
        location: payload.location.trim(),
        contactNumber: payload.contactNumber.trim(),
        joinedDate: new Date().toISOString().slice(0, 10),
        isDemoAccount: true,
      };
      activeSessionUser = newUser;
      activeIdToken = null;
      return newUser;
    }

    const result = await apiRequest<{ user: UserProfile; idToken?: string }>('/auth/signup', {
      method: 'POST',
      requiresAuth: false,
      body: payload,
    });
    activeSessionUser = result.user;
    activeIdToken = result.idToken ?? null;
    return result.user;
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    if (appConfig.isMockAuth) {
      await simulateLatency(300);
      if (!email.includes('@')) {
        throw new ApiError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
      }
      return {
        message:
          'If an account matches this email, a verification link has been queued. (Demo mode — no email sent.)',
      };
    }

    return apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      requiresAuth: false,
      body: { email },
    });
  },

  /** Ends the session immediately (no network). Used when the API says the token is no longer valid. */
  expireSession(): void {
    activeSessionUser = null;
    activeIdToken = null;
    pendingSessionNotice = 'Your session has expired. Please sign in again.';
  },

  /** Returns the pending notice once, then clears it. */
  consumeSessionNotice(): string | null {
    const notice = pendingSessionNotice;
    pendingSessionNotice = null;
    return notice;
  },

  async logout(): Promise<void> {
    await simulateLatency(120);
    activeSessionUser = null;
    activeIdToken = null;
  },
};
