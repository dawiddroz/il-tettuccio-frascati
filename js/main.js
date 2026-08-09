/* ============================================================
   Ristorante Il Tettuccio — main.js
   Interazioni non-GSAP: status pill, orari, burger, counter,
   carousel recensioni, sticky CTA, cookie + mappa, lightbox,
   safety net 4s.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Helpers ---------- */
  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function qsa(selector, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(selector));
  }

  /* ---------- Safety net 4s gated ----------
     Se GSAP non e' pronto entro 4s, rivela tutto cio' che era
     pre-nascosto (anti-blink) per non lasciare la pagina vuota. */
  setTimeout(function () {
    if (window.__gsapReady) {
      return;
    }
    qsa('.reveal, .hero-fade, .hero-title .word span').forEach(function (el) {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.animation = 'none';
    });
  }, 4000);

  onReady(function () {

    /* ---------- Status pill (aperto/chiuso) ----------
       Pranzo 12:00-15:00, cena 19:00-23:00 (orari indicativi del brief). */
    var LUNCH_OPEN = 12 * 60;
    var LUNCH_CLOSE = 15 * 60;
    var DINNER_OPEN = 19 * 60;
    var DINNER_CLOSE = 23 * 60;

    function statusFor(now) {
      var minutes = now.getHours() * 60 + now.getMinutes();
      var state = { open: false, text: 'Chiuso · Riapre domani alle 12:00' };
      if (minutes >= LUNCH_OPEN && minutes < LUNCH_CLOSE) {
        state.open = true;
        state.text = 'Aperto ora · Chiude alle 15:00';
      } else if (minutes >= DINNER_OPEN && minutes < DINNER_CLOSE) {
        state.open = true;
        state.text = 'Aperto ora · Chiude alle 23:00';
      } else if (minutes < LUNCH_OPEN) {
        state.text = 'Chiuso · Apre oggi alle 12:00';
      } else if (minutes < DINNER_OPEN) {
        state.text = 'Chiuso · Riapre alle 19:00';
      }
      return state;
    }

    function updateStatus() {
      var state = statusFor(new Date());
      qsa('.js-status').forEach(function (el) {
        el.textContent = state.text;
      });
      qsa('.js-status-dot').forEach(function (dot) {
        var pill = dot.closest('.status-pill');
        if (pill) {
          pill.classList.toggle('is-open', state.open);
        }
      });
    }

    updateStatus();
    setInterval(updateStatus, 60000);

    /* ---------- Riga "oggi" nella tabella orari ----------
       data-day: 1=Lun ... 7=Dom; getDay(): 0=Dom -> 7 */
    var dayMap = [7, 1, 2, 3, 4, 5, 6];
    var todayNumber = dayMap[new Date().getDay()];
    qsa('[data-day]').forEach(function (row) {
      if (parseInt(row.getAttribute('data-day'), 10) === todayNumber) {
        row.classList.add('is-today');
      }
    });

    /* ---------- Burger / menu mobile ---------- */
    var burger = document.querySelector('.burger');
    var mobileMenu = document.getElementById('mobileMenu');

    if (burger && mobileMenu) {
      function setMenu(open) {
        mobileMenu.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
      }

      burger.addEventListener('click', function () {
        setMenu(!mobileMenu.classList.contains('is-open'));
      });

      qsa('a', mobileMenu).forEach(function (link) {
        link.addEventListener('click', function () {
          setMenu(false);
        });
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
          setMenu(false);
        }
      });
    }

    /* ---------- Counter animati ---------- */
    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function formatCounter(el) {
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var suffix = el.getAttribute('data-suffix') || '';
      var formatter = new Intl.NumberFormat('it-IT', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
      return {
        target: parseFloat(el.getAttribute('data-count')),
        decimals: decimals,
        suffix: suffix,
        formatter: formatter
      };
    }

    function animateCounter(el) {
      var spec = formatCounter(el);
      var duration = 1500;
      var startTime = null;

      function frame(ts) {
        if (startTime === null) {
          startTime = ts;
        }
        var progress = Math.min((ts - startTime) / duration, 1);
        var value = spec.target * easeOutCubic(progress);
        el.textContent = spec.formatter.format(value) + spec.suffix;
        if (progress < 1) {
          requestAnimationFrame(frame);
        }
      }

      requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window) {
      var counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      qsa('[data-count]').forEach(function (el) {
        counterObserver.observe(el);
      });
    } else {
      qsa('[data-count]').forEach(function (el) {
        var spec = formatCounter(el);
        el.textContent = spec.formatter.format(spec.target) + spec.suffix;
      });
    }

    /* ---------- Carousel recensioni ---------- */
    var reviewsViewport = document.querySelector('.reviews-viewport');

    if (reviewsViewport) {
      var reviewsTrack = reviewsViewport.querySelector('.reviews-track');
      var slides = qsa('.review-card', reviewsTrack);
      var dots = qsa('.reviews-dots button');
      var current = 0;
      var autoplayTimer = null;
      var pointerStartX = null;

      function goTo(index) {
        current = (index + slides.length) % slides.length;
        reviewsTrack.style.transform = 'translateX(-' + current * 100 + '%)';
        dots.forEach(function (dot, i) {
          dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
        });
      }

      function startAutoplay() {
        stopAutoplay();
        autoplayTimer = setInterval(function () {
          goTo(current + 1);
        }, 5000);
      }

      function stopAutoplay() {
        if (autoplayTimer) {
          clearInterval(autoplayTimer);
          autoplayTimer = null;
        }
      }

      reviewsViewport.addEventListener('mouseenter', stopAutoplay);
      reviewsViewport.addEventListener('mouseleave', startAutoplay);

      reviewsViewport.addEventListener('pointerdown', function (event) {
        stopAutoplay();
        pointerStartX = event.clientX;
      });

      reviewsViewport.addEventListener('pointerup', function (event) {
        if (pointerStartX !== null) {
          var delta = event.clientX - pointerStartX;
          if (delta <= -40) {
            goTo(current + 1);
          } else if (delta >= 40) {
            goTo(current - 1);
          }
          pointerStartX = null;
        }
        startAutoplay();
      });

      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () {
          goTo(i);
          startAutoplay();
        });
      });

      goTo(0);
      startAutoplay();
    }

    /* ---------- Sticky CTA mobile ---------- */
    var stickyCta = document.getElementById('stickyCta');
    var siteFooter = document.querySelector('.site-footer');

    if (stickyCta) {
      function syncSticky() {
        var visible = window.scrollY > 300;
        stickyCta.classList.toggle('is-visible', visible);
        stickyCta.setAttribute('aria-hidden', visible ? 'false' : 'true');
      }

      window.addEventListener('scroll', syncSticky, { passive: true });
      syncSticky();

      if (siteFooter && 'IntersectionObserver' in window) {
        var footerObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            stickyCta.classList.toggle('is-hidden', entry.isIntersecting);
          });
        }, { root: null, threshold: 0.04 });
        footerObserver.observe(siteFooter);
      }
    }

    /* ---------- Lightbox gallery ---------- */
    var lightbox = document.getElementById('lightbox');

    if (lightbox) {
      var lightboxImg = lightbox.querySelector('img');
      var lightboxCaption = lightbox.querySelector('figcaption');
      var galleryImages = qsa('.gallery-item img');
      var lightboxIndex = 0;

      function openLightbox(index) {
        lightboxIndex = (index + galleryImages.length) % galleryImages.length;
        var img = galleryImages[lightboxIndex];
        lightboxImg.setAttribute('src', img.getAttribute('src'));
        lightboxImg.setAttribute('alt', img.getAttribute('alt'));
        lightboxCaption.textContent = img.getAttribute('alt');
        lightbox.classList.add('is-open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.classList.add('scroll-lock');
        if (window.__lenis) {
          window.__lenis.stop();
        }
      }

      function closeLightbox() {
        lightbox.classList.remove('is-open');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('scroll-lock');
        if (window.__lenis) {
          window.__lenis.start();
        }
      }

      qsa('.gallery-item').forEach(function (item, i) {
        item.addEventListener('click', function () {
          openLightbox(i);
        });
      });

      var lbClose = lightbox.querySelector('.lightbox-close');
      var lbPrev = lightbox.querySelector('.lightbox-prev');
      var lbNext = lightbox.querySelector('.lightbox-next');

      if (lbClose) {
        lbClose.addEventListener('click', closeLightbox);
      }
      if (lbPrev) {
        lbPrev.addEventListener('click', function () {
          openLightbox(lightboxIndex - 1);
        });
      }
      if (lbNext) {
        lbNext.addEventListener('click', function () {
          openLightbox(lightboxIndex + 1);
        });
      }

      document.addEventListener('keydown', function (event) {
        if (!lightbox.classList.contains('is-open')) {
          return;
        }
        if (event.key === 'Escape') {
          closeLightbox();
        } else if (event.key === 'ArrowLeft') {
          openLightbox(lightboxIndex - 1);
        } else if (event.key === 'ArrowRight') {
          openLightbox(lightboxIndex + 1);
        }
      });
    }
  });
})();
