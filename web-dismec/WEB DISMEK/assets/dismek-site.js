(function () {
  const contactArea = document.querySelector('#contacto');
  if (contactArea && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      document.body.classList.toggle('contact-visible', entry.isIntersecting);
    }).observe(contactArea);
  }
  // Liberar los controles y titulares que coincidan con los accesos flotantes.
  if ('IntersectionObserver' in window) {
    const protectedItems = document.querySelectorAll('main a, main button, main summary, .service-card h2, .service-card p, .premium-service-body h3, .site-footer a');
    const guardCorner = (side, width) => {
      const visible = new Set();
      const above = Math.max(0, innerHeight - 90);
      const inset = Math.max(0, innerWidth - width);
      const margin = side === 'right' ? '-' + above + 'px 0px 0px -' + inset + 'px' : '-' + above + 'px -' + inset + 'px 0px 0px';
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        document.body.classList.toggle('protect-' + side, visible.size > 0);
      }, {rootMargin: margin});
      protectedItems.forEach(item => observer.observe(item));
      return observer;
    };
    let corners = [];
    const refresh = () => {
      corners.forEach(observer => observer.disconnect());
      corners = [guardCorner('right', 195), guardCorner('left', 78)];
    };
    refresh();
    let pending;
    window.addEventListener('resize', () => {
      clearTimeout(pending);
      pending = setTimeout(refresh, 140);
    }, {passive: true});
  }
  const year = document.querySelector('[data-current-year]');
  if (year) year.textContent = new Date().getFullYear();

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuButton.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuButton.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav?.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.focus();
    }
  });

})();

