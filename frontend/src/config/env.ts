export type AuthMode = 'mock' | 'cognito';
export type DataMode = 'mock' | 'api';

const rawAuthMode = (import.meta.env.VITE_AUTH_MODE || 'mock').toLowerCase();
const rawDataMode = (import.meta.env.VITE_DATA_MODE || 'mock').toLowerCase();

export const appConfig = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, ''),
  authMode: (rawAuthMode === 'cognito' ? 'cognito' : 'mock') as AuthMode,
  dataMode: (rawDataMode === 'api' ? 'api' : 'mock') as DataMode,
  cognito: {
    region: import.meta.env.VITE_COGNITO_REGION || '',
    userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || '',
    clientId: import.meta.env.VITE_COGNITO_CLIENT_ID || '',
  },
  isMockData: rawDataMode !== 'api',
  isMockAuth: rawAuthMode !== 'cognito',
};

/**
 * Human-readable problems with the current .env settings (empty when all is well).
 * The Vite dev server only reads .env.local at startup, so restart `npm run dev` after editing it.
 */
export const configWarnings: string[] = [];
if (appConfig.dataMode === 'api' && !appConfig.apiBaseUrl) {
  configWarnings.push('VITE_DATA_MODE is "api" but VITE_API_BASE_URL is empty.');
}
if (appConfig.dataMode === 'api' && appConfig.authMode !== 'cognito') {
  configWarnings.push(
    'VITE_DATA_MODE="api" needs VITE_AUTH_MODE="cognito": the API rejects requests that carry no sign-in token.',
  );
}
if (appConfig.authMode === 'cognito' && appConfig.dataMode !== 'api') {
  configWarnings.push(
    'VITE_AUTH_MODE="cognito" needs VITE_DATA_MODE="api": real accounts must not be mixed with local demo data.',
  );
}
if (configWarnings.length > 0 && typeof console !== 'undefined') {
  console.warn('[Blanket Run] Configuration problem(s):\n- ' + configWarnings.join('\n- '));
}

export const ROLE_LABELS: Record<string, string> = {
  collection_centre: 'Collection Centre',
  shelter: 'Shelter',
  volunteer: 'Volunteer',
};

export const ROLE_HOME_ROUTES: Record<string, string> = {
  collection_centre: '/centre',
  shelter: '/shelter',
  volunteer: '/volunteer',
};
