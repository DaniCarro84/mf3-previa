/*!
 * MF3 Consent Banner — RGPD / LSSI / Consent Mode v2
 * Carga GTM solo si el usuario acepta cookies.
 */
(function () {
    window.mf3ConsentActive = true;
    var cookiePolicy = new URL('../politica-de-cookies/index.html', document.currentScript.src).href;
    var STORAGE_KEY = 'mf3_consent_v1';
    var GTM_ID = 'GTM-T9R45HB';

    // Consent Mode v2: por defecto denegamos hasta que el usuario decida.
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;
    gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
        functionality_storage: 'granted',
        security_storage: 'granted',
        wait_for_update: 500
    });

    function loadGTM() {
        if (location.protocol !== 'https:' || !/^(?:www\.)?mf3\.es$/i.test(location.hostname)) return;
        if (window.__mf3_gtm_loaded) return;
        window.__mf3_gtm_loaded = true;
        (function (w, d, s, l, i) {
            w[l] = w[l] || [];
            w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
            var f = d.getElementsByTagName(s)[0],
                j = d.createElement(s),
                dl = l != 'dataLayer' ? '&l=' + l : '';
            j.async = true;
            j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
            f.parentNode.insertBefore(j, f);
        })(window, document, 'script', 'dataLayer', GTM_ID);
    }

    function applyConsent(state) {
        if (state === 'accepted') {
            gtag('consent', 'update', {
                ad_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted',
                analytics_storage: 'granted'
            });
            loadGTM();
        } else {
            gtag('consent', 'update', {
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied',
                analytics_storage: 'denied'
            });
        }
    }

    function saveConsent(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: state, ts: Date.now() }));
        } catch (e) { /* ignore */ }
    }

    function readConsent() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            return JSON.parse(raw).state || null;
        } catch (e) { return null; }
    }

    function injectStyles() {
        if (document.getElementById('mf3-consent-style')) return;
        var css = '' +
            '#mf3-consent{position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#1a1a1a;color:#fff;padding:18px 20px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 -4px 18px rgba(0,0,0,.2)}' +
            '#mf3-consent .mf3-consent-inner{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}' +
            '#mf3-consent p{margin:0;flex:1 1 320px}' +
            '#mf3-consent a{color:#fff;text-decoration:underline}' +
            '#mf3-consent .mf3-consent-actions{display:flex;gap:10px;flex-wrap:wrap}' +
            '#mf3-consent button{cursor:pointer;border:0;padding:10px 18px;font-size:14px;font-weight:600;border-radius:3px}' +
            '#mf3-consent .mf3-accept{background:#c8a44d;color:#1a1a1a}' +
            '#mf3-consent .mf3-reject{background:transparent;color:#fff;border:1px solid #fff}' +
            '#mf3-consent button:focus{outline:2px solid #fff;outline-offset:2px}';
        var style = document.createElement('style');
        style.id = 'mf3-consent-style';
        style.appendChild(document.createTextNode(css));
        document.head.appendChild(style);
    }

    function showBanner() {
        injectStyles();
        var wrap = document.createElement('div');
        wrap.id = 'mf3-consent';
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-live', 'polite');
        wrap.setAttribute('aria-label', 'Aviso de cookies');
        wrap.innerHTML = '' +
            '<div class="mf3-consent-inner">' +
            '<p>Usamos cookies propias y de terceros (Google) para analizar el uso de la web. Puedes aceptarlas, rechazarlas o consultar nuestra <a href="/politica-de-cookies/">Pol&iacute;tica de Cookies</a>.</p>' +
            '<div class="mf3-consent-actions">' +
            '<button type="button" class="mf3-reject">Rechazar</button>' +
            '<button type="button" class="mf3-accept">Aceptar</button>' +
            '</div>' +
            '</div>';
        wrap.querySelector('a').href = cookiePolicy;
        document.body.appendChild(wrap);

        wrap.querySelector('.mf3-accept').addEventListener('click', function () {
            saveConsent('accepted');
            applyConsent('accepted');
            wrap.parentNode.removeChild(wrap);
        });
        wrap.querySelector('.mf3-reject').addEventListener('click', function () {
            saveConsent('rejected');
            applyConsent('rejected');
            wrap.parentNode.removeChild(wrap);
        });
    }

    function init() {
        var stored = readConsent();
        if (stored === 'accepted') {
            applyConsent('accepted');
            return;
        }
        if (stored === 'rejected') {
            applyConsent('rejected');
            return;
        }
        if (document.body) {
            showBanner();
        } else {
            document.addEventListener('DOMContentLoaded', showBanner);
        }
    }

    // Expuesto para enlace "cambiar preferencias" en pol&iacute;tica de cookies.
    window.mf3Consent = {
        reset: function () {
            try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
            location.reload();
        }
    };

    init();
})();
