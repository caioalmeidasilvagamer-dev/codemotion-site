(() => {
  'use strict';

  // 1. Apply 1-file config URLs
  const cfg = window.CODEMOTION_CONFIG || {};
  const map = {
    core: cfg.gumroadCoreUrl,
    operator: cfg.gumroadOperatorUrl,
    lite: cfg.githubLiteUrl,
    githubProfile: cfg.githubProfileUrl,
    instagram: cfg.instagramUrl,
  };
  document.querySelectorAll('[data-link]').forEach((el) => {
    const url = map[el.getAttribute('data-link')];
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
      src: './videos/mech3d.mp4',
      poster: './assets/mech3d-core.jpg',
      label: 'CH_02 // MECH_3D_PBR',
      hud: '3D_PBR // 1080×1920',
      tc: '16.6s · 30FPS',
    },
    desm3d: {
      src: './videos/desmontando3d.mp4',
      poster: './assets/desm3d-airfryer.jpg',
      label: 'CH_03 // EXPLAINER_3D',
      hud: 'LOWPOLY // 1080×1920',
      tc: '18.0s · 30FPS',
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

  // 4. Copy Prompt Buttons
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const el = document.getElementById(btn.getAttribute('data-copy'));
      if (!el) return;
      try {
        await navigator.clipboard.writeText(el.textContent.trim());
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
