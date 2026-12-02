/* Aquí América — Demo de propuesta de rediseño
   Vanilla JS: mobile navigation, homepage envelope intro skip/completion,
   privacy-first cookie banner (default reject non-essential, zero trackers),
   and accessible contact form validation. */

(function () {
  'use strict';

  /* 1. Mobile navigation toggle */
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

  /* 2. Homepage envelope intro animation (only present on /) */
  var envelopeStage = document.querySelector('[data-envelope-stage]');
  if (envelopeStage) {
    var skipBtn = envelopeStage.querySelector('[data-skip-envelope]');
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var alreadySeen = false;

    try {
      alreadySeen = window.sessionStorage.getItem('aa_intro_seen') === '1';
    } catch (e) {
      alreadySeen = false;
    }

    var finishEnvelope = function () {
      envelopeStage.classList.remove('is-animating');
      envelopeStage.classList.add('is-done');
      try {
        window.sessionStorage.setItem('aa_intro_seen', '1');
      } catch (e) {
        /* Storage disabled */
      }
    };

    if (reducedMotion || alreadySeen) {
      finishEnvelope();
    } else {
      envelopeStage.classList.add('is-animating');
      var introTimer = window.setTimeout(finishEnvelope, 1100);

      if (skipBtn) {
        skipBtn.addEventListener('click', function () {
          window.clearTimeout(introTimer);
          finishEnvelope();
          var heading = envelopeStage.querySelector('h1');
          if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus();
          }
        });
      }
    }
  }

  /* 3. Cookie banner (rejects non-essential by default, zero tracking scripts) */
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
      statusEl.textContent = 'Estado actual: aceptadas (esta demo no instala scripts de seguimiento ni publicidad).';
    } else {
      statusEl.textContent = 'Estado actual: solo técnicas esenciales (no esenciales rechazadas por defecto).';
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

    var reopenButtons = document.querySelectorAll('[data-open-cookies]');
    reopenButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        cookieBanner.hidden = false;
        if (rejectBtn) {
          rejectBtn.focus();
        }
      });
    });
  }

  /* 4. Contact form accessible validation (static demo notice) */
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
})();