(function () {
  const header = document.querySelector('[data-premium-header]');
  const menuButton = document.querySelector('[data-premium-menu-toggle]');
  const menuClose = document.querySelector('[data-premium-menu-close]');
  const nav = document.querySelector('[data-premium-nav]');
  const backTop = document.querySelector('[data-back-top]');

  const syncScrollState = () => {
    const scrolled = window.scrollY > 24;
    if (header) header.classList.toggle('is-scrolled', scrolled);
    if (backTop) backTop.classList.toggle('is-visible', window.scrollY > 650);
  };
  syncScrollState();
  window.addEventListener('scroll', syncScrollState, { passive: true });

  const setMenu = (open) => {
    if (!nav || !menuButton) return;
    nav.classList.toggle('is-open', open);
    header?.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    document.querySelectorAll('main, footer, .premium-brand, [data-premium-menu-toggle]').forEach(el => { el.inert = open; });
    if (open) menuClose?.focus();
  };
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  menuClose?.addEventListener('click', () => { setMenu(false); menuButton?.focus(); });
  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && nav?.classList.contains('is-open')) {
      const last = nav.querySelector('a:last-child');
      if (event.shiftKey && document.activeElement === menuClose) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); menuClose.focus(); }
    }
    if (event.key === 'Escape' && nav?.classList.contains('is-open')) { setMenu(false); menuButton?.focus(); }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1120 && nav?.classList.contains('is-open')) setMenu(false);
  }, { passive: true });

  const heroVideo = document.querySelector('[data-hero-video]');
  const videoButton = document.querySelector('[data-video-toggle]');
  const videoLabel = videoButton?.querySelector('[data-video-label]');
  const videoPauseIcon = videoButton?.querySelector('[data-video-icon-pause]');
  const videoPlayIcon = videoButton?.querySelector('[data-video-icon-play]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderVideoState = () => {
    if (!heroVideo || !videoButton || !videoLabel) return;
    const paused = heroVideo.paused;
    videoButton.setAttribute('aria-pressed', String(paused));
    videoButton.setAttribute('aria-label', paused ? 'Reproducir video de fondo' : 'Pausar video de fondo');
    videoLabel.textContent = paused ? 'Reproducir video' : 'Pausar video';
    if (videoPauseIcon) videoPauseIcon.hidden = paused;
    if (videoPlayIcon) videoPlayIcon.hidden = !paused;
    heroVideo.classList.toggle('is-paused', paused);
  };
  if (heroVideo) {
    if (reducedMotion.matches || navigator.connection?.saveData || matchMedia("(max-width: 767px)").matches) heroVideo.pause();
    else heroVideo.play().catch(() => {});
    heroVideo.addEventListener('play', renderVideoState);
    heroVideo.addEventListener('pause', renderVideoState);
    renderVideoState();
  }
  videoButton?.addEventListener('click', () => {
    if (!heroVideo) return;
    if (heroVideo.paused) heroVideo.play().catch(() => {}); else heroVideo.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (!heroVideo) return;
    if (document.hidden) heroVideo.pause();
  });

  const filters = Array.from(document.querySelectorAll('[data-service-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-service-category]'));
  filters.forEach((button) => button.addEventListener('click', () => {
    const selected = button.dataset.serviceFilter || 'all';
    filters.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    cards.forEach((card) => { card.hidden = selected !== 'all' && card.dataset.serviceCategory !== selected; });
  }));

  const serviceDialog = document.querySelector('[data-service-dialog]');
  const dataNode = document.querySelector('#premium-service-data');
  let serviceData = {};
  try { serviceData = dataNode ? JSON.parse(dataNode.textContent || '{}') : {}; } catch (_) { serviceData = {}; }
  let dialogOpener = null;
  const fillList = (selector, items) => {
    const list = serviceDialog?.querySelector(selector);
    if (!list) return;
    list.replaceChildren(...(items || []).map((text) => { const li = document.createElement('li'); li.textContent = text; return li; }));
  };
  document.querySelectorAll('[data-service-quick]').forEach((button) => button.addEventListener('click', () => {
    const item = serviceData[button.dataset.serviceQuick || ''];
    if (!serviceDialog || !item) return;
    document.dispatchEvent(new CustomEvent('vikers:close'));
    dialogOpener = button;
    const image = serviceDialog.querySelector('[data-dialog-image]');
    const tag = serviceDialog.querySelector('[data-dialog-tag]');
    const title = serviceDialog.querySelector('[data-dialog-title]');
    const lead = serviceDialog.querySelector('[data-dialog-lead]');
    const page = serviceDialog.querySelector('[data-dialog-page]');
    const whatsapp = serviceDialog.querySelector('[data-dialog-whatsapp]');
    const hasImage = Boolean(item.image);
    serviceDialog.querySelector('.premium-dialog-grid')?.classList.toggle('is-text-only', !hasImage);
    const media = serviceDialog.querySelector('.premium-dialog-media');
    if (media) media.hidden = !hasImage;
    if (image) {
      if (hasImage) image.src = item.image;
      else image.removeAttribute('src');
      image.alt = hasImage ? item.title : '';
    }
    if (tag) tag.textContent = item.tag;
    if (title) title.textContent = item.title;
    if (lead) lead.textContent = item.intro;
    if (page) page.href = item.page;
    if (whatsapp) whatsapp.href = item.whatsapp;
    fillList('[data-dialog-scope]', item.scope);
    fillList('[data-dialog-deliverables]', item.deliverables);
    fillList('[data-dialog-standards]', item.standards);
    serviceDialog.showModal();
    serviceDialog.querySelector('.premium-dialog-content').scrollTop = 0;
  }));
  serviceDialog?.addEventListener('close', () => dialogOpener?.focus());
  serviceDialog?.addEventListener('click', (event) => { if (event.target === serviceDialog) serviceDialog.close(); });

  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' }));

  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navLinks = Array.from(document.querySelectorAll('[data-premium-nav] a[href^="#"]'));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!current) return;
      navLinks.forEach((link) => link.setAttribute('aria-current', String(link.getAttribute('href') === `#${current.target.id}`)));
    }, { threshold: [.25, .5, .75], rootMargin: '-15% 0px -60% 0px' });
    sections.forEach((section) => spy.observe(section));
  }
})();
