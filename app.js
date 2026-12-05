(() => {
  'use strict';

  // 0. Lightweight Privacy-Friendly Funnel Telemetry (UTM + clicks -> Vercel Runtime Logs)
  const utm = (() => {
    const q = new URLSearchParams(window.location.search);
    const keys = ['utm_source', 'utm_medium', 'utm_campaign'];
    const data = {};
    keys.forEach((k) => {
      const v = q.get(k);
      if (v) {
        data[k] = v.slice(0, 64);
        try { sessionStorage.setItem(`cm_${k}`, data[k]); } catch {}
      } else {
        try { data[k] = sessionStorage.getItem(`cm_${k}`) || ''; } catch { data[k] = ''; }
      }
    });
    return data;
  })();

  function track(event, label = '') {
    try {
      const payload = JSON.stringify({
        event,
        label: String(label || '').slice(0, 64),
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign,
        ref: (document.referrer || '').slice(0, 120),
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
      } else {
        fetch('/api/track', { method: 'POST', body: payload, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
      }
    } catch {}
  }

  track('pageview', window.location.pathname);

  // 1. Apply 1-file config URLs & Checkout handler (Payhip direct or Stripe Serverless)
  const cfg = window.CODEMOTION_CONFIG || {};
  const studioUrl =
    cfg.checkoutMode === 'payhip'
      ? cfg.payhipStudioUrl
      : cfg.checkoutMode === 'stripe'
        ? cfg.stripeCheckoutEndpoint
        : cfg.gumroadStudioUrl;
  const map = {
    studio: studioUrl,
    lite: cfg.githubLiteUrl,
    githubProfile: cfg.githubProfileUrl,
    instagram: cfg.instagramUrl,
  };
  document.querySelectorAll('[data-link]').forEach((el) => {
    const key = el.getAttribute('data-link');
    const url = map[key];
    if (key === 'studio' && cfg.checkoutMode === 'stripe' && cfg.stripeCheckoutEndpoint) {
      el.setAttribute('href', cfg.stripeCheckoutEndpoint);
      el.addEventListener('click', async (ev) => {
        ev.preventDefault();
        if (el.dataset.loading === '1') return;
        const originalText = el.textContent;
        track('click_studio', originalText.trim());
        el.dataset.loading = '1';
        el.textContent = 'OPENING STRIPE...';
        try {
          const res = await fetch(cfg.stripeCheckoutEndpoint, { method: 'POST' });
          const data = await res.json();
          if (res.ok && data.url) {
            window.location.href = data.url;
            return;
          }
          track('checkout_error', `http_${res.status}`);
          alert(data.error || 'Checkout is temporarily unavailable. Please try again.');
        } catch {
          track('checkout_error', 'network');
          alert('Network error starting Stripe checkout. Please try again.');
        } finally {
          el.dataset.loading = '0';
          el.textContent = originalText;
        }
      });
      return;
    }
    if (key === 'studio' && url) {
      el.setAttribute('href', url);
      el.removeAttribute('target');
      el.addEventListener('click', () => track('click_studio', el.textContent.trim()));
      return;
    }
    if (key === 'lite') {
      el.addEventListener('click', () => track('click_lite', el.textContent.trim()));
    }
    if (url && url !== '#pricing') {
      el.setAttribute('href', url);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });
  const igLabel = document.getElementById('ig-handle');
  if (igLabel && cfg.instagramHandle) igLabel.textContent = cfg.instagramHandle.toUpperCase();

  // 2. Broadcast CRT Live Video Channel Switcher + Mute Toggle
  const CHANNELS = {
    motion: {
      src: './videos/motion-ui.mp4',
      poster: './assets/motion-alpha.jpg',
      label: 'CH_01 // MOTION_UI_v4',
      hud: 'WEBGL2 // 1080×1920',
      tc: '16.8s · 30FPS',
    },
    mech3d: {
      src: './videos/yt-earth-gold.mp4',
      poster: './assets/posters/yt-earth-gold.jpg',
      label: 'CH_02 // EARTH_GOLD_3D',
      hud: '3D_PBR // 7.6 MILES',
      tc: '51.0s · FULL SHORT',
    },
    desm3d: {
      src: './videos/yt-air-fryer.mp4',
      poster: './assets/posters/yt-air-fryer.jpg',
      label: 'CH_03 // AIR_FRYER_3D',
      hud: 'LOWPOLY // EXPLAINER',
      tc: '2:16 · FULL SHORT',
    },
    airplane: {
      src: './videos/yt-airplane-hole.mp4',
      poster: './assets/posters/yt-airplane-hole.jpg',
      label: 'CH_04 // AIRPLANE_PSI',
      hud: '3D_PBR // 8.6 PSI',
      tc: '43.0s · FULL SHORT',
    },
  };

  const vp = document.getElementById('mon-viewport');
  const monVideo = document.getElementById('mon-video');
  const monLabel = document.getElementById('mon-label');
  const monHud = document.getElementById('mon-hud');
  const monTc = document.getElementById('mon-tc');
  const muteBtn = document.getElementById('mon-mute');
  const chBtns = Array.from(document.querySelectorAll('.ch-btn'));
  const demoVideos = Array.from(document.querySelectorAll('.demo-video'));

  function pauseAllDemoVideos(except) {
    demoVideos.forEach((v) => {
      if (v !== except && !v.paused) v.pause();
    });
  }

  if (muteBtn && monVideo) {
    muteBtn.addEventListener('click', () => {
      monVideo.muted = !monVideo.muted;
      const unmuted = !monVideo.muted;
      muteBtn.setAttribute('aria-pressed', String(unmuted));
      muteBtn.textContent = unmuted ? 'AUDIO: ON' : 'AUDIO: OFF';
      if (unmuted) {
        pauseAllDemoVideos(null);
        monVideo.play().catch(() => {});
      }
    });
  }

  chBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-ch');
      const data = CHANNELS[key];
      if (!data || !monVideo) return;
      track('play_channel', key);
      chBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      vp.classList.remove('is-switching');
      void vp.offsetWidth;
      vp.classList.add('is-switching');
      const keepMuted = monVideo.muted;
      monVideo.poster = data.poster;
      monVideo.src = data.src;
      monVideo.muted = keepMuted;
      monVideo.currentTime = 0;
      monVideo.play().catch(() => {});
      if (monLabel) monLabel.textContent = data.label;
      if (monHud) monHud.textContent = data.hud;
      if (monTc) monTc.textContent = data.tc;
    });
  });

  // Pause hero audio if a tab demo video starts playing
  demoVideos.forEach((vid) => {
    vid.addEventListener('play', () => {
      pauseAllDemoVideos(vid);
      if (monVideo && !monVideo.muted) {
        monVideo.muted = true;
        if (muteBtn) {
          muteBtn.setAttribute('aria-pressed', 'false');
          muteBtn.textContent = 'AUDIO: OFF';
        }
      }
    });
  });

  // 3. Engine Tabs Inspector (pauses hidden tab videos cleanly)
  const tabs = Array.from(document.querySelectorAll('.eng-tab'));
  const panels = Array.from(document.querySelectorAll('.eng-panel'));
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      const id = t.getAttribute('data-tab');
      pauseAllDemoVideos(null);
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
      panels.forEach((p) => p.classList.toggle('is-active', p.getAttribute('data-panel') === id));
    });
  });

  // 3B. Reel Archive Play Buttons & Style Filter
  document.querySelectorAll('.reel-play').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.reel-card__media');
      const vid = wrap && wrap.querySelector('video');
      if (!vid) return;
      pauseAllDemoVideos(vid);
      wrap.classList.add('is-playing');
      vid.controls = true;
      vid.muted = false;
      vid.play().catch(() => {});
    });
  });

  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const reelCards = Array.from(document.querySelectorAll('.reel-card'));
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter');
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      pauseAllDemoVideos(null);
      reelCards.forEach((card) => {
        const show = cat === 'all' || card.getAttribute('data-cat') === cat;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  // 4. Copy Prompt Buttons
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const el = document.getElementById(btn.getAttribute('data-copy'));
      if (!el) return;
      try {
        await navigator.clipboard.writeText(el.textContent.trim());
        track('copy_prompt', btn.getAttribute('data-copy') || '');
        const old = btn.textContent;
        btn.textContent = 'COPIED ✓';
        setTimeout(() => { btn.textContent = old; }, 1500);
      } catch {
        btn.textContent = 'SELECT TEXT';
      }
    });
  });

  // 5. FAQ Accordion
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      const panel = btn.nextElementSibling;
      btn.setAttribute('aria-expanded', String(!open));
      panel.style.maxHeight = open ? '0px' : `${panel.scrollHeight}px`;
    });
  });

  // 6. Mobile Sticky Bar after Hero
  const mobileBar = document.getElementById('mobile-bar');
  const hero = document.getElementById('hero');
  if (mobileBar && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      mobileBar.classList.toggle('is-visible', !entries[0].isIntersecting);
    }, { threshold: 0.08 }).observe(hero);
  }
})();
