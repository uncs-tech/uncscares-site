import { Configuration, LogLevel } from '@azure/msal-browser';

// WHY: Same Azure AD tenant and app registration as all UNCS internal apps.
// Single sign-on means employees authenticate once across UNCS properties.
const TENANT_ID = 'cfadb2fa-016e-4c99-ae8e-79e1cf2bec10';
const CLIENT_ID = '994c3c06-a58b-4100-a2bb-b536c777862b';

export const msalConfig: Configuration = {
  auth: {
    clientId: CLIENT_ID,
    authority: `https://login.microsoftonline.com/${TENANT_ID}`,
    // WHY: Must point to a path served by Next.js (not nginx static HTML).
    // The root "/" is static HTML with no MSAL JS to handle the callback.
    // /reports/* and /admin/* routes are proxied to Next.js via nginx ^~ rules.
    // Use the current page path so auth redirects back to where the user started.
    redirectUri: typeof window !== 'undefined'
      ? window.location.origin + window.location.pathname
      : '',
  },
  cache: {
    cacheLocation: 'sessionStorage',
  },
  system: {
    loggerOptions: {
      logLevel: LogLevel.Warning,
      loggerCallback: (level, message) => {
        if (level === LogLevel.Error) console.error('[MSAL]', message);
      },
    },
  },
};

// WHY: openid + profile are default scopes that don't require consent.
// No additional scopes needed — we only use the ID token for authentication.
export const loginRequest = {
  scopes: [],
};
