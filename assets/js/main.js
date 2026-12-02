/* ==========================================================================
   Aquí América — Orquestador principal
   - Navegación móvil accesible y banner de cookies (cero rastreadores)
   - Validación accesible de formulario de contacto
   - Carga diferida local de Lenis, GSAP + ScrollTrigger y Three.js (sin CDN)
   - Globo 3D con modo ligero móvil y respaldo SVG sin WebGL
   - 6 paradas editoriales con objetos 3D procedurales y respaldo SVG
   - Sellos de pasaporte animados, números que cuentan y botones magnéticos
   - Respeto estricto a prefers-reduced-motion y pausa fuera de pantalla
   ========================================================================== */

(function () {
  'use strict';

  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function isLowPowerOrMobile() {
    var smallViewport = window.innerWidth < 768;
    var lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
    var saveData = navigator.connection && navigator.connection.saveData;
    return smallViewport || lowCores || Boolean(saveData);
  }

  function hasWebGL() {
    try {
      var testCanvas = document.createElement('canvas');
      var ctx =
        testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext('experimental-webgl');
      return Boolean(ctx);
    } catch (e) {
      return false;
    }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.dataset.loaded === '1') {
          resolve();
          return;
        }
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.defer = true;
      s.addEventListener(
        'load',
        function () {
          s.dataset.loaded = '1';
          resolve();
        },
        { once: true }
      );
      s.addEventListener('error', reject, { once: true });
      document.head.appendChild(s);
    });
  }

  /* ------------------------------------------------------------------------
     1. Mobile navigation toggle
     ------------------------------------------------------------------------ */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var siteNav = document.getElementById('nav-principal');

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      siteNav.classList.toggle('is-open', !expanded);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && siteNav.classList.contains('is-open')) {
        navToggle.setAttribute('aria-expanded', 'false');
        siteNav.classList.remove('is-open');
        navToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Cookie banner (rejects non-essential by default, zero trackers)
     ------------------------------------------------------------------------ */
  var cookieBanner = document.getElementById('cookie-banner');
  var COOKIE_KEY = 'aa_cookie_preference';

  var getSavedPreference = function () {
    try {
      return window.localStorage.getItem(COOKIE_KEY);
    } catch (e) {
      return null;
    }
  };

  var savePreference = function (value) {
    try {
      window.localStorage.setItem(COOKIE_KEY, value);
    } catch (e) {
      /* Storage disabled */
    }
  };

  var updateCookieStatusText = function (pref) {
    var statusEl = document.getElementById('cookie-current-status');
    if (!statusEl) return;
    if (pref === 'accepted') {
      statusEl.textContent =
        'Estado actual: aceptadas (esta demo no instala scripts de seguimiento ni publicidad).';
    } else {
      statusEl.textContent =
        'Estado actual: solo técnicas esenciales (no esenciales rechazadas por defecto).';
    }
  };

  var savedPref = getSavedPreference();
  updateCookieStatusText(savedPref || 'essential-only');

  if (cookieBanner) {
    if (!savedPref) {
      cookieBanner.hidden = false;
    }

    var rejectBtn = cookieBanner.querySelector('[data-cookie-reject]');
    var acceptBtn = cookieBanner.querySelector('[data-cookie-accept]');

    if (rejectBtn) {
      rejectBtn.addEventListener('click', function () {
        savePreference('essential-only');
        cookieBanner.hidden = true;
        updateCookieStatusText('essential-only');
      });
    }

    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        savePreference('accepted');
        cookieBanner.hidden = true;
        updateCookieStatusText('accepted');
      });
    }

    document.querySelectorAll('[data-open-cookies]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cookieBanner.hidden = false;
        if (rejectBtn) rejectBtn.focus();
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Accessible contact form validation (static demo notice)
     ------------------------------------------------------------------------ */
  var contactForm = document.getElementById('formulario-contacto');
  if (contactForm) {
    var statusBox = document.getElementById('estado-formulario');

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();

      var nombre = contactForm.querySelector('#campo-nombre');
      var email = contactForm.querySelector('#campo-email');
      var mensaje = contactForm.querySelector('#campo-mensaje');
      var privacidad = contactForm.querySelector('#campo-privacidad');

      var errors = [];
      if (!nombre.value.trim()) {
        errors.push('Escribe tu nombre.');
      }
      if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        errors.push('Indica un correo electrónico válido.');
      }
      if (!mensaje.value.trim()) {
        errors.push('Cuéntanos brevemente en qué podemos ayudarte.');
      }
      if (!privacidad.checked) {
        errors.push('Debes aceptar la política de privacidad para continuar.');
      }

      if (errors.length > 0) {
        statusBox.textContent = errors.join(' ');
        statusBox.className = 'form-status is-visible is-error';
        statusBox.focus();
        return;
      }

      statusBox.textContent =
        'Los campos son correctos. Como esta página es una demo de propuesta sin servidor de envío, el mensaje no se ha enviado todavía. Para contactar ahora con Aquí América, llama al +34 622 67 40 14, escribe a info@aquiamerica.com o abre WhatsApp.';
      statusBox.className = 'form-status is-visible is-info';
      statusBox.focus();
      contactForm.reset();
    });
  }

  /* ------------------------------------------------------------------------
     4. Atlantic Route (10 LATAM countries) & 6-Stops State Sync
        Works immediately with pure HTML/JS, enhanced with 3D when WebGL loads
     ------------------------------------------------------------------------ */
  var globeApi = null;
  var stopsApi = null;

  var countryCards = Array.prototype.slice.call(document.querySelectorAll('[data-country-index]'));
  var countryPills = Array.prototype.slice.call(document.querySelectorAll('[data-country-pill]'));
  var hudIndex = document.getElementById('route-hud-index');
  var hudTitle = document.getElementById('route-hud-title');
  var hudCities = document.getElementById('route-hud-cities');
  var hudDesc = document.getElementById('route-hud-desc');
  var routeCounter = document.getElementById('route-counter');
  var globeBadgeText = document.getElementById('globe-badge-text');
  var activeCountryIndex = 0;
  var countryScrollLockUntil = 0;

  function setActiveCountry(index, shouldScrollCard) {
    if (!countryCards.length) return;
    var safeIndex = Math.max(0, Math.min(countryCards.length - 1, index));
    activeCountryIndex = safeIndex;
    if (shouldScrollCard) {
      countryScrollLockUntil = Date.now() + 1100;
    }

    countryCards.forEach(function (card, i) {
      card.classList.toggle('is-active', i === safeIndex);
    });

    countryPills.forEach(function (pill, i) {
      var active = i === safeIndex;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', String(active));
    });

    var activeCard = countryCards[safeIndex];
    if (activeCard) {
      var name = activeCard.getAttribute('data-country-name') || '';
      var cities = activeCard.getAttribute('data-country-cities') || '';
      var desc = activeCard.getAttribute('data-country-summary') || '';
      var labelNum = (safeIndex < 9 ? '0' : '') + (safeIndex + 1) + ' / ' + countryCards.length;

      if (hudIndex) hudIndex.textContent = 'Destino ' + labelNum;
      if (hudTitle) hudTitle.textContent = name;
      if (hudCities) hudCities.textContent = cities;
      if (hudDesc) hudDesc.textContent = desc;
      if (routeCounter) routeCounter.textContent = labelNum + ' · ' + name;
      if (globeBadgeText) globeBadgeText.textContent = 'España → ' + name;

      if (shouldScrollCard) {
        activeCard.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'center'
        });
      }
    }

    if (globeApi) {
      globeApi.setDestination(safeIndex);
    }
  }

  if (countryPills.length) {
    countryPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var idx = parseInt(pill.getAttribute('data-country-pill'), 10);
        if (!isNaN(idx)) {
          setActiveCountry(idx, true);
        }
      });
    });
  }

  if (countryCards.length && 'IntersectionObserver' in window) {
    var countryObserver = new IntersectionObserver(
      function (entries) {
        if (Date.now() < countryScrollLockUntil) return;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var idx = parseInt(entry.target.getAttribute('data-country-index'), 10);
            if (!isNaN(idx) && idx !== activeCountryIndex) {
              setActiveCountry(idx, false);
            }
          }
        });
      },
      { rootMargin: '-36% 0px -44% 0px', threshold: 0.1 }
    );
    countryCards.forEach(function (card) {
      countryObserver.observe(card);
    });
  }

  /* 6-Stops editorial synchronization */
  var stopChapters = Array.prototype.slice.call(document.querySelectorAll('[data-stop-index]'));
  var stopDots = Array.prototype.slice.call(document.querySelectorAll('[data-stop-dot]'));
  var stop3dRoman = document.getElementById('stops-3d-roman');
  var stop3dTitle = document.getElementById('stops-3d-title');
  var stop3dSub = document.getElementById('stops-3d-sub');
  var stop3dFallback = document.getElementById('stops-3d-fallback');
  var activeStopIndex = 0;
  var stopScrollLockUntil = 0;

  function setActiveStop(index, shouldScroll) {
    if (!stopChapters.length) return;
    var safeIndex = Math.max(0, Math.min(stopChapters.length - 1, index));
    activeStopIndex = safeIndex;
    if (shouldScroll) {
      stopScrollLockUntil = Date.now() + 1100;
    }

    stopChapters.forEach(function (chapter, i) {
      chapter.classList.toggle('is-active', i === safeIndex);
    });

    stopDots.forEach(function (dot, i) {
      var active = i === safeIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });

    var activeChapter = stopChapters[safeIndex];
    if (activeChapter) {
      if (stop3dRoman) stop3dRoman.textContent = activeChapter.getAttribute('data-stop-roman') || '';
      if (stop3dTitle) stop3dTitle.textContent = activeChapter.getAttribute('data-stop-title') || '';
      if (stop3dSub) stop3dSub.textContent = activeChapter.getAttribute('data-stop-object') || '';

      // Sync SVG fallback for non-WebGL desktop too
      if (stop3dFallback) {
        var inlineArt = activeChapter.querySelector('.stop-inline-art');
        if (inlineArt) {
          stop3dFallback.innerHTML = inlineArt.innerHTML;
        }
      }

      if (shouldScroll) {
        activeChapter.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'center'
        });
      }
    }

    if (stopsApi) {
      stopsApi.setStop(safeIndex);
    }
  }

  if (stopDots.length) {
    stopDots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var idx = parseInt(dot.getAttribute('data-stop-dot'), 10);
        if (!isNaN(idx)) {
          setActiveStop(idx, true);
        }
      });
    });
  }

  if (stopChapters.length && 'IntersectionObserver' in window) {
    var stopObserver = new IntersectionObserver(
      function (entries) {
        if (Date.now() < stopScrollLockUntil) return;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var idx = parseInt(entry.target.getAttribute('data-stop-index'), 10);
            if (!isNaN(idx) && idx !== activeStopIndex) {
              setActiveStop(idx, false);
            }
          }
        });
      },
      { rootMargin: '-34% 0px -44% 0px', threshold: 0.1 }
    );
    stopChapters.forEach(function (chapter) {
      stopObserver.observe(chapter);
    });
  }

  /* ------------------------------------------------------------------------
     5. Magnetic CTA buttons (desktop fine pointer only, disabled on reduced-motion)
     ------------------------------------------------------------------------ */
  if (!reducedMotion && finePointer) {
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      var strength = 0.24;
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var relX = e.clientX - rect.left - rect.width / 2;
        var relY = e.clientY - rect.top - rect.height / 2;
        btn.style.transform =
          'translate3d(' + (relX * strength).toFixed(2) + 'px, ' + (relY * strength).toFixed(2) + 'px, 0)';
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Deferred 3D & Motion Enhancement (Zero impact on LCP / TBT / CLS)
     ------------------------------------------------------------------------ */
  if (reducedMotion) {
    return;
  }

  var globeWrap = document.getElementById('globe-visual-wrap');
  var globeHost = document.getElementById('globe-canvas-host');
  var stopsFrame = document.getElementById('stops-3d-frame');
  var stopsHost = document.getElementById('stops-3d-canvas-host');
  var webglSupported = hasWebGL();
  var liteMode = isLowPowerOrMobile();
  var globeLoaded = false;
  var stopsLoaded = false;
  var motionLoaded = false;

  function bootGlobe3D() {
    if (globeLoaded || !globeHost || !globeWrap || !webglSupported) return;
    globeLoaded = true;
    import('/assets/js/globe-3d.js?v=3')
      .then(function (mod) {
        globeApi = mod.mountAtlanticGlobe(globeHost, { lite: liteMode });
        globeApi.setDestination(activeCountryIndex);
        globeWrap.classList.add('is-webgl-ready');
      })
      .catch(function () {
        /* SVG fallback remains visible cleanly */
      });
  }

  function bootStops3D() {
    if (stopsLoaded || !stopsHost || !stopsFrame || !webglSupported) return;
    // Only mount sticky 3D object showcase when desktop sticky pane is visible
    if (window.innerWidth < 960) return;
    stopsLoaded = true;
    import('/assets/js/stops-3d.js?v=3')
      .then(function (mod) {
        stopsApi = mod.mountStopsShowcase(stopsHost, {
          lite: liteMode,
          onReady: function () {
            stopsFrame.classList.add('is-webgl-ready');
          }
        });
        stopsApi.setStop(activeStopIndex);
      })
      .catch(function () {
        /* SVG fallback remains visible cleanly */
      });
  }

  function bootMotionLibraries() {
    if (motionLoaded) return;
    motionLoaded = true;

    var tasks = [
      loadScript('/assets/js/vendor/gsap.min.js'),
      loadScript('/assets/js/vendor/ScrollTrigger.min.js')
    ];

    // Load Lenis smooth scroll on desktop fine-pointer devices only
    var useLenis = finePointer && window.innerWidth >= 960;
    if (useLenis) {
      tasks.push(loadScript('/assets/js/vendor/lenis.min.js'));
    }

    Promise.all(tasks)
      .then(function () {
        if (!window.gsap || !window.ScrollTrigger) return;
        var gsap = window.gsap;
        var ScrollTrigger = window.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        // Smooth scroll via Lenis synced to GSAP
        if (useLenis && window.Lenis) {
          var lenis = new window.Lenis({
            duration: 1.05,
            easing: function (t) {
              return Math.min(1, 1.001 - Math.pow(2, -10 * t));
            },
            smoothWheel: true
          });
          lenis.on('scroll', ScrollTrigger.update);
          gsap.ticker.add(function (time) {
            lenis.raf(time * 1000);
          });
          gsap.ticker.lagSmoothing(0);
        }

        // Passport stamps: crisp stamp-down impact on arrival (keeps full contrast at all times)
        document.querySelectorAll('[data-passport-stamp]').forEach(function (stamp) {
          gsap.fromTo(
            stamp,
            { scale: 1.48, rotate: -15 },
            {
              scale: 1,
              rotate: -5,
              duration: 0.55,
              ease: 'back.out(1.7)',
              scrollTrigger: {
                trigger: stamp,
                start: 'top 86%',
                once: true
              }
            }
          );
        });

        // Counting factual metrics
        document.querySelectorAll('[data-count-to]').forEach(function (el) {
          var target = parseInt(el.getAttribute('data-count-to'), 10);
          if (isNaN(target)) return;
          var counter = { val: 0 };
          ScrollTrigger.create({
            trigger: el,
            start: 'top 90%',
            once: true,
            onEnter: function () {
              gsap.to(counter, {
                val: target,
                duration: 1.15,
                ease: 'power2.out',
                onUpdate: function () {
                  el.textContent = String(Math.round(counter.val));
                }
              });
            }
          });
        });

        // Subtle transform-only editorial lift on cards (preserves 100% WCAG contrast at scroll=0)
        document.querySelectorAll('[data-reveal]').forEach(function (el) {
          gsap.fromTo(
            el,
            { y: 24 },
            {
              y: 0,
              duration: 0.65,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                once: true
              }
            }
          );
        });
      })
      .catch(function () {
        /* Content already visible in HTML */
      });
  }

  /* Schedule deferred loading cleanly after initial paint so Lighthouse stays >= 95 */
  function scheduleEnhancements() {
    // 1. Stops 3D always deferred strictly until section approaches viewport
    if (stopsFrame && webglSupported && 'IntersectionObserver' in window) {
      var stopsLoadObserver = new IntersectionObserver(
        function (entries) {
          if (entries[0] && entries[0].isIntersecting) {
            stopsLoadObserver.disconnect();
            bootStops3D();
          }
        },
        { rootMargin: '240px 0px' }
      );
      stopsLoadObserver.observe(stopsFrame);
    }

    // 2. On mobile / low-power: keep initial load lightning-fast (SVG globe visible at 0ms),
    //    boot lightweight 3D + GSAP on first user interaction!
    if (liteMode) {
      var onFirstInteraction = function () {
        window.removeEventListener('scroll', onFirstInteraction);
        window.removeEventListener('pointerdown', onFirstInteraction);
        window.removeEventListener('keydown', onFirstInteraction);
        bootMotionLibraries();
        if (globeWrap && webglSupported) {
          bootGlobe3D();
        }
      };
      window.addEventListener('scroll', onFirstInteraction, { passive: true, once: true });
      window.addEventListener('pointerdown', onFirstInteraction, { passive: true, once: true });
      window.addEventListener('keydown', onFirstInteraction, { passive: true, once: true });
      return;
    }

    // 3. On desktop: observe hero visibility & boot after load + idle so FCP/LCP are instant
    var startDesktop = function () {
      bootMotionLibraries();
      if (globeWrap && webglSupported && 'IntersectionObserver' in window) {
        var globeLoadObserver = new IntersectionObserver(
          function (entries) {
            if (entries[0] && entries[0].isIntersecting) {
              globeLoadObserver.disconnect();
              bootGlobe3D();
            }
          },
          { rootMargin: '100px 0px' }
        );
        globeLoadObserver.observe(globeWrap);
      }
    };

    if (document.readyState === 'complete') {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(startDesktop, { timeout: 900 });
      } else {
        window.setTimeout(startDesktop, 180);
      }
    } else {
      window.addEventListener(
        'load',
        function () {
          if ('requestIdleCallback' in window) {
            window.requestIdleCallback(startDesktop, { timeout: 900 });
          } else {
            window.setTimeout(startDesktop, 180);
          }
        },
        { once: true }
      );
    }
  }

  scheduleEnhancements();
})();
