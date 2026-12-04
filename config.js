/**
 * CodeMotion Engine — 1-File Link & Checkout Configuration
 * Built by Caio Almeida (@caiodevtec)
 * Direct Stripe Hosted Checkout via Vercel Serverless (/api/checkout).
 */
window.CODEMOTION_CONFIG = {
  checkoutMode: 'stripe',
  stripeCheckoutEndpoint: '/api/checkout',
  gumroadStudioUrl: '',             // Optional fallback if you ever switch back to Gumroad
  githubLiteUrl: 'https://github.com/caioalmeidasilvagamer-dev/code-motion-lite',
  githubProfileUrl: 'https://github.com/caioalmeidasilvagamer-dev',
  instagramUrl: 'https://www.instagram.com/caiodevtec/',
  instagramHandle: '@caiodevtec',
  isConfigured: true
};
