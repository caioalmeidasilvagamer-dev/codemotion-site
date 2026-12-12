(() => {
  'use strict';

  // 0. Lightweight Privacy-Friendly Funnel Telemetry (UTM + clicks -> /api/track)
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

  // 1. Apply 1-file config URLs
  const cfg = window.CODEMOTION_CONFIG || {};
  const studioUrl =
    cfg.checkoutMode === 'payhip'
      ? cfg.payhipStudioUrl
      : cfg.checkoutMode === 'stripe'
        ? cfg.stripeCheckoutEndpoint
        : cfg.gumroadStudioUrl;
  const map = {
    studio: studioUrl,
    lite: cfg.gumroadLiteUrl || cfg.githubLiteUrl,
    githubProfile: cfg.githubProfileUrl,
  };

  document.querySelectorAll('[data-link]').forEach((el) => {
    const key = el.getAttribute('data-link');
    const url = map[key];
    if (key === 'studio' && url) {
      el.setAttribute('href', url);
      el.removeAttribute('target');
      el.addEventListener('click', () => track('click_studio', el.textContent.trim()));
      return;
    }
    if (key === 'lite' && url) {
      el.setAttribute('href', url);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
      el.addEventListener('click', () => track('click_lite', el.textContent.trim()));
      return;
    }
    if (url) {
      el.setAttribute('href', url);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });

  // 2. Broadcast CRT Hero Live Monitor Channel Switcher
  const CHANNELS = {
    bridge: {
      src: './videos/bridge-film.mp4',
      poster: './assets/posters/bridge-film.jpg',
      label: 'CH_01 // 3D_BRIDGE_FILM',
      hud: '3D_STORY // 19 CUTS',
      tc: '64.1s · 30FPS',
    },
    mech3d: {
      src: './videos/yt-earth-gold.mp4',
      poster: './assets/posters/yt-earth-gold.jpg',
      label: 'CH_02 // 8K_EARTH_GOLD',
      hud: '3D_PBR // CUTAWAY',
      tc: '51.0s · FULL SHORT',
    },
    desm3d: {
      src: './videos/yt-air-fryer.mp4',
      poster: './assets/posters/yt-air-fryer.jpg',
      label: 'CH_03 // AIR_FRYER_3D',
      hud: 'LOWPOLY // 0-CUT',
      tc: '2:16 · FULL SHORT',
    },
    motion: {
      src: './videos/motion-ui.mp4',
      poster: './assets/motion-alpha.jpg',
      label: 'CH_04 // MOTION_UI_v4',
      hud: 'WEBGL2 // 1080×1920',
      tc: '16.8s · 30FPS',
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

  function muteHeroMonitor() {
    if (monVideo && !monVideo.muted) {
      monVideo.muted = true;
      if (muteBtn) {
        muteBtn.setAttribute('aria-pressed', 'false');
        muteBtn.textContent = 'AUDIO: OFF';
      }
    }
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
      if (vp) {
        vp.classList.remove('is-switching');
        void vp.offsetWidth;
        vp.classList.add('is-switching');
      }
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

  // 3. Engine Grid & Archive Play Buttons (Auto-mutes hero & pauses other players!)
  document.querySelectorAll('.reel-play').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.engine-card__media, .reel-card__media');
      const vid = wrap && wrap.querySelector('video');
      if (!vid) return;
      pauseAllDemoVideos(vid);
      muteHeroMonitor();
      wrap.classList.add('is-playing');
      vid.controls = true;
      vid.muted = false;
      vid.play().catch(() => {});
      track('play_demo', btn.getAttribute('aria-label') || 'demo');
    });
  });

  demoVideos.forEach((vid) => {
    vid.addEventListener('play', () => {
      pauseAllDemoVideos(vid);
      muteHeroMonitor();
    });
  });

  // 4. Collapsible Extra 5 Shorts Drawer
  const archiveBtn = document.getElementById('toggle-archive');
  const archiveBody = document.getElementById('extra-shorts');
  if (archiveBtn && archiveBody) {
    archiveBtn.addEventListener('click', () => {
      const open = archiveBtn.getAttribute('aria-expanded') === 'true';
      archiveBtn.setAttribute('aria-expanded', String(!open));
      archiveBody.hidden = open;
      if (open) pauseAllDemoVideos(null);
      track('toggle_archive', open ? 'close' : 'open');
    });
  }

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
