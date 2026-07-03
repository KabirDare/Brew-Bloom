/* ============================================================
   BREW & BLOOM — script.js
   Vanilla JS. GSAP + ScrollTrigger + Lenis smooth scroll.
   Table of Contents:
     0.  Utilities & State
     1.  Loading Screen
     2.  Lenis Smooth Scrolling
     3.  Custom Cursor
     4.  Scroll Progress Indicator
     5.  Header / Active Nav Highlighting
     6.  Mobile Navigation
     7.  Hero Intro Animation
     8.  Reveal Animations (scroll-triggered)
     9.  Floating / Steam Elements
     10. Animated Counters
     11. Bean Journey Timeline
     12. Gallery Lightbox
     13. Testimonial Slider
     14. Form Validation (Contact + Newsletter)
     15. Back To Top Button
     16. Lazy Loading
     17. Accessibility Improvements
     18. Init
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     0. UTILITIES & STATE
     ============================================================ */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  if (hasGSAP && hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /** Small helper: query once */
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  /** Small helper: query all -> array */
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  /** Debounce helper for perf-sensitive listeners (e.g. resize) */
  function debounce(fn, wait) {
    let t;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /** Clamp helper */
  function clamp(num, min, max) {
    return Math.min(Math.max(num, min), max);
  }

  /* Shared state used across modules */
  const state = {
    lenis: null,
    headerEl: null,
    headerHeight: 88,
  };

  /* Inject a small stylesheet for dynamic UI that the base design
     doesn't define styling for (lightbox, back-to-top, active nav
     underline, skip-link). Reuses the site's own CSS variables so
     it matches the existing design language rather than altering it. */
  function injectSupplementalStyles() {
    const css = `
      .main-nav a.active { color: var(--color-terracotta-dark, #B4623F); }
      .main-nav a.active::after { width: 100%; }

      .skip-link {
        position: fixed;
        top: -60px;
        left: 12px;
        z-index: 10000;
        background: var(--color-coffee-dark, #3B2A24);
        color: var(--color-bg, #F8F5F2);
        padding: 12px 20px;
        border-radius: var(--radius-sm, 10px);
        font-size: 0.9rem;
        transition: top 0.25s var(--ease-out, ease);
      }
      .skip-link:focus { top: 12px; }

      .back-to-top {
        position: fixed;
        right: 24px;
        bottom: 24px;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: var(--color-coffee-dark, #3B2A24);
        color: var(--color-bg, #F8F5F2);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--shadow-md, 0 12px 32px rgba(0,0,0,0.15));
        opacity: 0;
        visibility: hidden;
        transform: translateY(12px);
        transition: opacity 0.3s var(--ease-out, ease), transform 0.3s var(--ease-out, ease), visibility 0.3s;
        z-index: 900;
        cursor: pointer;
      }
      .back-to-top.is-visible { opacity: 1; visibility: visible; transform: translateY(0); }
      .back-to-top:hover { background: var(--color-terracotta-dark, #B4623F); }
      .back-to-top:focus-visible { outline: 2px solid var(--color-terracotta, #C97C5D); outline-offset: 3px; }

      .lightbox-overlay {
        position: fixed;
        inset: 0;
        background: rgba(35, 25, 20, 0.92);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 5000;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.35s var(--ease-out, ease), visibility 0.35s;
        padding: var(--space-lg, 2.5rem);
      }
      .lightbox-overlay.is-open { opacity: 1; visibility: visible; }
      .lightbox-figure { position: relative; max-width: min(90vw, 1000px); max-height: 86vh; }
      .lightbox-figure img {
        max-width: 100%;
        max-height: 86vh;
        border-radius: var(--radius-md, 18px);
        box-shadow: var(--shadow-xl, 0 36px 90px rgba(0,0,0,0.3));
        transform: scale(0.94);
        opacity: 0;
        transition: transform 0.4s var(--ease-soft, ease), opacity 0.4s var(--ease-soft, ease);
        display: block;
      }
      .lightbox-overlay.is-open .lightbox-figure img { transform: scale(1); opacity: 1; }
      .lightbox-caption {
        color: var(--color-bg, #F8F5F2);
        text-align: center;
        margin-top: var(--space-sm, 1rem);
        font-size: 0.9rem;
        letter-spacing: 0.02em;
      }
      .lightbox-close, .lightbox-nav {
        position: absolute;
        background: rgba(248, 245, 242, 0.12);
        border: 1px solid rgba(248, 245, 242, 0.3);
        color: var(--color-bg, #F8F5F2);
        border-radius: 50%;
        width: 44px;
        height: 44px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.2s ease;
      }
      .lightbox-close:hover, .lightbox-nav:hover { background: rgba(248, 245, 242, 0.25); }
      .lightbox-close { top: -56px; right: 0; }
      .lightbox-prev { top: 50%; left: -60px; transform: translateY(-50%); }
      .lightbox-next { top: 50%; right: -60px; transform: translateY(-50%); }
      @media (max-width: 860px) {
        .lightbox-prev { left: 4px; }
        .lightbox-next { right: 4px; }
        .lightbox-close { top: -48px; }
      }

      .field.has-error input,
      .field.has-error textarea { box-shadow: 0 0 0 2px var(--color-terracotta-dark, #B4623F); }
      .field-error {
        display: block;
        color: var(--color-terracotta-dark, #B4623F);
        font-size: 0.78rem;
        margin-top: 6px;
      }
      .form-note.is-success { color: var(--color-sage-dark, #5F8163); }
      .form-note.is-error { color: var(--color-terracotta-dark, #B4623F); }

      .lazy-img { opacity: 0; transition: opacity 0.6s var(--ease-out, ease); }
      .lazy-img.is-loaded { opacity: 1; }

      body.nav-open { overflow: hidden; }

      @media (prefers-reduced-motion: reduce) {
        .back-to-top, .lightbox-overlay, .lightbox-figure img { transition: none !important; }
      }
    `;
    const styleTag = document.createElement('style');
    styleTag.setAttribute('data-source', 'script.js');
    styleTag.textContent = css;
    document.head.appendChild(styleTag);
  }

  /* ============================================================
     1. LOADING SCREEN
     ============================================================ */
  function initLoader() {
    const loader = $('#loader');
    const progressBar = $('#loaderProgress');
    if (!loader) return Promise.resolve();

    return new Promise((resolve) => {
      let progress = 0;
      let windowLoaded = false;

      const tick = () => {
        // Ease toward 90% while waiting on real load event, then snap to 100%.
        const target = windowLoaded ? 100 : 90;
        progress += (target - progress) * 0.12 + 0.4;
        progress = clamp(progress, 0, 100);
        if (progressBar) progressBar.style.width = progress + '%';

        if (progress >= 99.5 && windowLoaded) {
          finish();
        } else {
          requestAnimationFrame(tick);
        }
      };

      const finish = () => {
        loader.classList.add('is-hidden');
        loader.setAttribute('aria-hidden', 'true');
        // Remove from tab order / DOM flow after transition completes.
        window.setTimeout(() => {
          loader.style.display = 'none';
          resolve();
        }, 650);
      };

      window.addEventListener('load', () => { windowLoaded = true; }, { once: true });
      // Safety net in case the load event is slow/blocked.
      window.setTimeout(() => { windowLoaded = true; }, 3500);

      requestAnimationFrame(tick);
    });
  }

  /* ============================================================
     2. LENIS SMOOTH SCROLLING
     ============================================================ */
  function initLenis() {
    if (!hasLenis || prefersReducedMotion || isTouchDevice) return null;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (hasScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // Smooth-scroll for in-page anchor links (nav, footer, CTAs).
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -(state.headerHeight - 8) });
        closeMobileNav();
      });
    });

    return lenis;
  }

  /** Fallback smooth-scroll wiring for when Lenis isn't available (touch/reduced-motion). */
  function initNativeAnchorScroll() {
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.pageYOffset - (state.headerHeight - 8);
        window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        closeMobileNav();
      });
    });
  }

  /* ============================================================
     3. CUSTOM CURSOR
     ============================================================ */
  function initCustomCursor() {
    const cursor = $('#cursor');
    const dot = $('#cursorDot');
    if (!cursor || !dot || isTouchDevice || prefersReducedMotion) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorX = mouseX;
    let cursorY = mouseY;
    let dotX = mouseX;
    let dotY = mouseY;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, { passive: true });

    function animateCursor() {
      // Ring lags slightly for a soft trailing feel; dot tracks tightly.
      cursorX += (mouseX - cursorX) * 0.18;
      cursorY += (mouseY - cursorY) * 0.18;
      dotX += (mouseX - dotX) * 0.55;
      dotY += (mouseY - dotY) * 0.55;

      cursor.style.transform = `translate(${cursorX}px, ${cursorY}px) translate(-50%, -50%)`;
      dot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;

      requestAnimationFrame(animateCursor);
    }
    requestAnimationFrame(animateCursor);

    $$('[data-cursor]').forEach((el) => {
      const type = el.getAttribute('data-cursor');
      el.addEventListener('mouseenter', () => {
        cursor.classList.remove('is-hover', 'is-view');
        if (type === 'hover') cursor.classList.add('is-hover');
        if (type === 'view') cursor.classList.add('is-view');
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-hover', 'is-view');
      });
    });

    document.addEventListener('mouseleave', () => {
      cursor.style.opacity = '0';
      dot.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      cursor.style.opacity = '';
      dot.style.opacity = '';
    });
  }

  /* ============================================================
     4. SCROLL PROGRESS INDICATOR
     ============================================================ */
  function initScrollProgress() {
    const bar = $('#scrollProgress');
    if (!bar) return;

    function update() {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = pct + '%';
    }

    if (hasScrollTrigger) {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update });
    } else {
      window.addEventListener('scroll', update, { passive: true });
    }
    update();
  }

  /* ============================================================
     5. HEADER / ACTIVE NAV HIGHLIGHTING
     ============================================================ */
  function initHeaderAndActiveNav() {
    const header = $('#siteHeader');
    state.headerEl = header;
    if (header) {
      state.headerHeight = header.offsetHeight || 88;
    }

    function toggleScrolled() {
      if (!header) return;
      if (window.pageYOffset > 24) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
    }

    window.addEventListener('scroll', toggleScrolled, { passive: true });
    toggleScrolled();

    // Active nav-link highlighting driven by section position.
    const navLinks = $$('.main-nav a[href^="#"], .mobile-nav a[href^="#"]');
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute('href');
        const section = id ? $(id) : null;
        return section ? { link, section } : null;
      })
      .filter(Boolean);

    if (!sections.length) return;

    function setActive(id) {
      navLinks.forEach((link) => {
        const match = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('active', match);
        if (match) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    if (hasScrollTrigger) {
      sections.forEach(({ section }) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActive(section.id),
          onEnterBack: () => setActive(section.id),
        });
      });
    } else {
      const onScroll = debounce(() => {
        const scrollPos = window.pageYOffset + state.headerHeight + 40;
        let current = sections[0].section.id;
        sections.forEach(({ section }) => {
          if (section.offsetTop <= scrollPos) current = section.id;
        });
        setActive(current);
      }, 80);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ============================================================
     6. MOBILE NAVIGATION
     ============================================================ */
  function closeMobileNav() {
    const toggle = $('#navToggle');
    const nav = $('#mobileNav');
    if (!toggle || !nav) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('nav-open');
  }

  function initMobileNav() {
    const toggle = $('#navToggle');
    const nav = $('#mobileNav');
    if (!toggle || !nav) return;

    function openNav() {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('nav-open');
      const firstLink = $('a', nav);
      if (firstLink) firstLink.focus({ preventScroll: true });
    }

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.contains('is-open');
      isOpen ? closeMobileNav() : openNav();
    });

    $$('a', nav).forEach((link) => link.addEventListener('click', closeMobileNav));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMobileNav();
        toggle.focus();
      }
    });

    // Close on resize up to desktop breakpoint to avoid a stuck-open state.
    window.addEventListener('resize', debounce(() => {
      if (window.innerWidth > 900) closeMobileNav();
    }, 150));
  }

  /* ============================================================
     7. HERO INTRO ANIMATION
     ============================================================ */
  function initHeroIntro() {
    const hero = $('.hero');
    if (!hero) return;

    if (!hasGSAP || prefersReducedMotion) {
      // Graceful fallback: just make sure content is visible.
      $$('.hero-title .word, .hero-sub, .hero-actions, .eyebrow', hero).forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    const words = $$('.hero-title .word', hero);
    const eyebrow = $('.eyebrow', hero);
    const sub = $('.hero-sub', hero);
    const actions = $('.hero-actions', hero);
    const heroImg = $('#heroImg');
    const scrollIndicator = $('.scroll-indicator', hero);

    gsap.set(words, { yPercent: 110, opacity: 0 });
    gsap.set([eyebrow, sub, actions, scrollIndicator], { opacity: 0, y: 24 });
    if (heroImg) gsap.set(heroImg, { scale: 1.15 });

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.7 }, 0.1)
      .to(words, {
        yPercent: 0,
        opacity: 1,
        duration: 1,
        stagger: 0.08,
        ease: 'power4.out',
      }, 0.25)
      .to(sub, { opacity: 1, y: 0, duration: 0.8 }, 0.8)
      .to(actions, { opacity: 1, y: 0, duration: 0.8 }, 0.95)
      .to(scrollIndicator, { opacity: 1, y: 0, duration: 0.6 }, 1.1);

    if (heroImg) {
      tl.to(heroImg, { scale: 1, duration: 1.8, ease: 'power2.out' }, 0);
    }

    // Subtle parallax on the hero image and elements marked with data-parallax.
    if (hasScrollTrigger) {
      if (heroImg) {
        gsap.to(heroImg, {
          yPercent: 12,
          ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
        });
      }

      $$('[data-parallax]').forEach((el) => {
        const speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
        gsap.to(el, {
          yPercent: speed * 100,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
    }
  }

  /* ============================================================
     8. REVEAL ANIMATIONS (scroll-triggered)
     ============================================================ */
  function initRevealAnimations() {
    const revealUps = $$('.reveal-up');
    const revealScales = $$('.reveal-scale');

    if (!hasGSAP || !hasScrollTrigger || prefersReducedMotion) {
      // Fallback: reveal everything immediately via the CSS hook class.
      [...revealUps, ...revealScales].forEach((el) => el.classList.add('is-visible'));
      return;
    }

    revealUps.forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => el.classList.add('is-visible'),
      });
    });

    revealScales.forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => el.classList.add('is-visible'),
      });
    });

    // Slight stagger for grid-based groups so cards don't all pop at once.
    const staggerGroups = [
      '.pillars .pillar',
      '.drink-grid .drink-card',
      '.barista-grid .barista-card',
      '.gallery-grid .gallery-item',
      '.event-grid .event-card',
      '.insta-grid .insta-item',
    ];

    staggerGroups.forEach((selector) => {
      const items = $$(selector);
      if (!items.length) return;
      items.forEach((item, i) => {
        item.style.transitionDelay = prefersReducedMotion ? '0s' : `${Math.min(i * 0.06, 0.4)}s`;
      });
    });
  }

  /* ============================================================
     9. FLOATING / STEAM ELEMENTS
     ============================================================ */
  function initFloatingAndSteam() {
    if (!hasGSAP || prefersReducedMotion) return;

    // Loader mark steam wisps.
    $$('.steam').forEach((steam, i) => {
      gsap.to(steam, {
        y: -4,
        opacity: 0.4,
        duration: 1.6 + i * 0.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: i * 0.25,
      });
    });

    // Hero steam path — gentle vertical drift + fade layered on top of the
    // existing CSS keyframe animation for extra depth.
    const heroSteam = $('.hero-steam');
    if (heroSteam) {
      gsap.to(heroSteam, {
        y: -14,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }

    // Gentle floating motion for decorative/overlapping media elements.
    const floaters = $$('.about-img-small, .about-badge');
    floaters.forEach((el, i) => {
      gsap.to(el, {
        y: i % 2 === 0 ? -10 : 10,
        duration: 3 + i * 0.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: i * 0.3,
      });
    });
  }

  /* ============================================================
     10. ANIMATED COUNTERS
     ============================================================ */
  function initCounters() {
    const counters = $$('.counter-num');
    if (!counters.length) return;

    function animateCounter(el) {
      const target = parseFloat(el.getAttribute('data-count')) || 0;
      const isDecimal = target % 1 !== 0;

      if (!hasGSAP || prefersReducedMotion) {
        el.textContent = isDecimal ? target.toFixed(1) : String(target);
        return;
      }

      const counterObj = { val: 0 };
      gsap.to(counterObj, {
        val: target,
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = isDecimal ? counterObj.val.toFixed(1) : Math.round(counterObj.val);
        },
      });
    }

    if (hasScrollTrigger) {
      counters.forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => animateCounter(el),
        });
      });
    } else if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      counters.forEach((el) => observer.observe(el));
    } else {
      counters.forEach(animateCounter);
    }
  }

  /* ============================================================
     11. BEAN JOURNEY TIMELINE
     ============================================================ */
  function initTimeline() {
    const fill = $('#timelineFill');
    const track = $('#timelineTrack');
    const stops = $$('.timeline-stop', track);
    if (!fill || !track || !stops.length) return;

    if (hasGSAP && hasScrollTrigger && !prefersReducedMotion) {
      gsap.to(fill, {
        width: '100%',
        ease: 'none',
        scrollTrigger: {
          trigger: track,
          start: 'top 70%',
          end: 'bottom 60%',
          scrub: true,
        },
      });

      stops.forEach((stop, i) => {
        gsap.from(stop, {
          opacity: 0,
          y: 30,
          duration: 0.7,
          ease: 'power2.out',
          scrollTrigger: { trigger: stop, start: 'top 85%', once: true },
        });
      });
    } else {
      fill.style.width = '100%';
    }
  }

  /* ============================================================
     12. GALLERY LIGHTBOX
     ============================================================ */
  function initGalleryLightbox() {
    const items = $$('.gallery-item');
    if (!items.length) return;

    const images = items.map((item) => {
      const img = $('img', item);
      const caption = $('figcaption', item);
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') : '',
        caption: caption ? caption.textContent : '',
      };
    });

    // Build overlay markup once.
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Image viewer');
    overlay.innerHTML = `
      <div class="lightbox-figure">
        <button type="button" class="lightbox-close" aria-label="Close image viewer">&times;</button>
        <button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous image">&#8249;</button>
        <img src="" alt="">
        <button type="button" class="lightbox-nav lightbox-next" aria-label="Next image">&#8250;</button>
        <p class="lightbox-caption"></p>
      </div>
    `;
    document.body.appendChild(overlay);

    const imgEl = $('img', overlay);
    const captionEl = $('.lightbox-caption', overlay);
    const closeBtn = $('.lightbox-close', overlay);
    const prevBtn = $('.lightbox-prev', overlay);
    const nextBtn = $('.lightbox-next', overlay);

    let currentIndex = 0;
    let lastFocused = null;

    function render(index) {
      currentIndex = (index + images.length) % images.length;
      const data = images[currentIndex];
      imgEl.style.opacity = '0';
      imgEl.src = data.src;
      imgEl.alt = data.alt;
      captionEl.textContent = data.caption;
      requestAnimationFrame(() => { imgEl.style.opacity = ''; });
    }

    function open(index) {
      lastFocused = document.activeElement;
      render(index);
      overlay.classList.add('is-open');
      document.body.classList.add('nav-open');
      closeBtn.focus();
      document.addEventListener('keydown', onKeydown);
    }

    function close() {
      overlay.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      document.removeEventListener('keydown', onKeydown);
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }

    function onKeydown(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') render(currentIndex + 1);
      if (e.key === 'ArrowLeft') render(currentIndex - 1);
      if (e.key === 'Tab') {
        // Basic focus trap within the lightbox controls.
        const focusable = [prevBtn, nextBtn, closeBtn];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    items.forEach((item, index) => {
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', `Open image: ${images[index].caption || images[index].alt}`);
      item.addEventListener('click', () => open(index));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(index);
        }
      });
    });

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => render(currentIndex - 1));
    nextBtn.addEventListener('click', () => render(currentIndex + 1));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
  }

  /* ============================================================
     13. TESTIMONIAL SLIDER
     ============================================================ */
  function initTestimonialSlider() {
    const track = $('#reviewTrack');
    const dotsWrap = $('#reviewDots');
    if (!track || !dotsWrap) return;

    const slides = $$('.review-slide', track);
    if (!slides.length) return;

    let current = Math.max(0, slides.findIndex((s) => s.classList.contains('active')));
    if (current === -1) current = 0;
    let autoplayId = null;
    const AUTOPLAY_MS = 6000;

    // Build dots.
    dotsWrap.innerHTML = '';
    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Show review ${i + 1} of ${slides.length}`);
      if (i === current) dot.classList.add('active');
      dot.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(dot);
      return dot;
    });

    function goTo(index, userInitiated) {
      slides[current].classList.remove('active');
      dots[current].classList.remove('active');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('active');
      dots[current].classList.add('active');
      if (userInitiated) restartAutoplay();
    }

    function next() { goTo(current + 1); }

    function startAutoplay() {
      if (prefersReducedMotion) return;
      stopAutoplay();
      autoplayId = window.setInterval(next, AUTOPLAY_MS);
    }
    function stopAutoplay() {
      if (autoplayId) { clearInterval(autoplayId); autoplayId = null; }
    }
    function restartAutoplay() { stopAutoplay(); startAutoplay(); }

    track.addEventListener('mouseenter', stopAutoplay);
    track.addEventListener('mouseleave', startAutoplay);
    track.addEventListener('focusin', stopAutoplay);
    track.addEventListener('focusout', startAutoplay);

    // Basic swipe support for touch devices.
    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const delta = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 40) {
        delta < 0 ? goTo(current + 1, true) : goTo(current - 1, true);
      }
    }, { passive: true });

    startAutoplay();
  }

  /* ============================================================
     14. FORM VALIDATION (Contact + Newsletter)
     ============================================================ */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showFieldError(field, message) {
    const wrap = field.closest('.field') || field.parentElement;
    if (!wrap) return;
    wrap.classList.add('has-error');
    let err = $('.field-error', wrap);
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      wrap.appendChild(err);
    }
    err.textContent = message;
    field.setAttribute('aria-invalid', 'true');
  }

  function clearFieldError(field) {
    const wrap = field.closest('.field') || field.parentElement;
    if (!wrap) return;
    wrap.classList.remove('has-error');
    const err = $('.field-error', wrap);
    if (err) err.remove();
    field.removeAttribute('aria-invalid');
  }

  function validateField(field) {
    const value = field.value.trim();
    clearFieldError(field);

    if (field.hasAttribute('required') && !value) {
      showFieldError(field, 'This field is required.');
      return false;
    }
    if (field.type === 'email' && value && !EMAIL_RE.test(value)) {
      showFieldError(field, 'Please enter a valid email address.');
      return false;
    }
    if (field.tagName === 'TEXTAREA' && field.hasAttribute('required') && value.length < 5) {
      showFieldError(field, 'Please add a little more detail.');
      return false;
    }
    return true;
  }

  function setNote(noteEl, message, type) {
    if (!noteEl) return;
    noteEl.textContent = message;
    noteEl.classList.remove('is-success', 'is-error');
    if (type) noteEl.classList.add(type === 'success' ? 'is-success' : 'is-error');
  }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;
    const note = $('#contactNote');
    const fields = $$('input, textarea', form).filter((f) => f.id);

    fields.forEach((field) => {
      field.addEventListener('blur', () => validateField(field));
      field.addEventListener('input', () => {
        if (field.closest('.field')?.classList.contains('has-error')) validateField(field);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      fields.forEach((field) => {
        if (!validateField(field)) valid = false;
      });

      if (!valid) {
        setNote(note, 'Please fix the highlighted fields and try again.', 'error');
        const firstError = $('.has-error input, .has-error textarea', form);
        if (firstError) firstError.focus();
        return;
      }

      const submitBtn = $('button[type="submit"]', form);
      if (submitBtn) submitBtn.disabled = true;
      setNote(note, 'Sending your message…', null);

      // Simulate network submission (no backend wired up in this build).
      window.setTimeout(() => {
        setNote(note, "Thank you — we'll get back to you shortly.", 'success');
        form.reset();
        fields.forEach(clearFieldError);
        if (submitBtn) submitBtn.disabled = false;
      }, 900);
    });
  }

  function initNewsletterForm() {
    const form = $('#newsletterForm');
    if (!form) return;
    const note = $('#newsletterNote');
    const emailField = $('#newsletterEmail', form);
    if (!emailField) return;

    emailField.addEventListener('blur', () => validateField(emailField));
    emailField.addEventListener('input', () => {
      if (emailField.closest('.field')?.classList.contains('has-error')) validateField(emailField);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateField(emailField)) {
        setNote(note, 'Please enter a valid email address.', 'error');
        emailField.focus();
        return;
      }

      const submitBtn = $('button[type="submit"]', form);
      if (submitBtn) submitBtn.disabled = true;
      setNote(note, 'Subscribing…', null);

      window.setTimeout(() => {
        setNote(note, "You're on the list — welcome to the loop.", 'success');
        form.reset();
        clearFieldError(emailField);
        if (submitBtn) submitBtn.disabled = false;
      }, 700);
    });
  }

  /* ============================================================
     15. BACK TO TOP BUTTON
     ============================================================ */
  function initBackToTop() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 16V4M10 4L4.5 9.5M10 4L15.5 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    document.body.appendChild(btn);

    function toggleVisibility() {
      if (window.pageYOffset > window.innerHeight * 0.6) {
        btn.classList.add('is-visible');
      } else {
        btn.classList.remove('is-visible');
      }
    }

    window.addEventListener('scroll', debounce(toggleVisibility, 50), { passive: true });
    toggleVisibility();

    btn.addEventListener('click', () => {
      if (state.lenis) {
        state.lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  }

  /* ============================================================
     16. LAZY LOADING
     ============================================================ */
  function initLazyLoading() {
    const images = $$('img[loading="lazy"]');
    if (!images.length) return;

    images.forEach((img) => img.classList.add('lazy-img'));

    function markLoaded(img) {
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add('is-loaded');
      } else {
        img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
        img.addEventListener('error', () => img.classList.add('is-loaded'), { once: true });
      }
    }

    if ('loading' in HTMLImageElement.prototype) {
      // Native lazy loading already active via the loading="lazy" attribute;
      // just handle the fade-in once each image resolves.
      images.forEach(markLoaded);
    } else if ('IntersectionObserver' in window) {
      // Fallback: swap in the real src only once the image nears the viewport.
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const img = entry.target;
          const src = img.getAttribute('src');
          if (src) img.src = src;
          markLoaded(img);
          obs.unobserve(img);
        });
      }, { rootMargin: '200px 0px' });
      images.forEach((img) => observer.observe(img));
    } else {
      images.forEach(markLoaded);
    }
  }

  /* ============================================================
     17. ACCESSIBILITY IMPROVEMENTS
     ============================================================ */
  function initAccessibility() {
    // Skip-to-content link for keyboard users.
    const main = $('main');
    if (main) {
      if (!main.id) main.id = 'main-content';
      const skip = document.createElement('a');
      skip.href = `#${main.id}`;
      skip.className = 'skip-link';
      skip.textContent = 'Skip to main content';
      document.body.insertBefore(skip, document.body.firstChild);
    }

    // Only show focus outlines for keyboard users, not mouse clicks.
    function handleFirstTab(e) {
      if (e.key === 'Tab') {
        document.body.classList.add('user-is-tabbing');
        window.removeEventListener('keydown', handleFirstTab);
        window.addEventListener('mousedown', handleMouseDown);
      }
    }
    function handleMouseDown() {
      document.body.classList.remove('user-is-tabbing');
      window.removeEventListener('mousedown', handleMouseDown);
      window.addEventListener('keydown', handleFirstTab);
    }
    window.addEventListener('keydown', handleFirstTab);

    // Auto-fill the copyright year in the footer.
    const yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Ensure decorative SVGs never get announced twice.
    $$('svg[aria-hidden="true"] title').forEach((title) => title.remove());
  }

  /* ============================================================
     18. INIT
     ============================================================ */
  function initAllModules() {
    injectSupplementalStyles();
    initHeaderAndActiveNav();
    initMobileNav();
    initCustomCursor();
    initScrollProgress();
    initHeroIntro();
    initRevealAnimations();
    initFloatingAndSteam();
    initCounters();
    initTimeline();
    initGalleryLightbox();
    initTestimonialSlider();
    initContactForm();
    initNewsletterForm();
    initBackToTop();
    initLazyLoading();
    initAccessibility();

    state.lenis = initLenis();
    if (!state.lenis) initNativeAnchorScroll();

    if (hasScrollTrigger) {
      // Recalculate trigger positions once everything (fonts, images) has
      // settled to keep scroll-linked animations accurate.
      window.addEventListener('load', () => ScrollTrigger.refresh());
      window.addEventListener('resize', debounce(() => ScrollTrigger.refresh(), 200));
    }
  }

  function boot() {
    initLoader().then(() => {
      if (hasScrollTrigger) ScrollTrigger.refresh();
    });
    // Core interactivity should not wait on the loader animation to finish.
    initAllModules();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
