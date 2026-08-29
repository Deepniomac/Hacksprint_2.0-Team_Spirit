# Authentication implementation

SwasthyaSetu AI uses JWT access and refresh tokens. The access token is held only in React memory; the refresh token is persisted in `localStorage` so a user remains signed in after a page refresh.

This is a deliberate hackathon-scope limitation: `localStorage` is readable by JavaScript and therefore is not equivalent to an httpOnly, secure cookie. A production deployment should issue the refresh token in a `Secure`, `HttpOnly`, `SameSite` cookie and enable a restrictive CORS/CSRF configuration.
