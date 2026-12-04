import Stripe from 'stripe';

function getOrigin(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  if (host) return `${proto}://${host}`;
  return process.env.SITE_URL || 'https://codemotion-site-indol.vercel.app';
}

function buildInlineLineItems(origin) {
  return [
    {
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: 1900,
        product_data: {
          name: 'CodeMotion Engine — Full Studio (All 4 Engines)',
          description:
            'All 4 local code-rendered 3D & motion video studios + Commercial Sales Reel presets + Full Commercial License (Early-Bird Launch Price).',
          images: [`${origin}/assets/og-cover.jpg`],
        },
      },
    },
  ];
}

async function createCheckoutSession(request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return Response.json(
      { error: 'Stripe checkout is not configured yet (missing STRIPE_SECRET_KEY).' },
      { status: 503 }
    );
  }

  const stripe = new Stripe(secretKey);
  const origin = getOrigin(request);
  const priceId = process.env.STRIPE_PRICE_ID;

  const baseParams = {
    mode: 'payment',
    ui_mode: 'hosted',
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    customer_creation: 'always',
    invoice_creation: { enabled: true },
    metadata: {
      sku: 'codemotion-full-studio-19',
      product: 'CodeMotion Engine Full Studio',
    },
    success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/#pricing`,
  };

  try {
    const lineItems = priceId
      ? [{ price: priceId, quantity: 1 }]
      : buildInlineLineItems(origin);
    return await stripe.checkout.sessions.create({
      ...baseParams,
      line_items: lineItems,
    });
  } catch (err) {
    // If STRIPE_PRICE_ID belongs to another mode (e.g. test price ID after switching to live key),
    // seamlessly fall back to inline $19 USD price_data so checkout never breaks.
    if (priceId && (err?.code === 'resource_missing' || err?.statusCode === 404)) {
      return await stripe.checkout.sessions.create({
        ...baseParams,
        line_items: buildInlineLineItems(origin),
      });
    }
    throw err;
  }
}

export async function POST(request) {
  try {
    const result = await createCheckoutSession(request);
    if (result instanceof Response) return result;
    return Response.json({ id: result.id, url: result.url }, { status: 200 });
  } catch (err) {
    console.error('Checkout creation failed:', {
      type: err?.type,
      code: err?.code,
      param: err?.param,
      message: err?.message,
    });
    return Response.json(
      { error: 'Unable to start checkout session. Please try again.' },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const result = await createCheckoutSession(request);
    if (result instanceof Response) return result;
    return Response.redirect(result.url, 303);
  } catch (err) {
    console.error('Checkout redirect failed:', err?.type || err?.message);
    return new Response('Unable to start checkout session.', { status: 500 });
  }
}
