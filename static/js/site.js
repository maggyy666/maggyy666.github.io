(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----- Background: a faint dot grid with a slow ripple -----
       Each dot gets slightly darker and larger as two slow waves pass over it. */
    (function background() {
        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext && canvas.getContext('2d');
        if (!ctx) return;

        canvas.className = 'backdrop';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(canvas, document.body.firstChild);

        var SPACING = 28;       // px between dots
        var BASE_ALPHA = 0.05;  // resting dot
        var PEAK_ALPHA = 0.13;  // added at the crest of a wave
        var FRAME_MS = 1000 / 30;
        var width = 0;
        var height = 0;
        var lastFrame = 0;
        var frameId = 0;

        function resize() {
            var ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            render(lastFrame);
        }

        function render(time) {
            var t = time / 1000;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = '#111111';
            for (var y = SPACING / 2; y < height; y += SPACING) {
                for (var x = SPACING / 2; x < width; x += SPACING) {
                    var wave = Math.sin(x * 0.011 + y * 0.007 + t * 0.55) +
                               Math.sin(x * 0.006 - y * 0.012 + t * 0.35);
                    var crest = (wave + 2) / 4;
                    crest = crest * crest * crest;
                    var radius = 0.9 + crest * 0.8;
                    ctx.globalAlpha = BASE_ALPHA + PEAK_ALPHA * crest;
                    ctx.beginPath();
                    ctx.arc(x, y, radius, 0, 6.2832);
                    ctx.fill();
                }
            }
        }

        function loop(time) {
            frameId = window.requestAnimationFrame(loop);
            if (time - lastFrame < FRAME_MS) return;
            lastFrame = time;
            render(time);
        }

        function start() {
            if (!frameId && !reduceMotion && !document.hidden) frameId = window.requestAnimationFrame(loop);
        }

        function stop() {
            window.cancelAnimationFrame(frameId);
            frameId = 0;
        }

        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stop(); else start();
        });

        resize();
        start();
    })();

    if (!('IntersectionObserver' in window)) {
        root.classList.remove('js');
        return;
    }

    /* ----- Reveal on scroll -----
       Targets start hidden via CSS (.js …:not(.is-in):not(.reveal-done)).
       Each selector gets a small per-row stagger. */
    var groups = [
        { selector: '.section > h2', step: 0, perRow: 1 },
        { selector: '.pillars > li', step: 110, perRow: 4 },
        { selector: '.stack > li', step: 50, perRow: 5 },
        { selector: '.cards', step: 0, perRow: 1 },
        { selector: '.roadmap > li', step: 160, perRow: 4 },
        { selector: '.projects > li', step: 120, perRow: 2 }
    ];

    function finish(el) {
        el.classList.add('reveal-done');
        el.classList.remove('is-in');
        el.style.removeProperty('--reveal-delay');
    }

    if (reduceMotion) {
        root.classList.remove('js');
    } else {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var el = entry.target;
                revealObserver.unobserve(el);
                el.classList.add('is-in');
                var delay = parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0;
                window.setTimeout(function () { finish(el); }, delay + 1400);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

        document.querySelectorAll('.cards .entry').forEach(function (entry, index) {
            entry.style.setProperty('--entry-delay', index * 90 + 'ms');
        });

        groups.forEach(function (group) {
            document.querySelectorAll(group.selector).forEach(function (el, index) {
                el.style.setProperty('--reveal-delay', (index % group.perRow) * group.step + 'ms');
                revealObserver.observe(el);
            });
        });
    }

    /* ----- Highlight the current section in the navbar -----
       The current section is the last one whose top edge has passed
       just below the sticky header. */
    var spyOffset = 140;
    var sections = [];
    document.querySelectorAll('.site-nav a[href^="#"]').forEach(function (link) {
        var section = document.getElementById(link.getAttribute('href').slice(1));
        if (section) sections.push({ section: section, link: link });
    });

    var ticking = false;
    function updateActiveLink() {
        ticking = false;
        var current = null;
        sections.forEach(function (item) {
            if (item.section.getBoundingClientRect().top <= spyOffset) current = item;
        });
        sections.forEach(function (item) {
            item.link.classList.toggle('is-active', item === current);
        });
    }

    function requestUpdate() {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateActiveLink);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    updateActiveLink();
})();
