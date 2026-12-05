const ALLOWED_EVENTS = new Set([
  'pageview',
  'click_studio',
  'click_lite',
  'click_pricing',
  'play_channel',
  'copy_prompt',
  'checkout_error',
]);

function clean(val, max = 80) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

export async function POST(request) {
  try {
    const raw = await request.text();
    if (!raw || raw.length > 2048) {
      return new Response(null, { status: 204 });
    }
    const body = JSON.parse(raw);
    const event = clean(body?.event, 32);
    if (!ALLOWED_EVENTS.has(event)) {
      return new Response(null, { status: 204 });
    }

    const ua = request.headers.get('user-agent') || '';
    const isMobile = /Mobile|Android|iPhone|iPad|Instagram|TikTok/i.test(ua);
    const inApp = /Instagram/i.test(ua)
      ? 'instagram'
      : /TikTok|musical_ly/i.test(ua)
        ? 'tiktok'
        : /FBAN|FBAV/i.test(ua)
          ? 'facebook'
          : 'browser';

    const metric = {
      ts: new Date().toISOString(),
      event,
      label: clean(body?.label, 64),
      utm_source: clean(body?.utm_source, 48),
      utm_medium: clean(body?.utm_medium, 48),
      utm_campaign: clean(body?.utm_campaign, 64),
      ref: clean(body?.ref, 120),
      country: clean(request.headers.get('x-vercel-ip-country') || '', 8),
      device: isMobile ? 'mobile' : 'desktop',
      client: inApp,
    };

    console.log(`[CODEMOTION_METRIC] ${JSON.stringify(metric)}`);
  } catch {
    // Ignore malformed telemetry payloads silently
  }
  return new Response(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' },
  });
}
