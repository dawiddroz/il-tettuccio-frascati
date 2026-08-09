/* ============================================================
   Ristorante Il Tettuccio — animations.js
   GSAP + ScrollTrigger + Lenis.
   - Retry-loop su GSAP/ScrollTrigger/Lenis
   - Lenis: UNA istanza + sync ScrollTrigger (flag __lenisSynced)
   - Pre-hide anti-blink subito dopo registerPlugin
   - Reveal con once:true, nessun re-trigger al re-scroll; scrub sui reveal
     principali; parallax sottile yPercent +-6; one-shot testate
   ============================================================ */
(function () {
  'use strict';

  function qsa(selector, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(selector));
  }

  function boot() {
    var gsapLib = window.gsap;
    var ScrollTriggerLib = window.ScrollTrigger;
    var LenisLib = window.Lenis;

    if (!gsapLib || !ScrollTriggerLib || !LenisLib) {
      setTimeout(boot, 120);
      return;
    }

    window.__gsapReady = true;
    gsapLib.registerPlugin(ScrollTriggerLib);

    /* ---------- Lenis: una sola istanza ---------- */
    if (!window.__lenis) {
      window.__lenis = new LenisLib({
        duration: 1.15,
        smoothWheel: true
      });
    }

    /* ---------- Sync Lenis -> ScrollTrigger, una sola volta ---------- */
    if (!window.__lenisSynced) {
      window.__lenisSynced = true;
      window.__lenis.on('scroll', ScrollTriggerLib.update);
    }

    var rafLoop = function (time) {
      if (window.__lenis) {
        window.__lenis.raf(time);
      }
      requestAnimationFrame(rafLoop);
    };
    requestAnimationFrame(rafLoop);

    /* ---------- Smooth scroll per le ancore ---------- */
    qsa('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (event) {
        var href = anchor.getAttribute('href');
        if (!href || href.length < 2) {
          return;
        }
        var target = document.querySelector(href);
        if (!target) {
          return;
        }
        event.preventDefault();
        if (window.__lenis) {
          window.__lenis.scrollTo(target, { offset: -84, duration: 1.2 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    /* ---------- Pre-hide anti-blink di tutti i target ---------- */
    gsapLib.set('.reveal', { opacity: 0, y: 44 });

    var sectionHeads = qsa('.section-head');
    sectionHeads.forEach(function (head) {
      gsapLib.set(head.querySelectorAll('.eyebrow, .section-title, .section-lead'), {
        opacity: 0,
        y: 26
      });
    });

    var ratingAggregate = document.querySelector('.rating-aggregate');
    if (ratingAggregate) {
      gsapLib.set(ratingAggregate.children, { opacity: 0, y: 18 });
    }

    var cardGrids = qsa('.cards-grid, .gallery-grid');
    cardGrids.forEach(function (grid) {
      gsapLib.set(grid.children, { opacity: 0, y: 40 });
    });

    /* ---------- Reveal blocchi principali: scrub + once ---------- */
    qsa('.reveal').forEach(function (el) {
      var tween = gsapLib.fromTo(
        el,
        { opacity: 0, y: 44 },
        { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }
      );
      ScrollTriggerLib.create({
        trigger: el,
        start: 'top 88%',
        end: 'top 30%',
        scrub: 0.6,
        once: true,
        animation: tween
      });
    });

    /* ---------- Testate sezione: one-shot ---------- */
    sectionHeads.forEach(function (head) {
      var children = head.querySelectorAll('.eyebrow, .section-title, .section-lead');
      var tween = gsapLib.fromTo(
        children,
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power2.out' }
      );
      ScrollTriggerLib.create({
        trigger: head,
        start: 'top 86%',
        once: true,
        animation: tween
      });
    });

    /* ---------- Rating aggregate: one-shot ---------- */
    if (ratingAggregate) {
      var ratingTween = gsapLib.fromTo(
        ratingAggregate.children,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power2.out' }
      );
      ScrollTriggerLib.create({
        trigger: ratingAggregate,
        start: 'top 88%',
        once: true,
        animation: ratingTween
      });
    }

    /* ---------- Griglie card / gallery: stagger con scrub ---------- */
    cardGrids.forEach(function (grid) {
      var tween = gsapLib.fromTo(
        grid.children,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power2.out' }
      );
      ScrollTriggerLib.create({
        trigger: grid,
        start: 'top 88%',
        end: 'top 30%',
        scrub: 0.6,
        once: true,
        animation: tween
      });
    });

    /* ---------- Parallax sottile (yPercent +-6) sulle foto ---------- */
    qsa('.parallax-img').forEach(function (img) {
      gsapLib.fromTo(
        img,
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('.parallax-wrap'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });

    /* ---------- Refresh dopo il load (layout shift) ---------- */
    window.addEventListener('load', function () {
      ScrollTriggerLib.refresh();
    });
    setTimeout(function () {
      ScrollTriggerLib.refresh();
    }, 400);
  }

  boot();
})();
