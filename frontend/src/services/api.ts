import { appConfig } from '../config/env';
import { ApiError } from '../types';

type TokenProvider = () => Promise<string | null>;

let tokenProvider: TokenProvider = async () => null;

/**
 * Member 2 (AWS Cognito integration):
 * Register a function returning the active Cognito ID/Access token in memory.
 */
export function registerAuthTokenProvider(provider: TokenProvider) {
  tokenProvider = provider;
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler = () => {};

/**
 * Called when a *protected* request comes back 401 (for example the ~1 hour Cognito
 * ID token has expired). AuthContext uses this to sign the user out cleanly.
 * Returns a function that removes the handler again.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = () => {};
  };
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  requiresAuth?: boolean;
  timeoutMs?: number;
}

export function normalizeHttpError(status: number, serverMessage?: string): ApiError {
  switch (status) {
    case 401:
      return new ApiError(
        serverMessage || 'Your session has expired. Please sign in again.',
        401,
        'UNAUTHORIZED',
      );
    case 403:
      return new ApiError(
        serverMessage || 'You do not have permission to perform this action.',
        403,
        'FORBIDDEN',
      );
    case 404:
      return new ApiError(
        serverMessage || 'The requested resource could not be found.',
        404,
        'NOT_FOUND',
      );
    case 409:
      return new ApiError(
        serverMessage || 'This pickup has already been claimed by another volunteer.',
        409,
        'CONFLICT',
      );
    default:
      return new ApiError(
        serverMessage || 'Something went wrong on the server. Please try again.',
        status >= 400 ? status : 500,
        status >= 500 ? 'SERVER_ERROR' : 'REQUEST_ERROR',
      );
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, requiresAuth = true, timeoutMs = 15000, headers, ...rest } = options;

  if (!navigator.onLine) {
    throw new ApiError('No internet connection detected. Check your network and retry.', 0, 'OFFLINE');
  }

  if (!appConfig.apiBaseUrl) {
    throw new ApiError(
      'API base URL is not configured. Set VITE_API_BASE_URL in your environment.',
      500,
      'CONFIG_MISSING',
    );
  }

  const requestHeaders = new Headers(headers);
  requestHeaders.set('Content-Type', 'application/json');

  if (requiresAuth) {
    const token = await tokenProvider();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${appConfig.apiBaseUrl}${endpoint}`, {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let message: string | undefined;
      try {
        const errorJson = await response.json();
        message = errorJson?.message || errorJson?.error;
      } catch {
        // Ignore non-JSON error responses
      }
      if (response.status === 401 && requiresAuth) {
        // API Gateway's own 401 body is just "Unauthorized"; show a clearer message instead.
        unauthorizedHandler();
        throw normalizeHttpError(401);
      }
      throw normalizeHttpError(response.status, message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please retry.', 408, 'TIMEOUT');
    }
    throw new ApiError(
      'Unable to reach the server. Check your connection and retry.',
      0,
      'NETWORK_ERROR',
    );
  } finally {
    clearTimeout(timeout);
  }
}
