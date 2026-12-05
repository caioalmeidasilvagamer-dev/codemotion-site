/**
 * CodeMotion Engine — 1-File Link & Checkout Configuration
 * Built by Caio Almeida (@caiodevtec)
 * Active checkout: Payhip (PayPal / Card) — switch checkoutMode to 'stripe' anytime to use /api/checkout.
 */
window.CODEMOTION_CONFIG = {
  checkoutMode: 'payhip',           // 'payhip' | 'stripe' | 'gumroad'
  payhipStudioUrl: 'https://payhip.com/b/vwtU3',
  stripeCheckoutEndpoint: '/api/checkout',
  gumroadStudioUrl: '',             // Optional fallback
  githubLiteUrl: 'https://github.com/caioalmeidasilvagamer-dev/code-motion-lite',
  githubProfileUrl: 'https://github.com/caioalmeidasilvagamer-dev',
  instagramUrl: 'https://www.instagram.com/caiodevtec/',
  instagramHandle: '@caiodevtec',
  isConfigured: true
};
