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

  // 2. Broadcast CRT Channel Switcher (with authentic TV static zap!)
  const CHANNELS = {
    motion: {
      src: './assets/motion-alpha.jpg',
      alt: 'Motion UI v4 real 3D floating glass cards and alpha overlay render',
      label: 'CH_01 // MOTION_UI_v4',
      hud: 'WEBGL2 // 1080×1920',
      tc: 'TC 00:00:09:15',
    },
    mech3d: {
      src: './assets/mech3d-core.jpg',
      alt: 'Mech 3D photorealistic 8K Earth molten gold core cutaway rendered locally',
      label: 'CH_02 // MECH_3D_PBR',
      hud: '3D_PBR // 1080×1920',
      tc: 'TC 00:00:05:27',
    },
    desm3d: {
      src: './assets/desm3d-airfryer.jpg',
      alt: 'Explainer 3D low-poly Air Fryer cutaway with temperature HUD and captions',
      label: 'CH_03 // EXPLAINER_3D',
      hud: 'LOWPOLY // 1080×1920',
      tc: 'TC 00:00:38:00',
    },
  };

  const vp = document.getElementById('mon-viewport');
  const monImg = document.getElementById('mon-img');
  const monLabel = document.getElementById('mon-label');
  const monHud = document.getElementById('mon-hud');
  const monTc = document.getElementById('mon-tc');
  const chBtns = Array.from(document.querySelectorAll('.ch-btn'));

  chBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-ch');
      const data = CHANNELS[key];
      if (!data || !monImg) return;
      chBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      vp.classList.remove('is-switching');
      void vp.offsetWidth;
      vp.classList.add('is-switching');
      monImg.src = data.src;
      monImg.alt = data.alt;
      if (monLabel) monLabel.textContent = data.label;
      if (monHud) monHud.textContent = data.hud;
      if (monTc) monTc.textContent = data.tc;
    });
  });

  // 3. Engine Tabs Inspector
  const tabs = Array.from(document.querySelectorAll('.eng-tab'));
  const panels = Array.from(document.querySelectorAll('.eng-panel'));
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      const id = t.getAttribute('data-tab');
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
