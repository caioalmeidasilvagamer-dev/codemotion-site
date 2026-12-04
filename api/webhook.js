import Stripe from 'stripe';

export async function POST(request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return Response.json(
      { error: 'Webhook endpoint missing STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET.' },
      { status: 503 }
    );
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return Response.json({ error: 'Missing stripe-signature header.' }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = new Stripe(secretKey);

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err?.message);
    return Response.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object;
      console.log('ORDER_FULFILLED', {
        event_id: event.id,
        session_id: session.id,
        payment_status: session.payment_status,
        amount_total: session.amount_total,
        currency: session.currency,
      });
      break;
    }
    case 'invoice.paid': {
      const invoice = event.data.object;
      console.log('INVOICE_PAID', {
        event_id: event.id,
        invoice_id: invoice.id,
        amount_paid: invoice.amount_paid,
        currency: invoice.currency,
      });
      break;
    }
    default:
      break;
  }

  return Response.json({ received: true }, { status: 200 });
}
