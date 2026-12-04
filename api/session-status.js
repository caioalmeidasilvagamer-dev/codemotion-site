import Stripe from 'stripe';

export async function GET(request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return Response.json({ error: 'Stripe not configured.' }, { status: 503 });
  }

  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return Response.json({ error: 'Invalid session_id.' }, { status: 400 });
  }

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['invoice'],
    });

    const paid = session.payment_status === 'paid';
    const invoice =
      session.invoice && typeof session.invoice === 'object' ? session.invoice : null;

    return Response.json(
      {
        paid,
        status: session.status,
        payment_status: session.payment_status,
        amount_total: session.amount_total,
        currency: session.currency,
        customer_email: session.customer_details?.email || null,
        invoice_pdf: paid ? invoice?.invoice_pdf || null : null,
        hosted_invoice_url: paid ? invoice?.hosted_invoice_url || null : null,
        download_url: paid
          ? `/api/download?session_id=${encodeURIComponent(sessionId)}`
          : null,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'private, no-store' },
      }
    );
  } catch (err) {
    const status = err?.statusCode === 404 ? 404 : 500;
    return Response.json({ error: 'Order session not found.' }, { status });
  }
}
