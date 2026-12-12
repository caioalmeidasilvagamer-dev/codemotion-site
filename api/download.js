import Stripe from 'stripe';
import { get, list } from '@vercel/blob';

async function resolvePrivateZipPathname() {
  const candidates = [
    process.env.ZIP_BLOB_PATHNAME,
    'releases/code-motion-full-studio-19.zip',
    'code-motion-full-studio-19.zip',
  ].filter(Boolean);

  for (const pathname of candidates) {
    try {
      const result = await get(pathname, { access: 'private' });
      if (result && result.statusCode === 200 && result.stream) {
        return result;
      }
    } catch {
      // Try next candidate pathname
    }
  }

  // Fallback: locate the first .zip inside the private Blob store
  const { blobs } = await list({ limit: 20 });
  const zipBlob = (blobs || []).find((b) => b.pathname.toLowerCase().endsWith('.zip'));
  if (!zipBlob) return null;

  const result = await get(zipBlob.pathname, { access: 'private' });
  return result && result.statusCode === 200 && result.stream ? result : null;
}

export async function GET(request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return new Response('Stripe is not configured.', { status: 503 });
  }

  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return new Response('Invalid session_id.', { status: 400 });
  }

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return new Response('Payment has not been completed for this session.', {
        status: 403,
      });
    }

    const blobResult = await resolvePrivateZipPathname();
    if (!blobResult) {
      return new Response(
        'Release ZIP not uploaded yet. Please contact @caiodevtec.hq on Instagram with your receipt.',
        { status: 404 }
      );
    }

    return new Response(blobResult.stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="code-motion-full-studio-19.zip"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('Download fulfillment failed:', err?.type || err?.message);
    return new Response('Unable to verify purchase or stream download.', {
      status: 500,
    });
  }
}
