// Davide Lamagna: shared theme switch, header and footer for the project sites.
//
// Add ONE line to the <head> of a project page (synchronous, so the saved theme is applied before first paint):
//   <script src="https://dlamagna.github.io/assets/js/chrome.js" data-project="AgenTraffic"></script>
// Optional attributes: data-project-url="/agentraffic/", data-header="off", data-footer="off",
// data-wrap="full" (header and footer span the page, with 24px sides, to line up with a full-width layout),
// data-merge-into="header.site-header, header.header" (CSS selector of the project's own banner: the shared
// "~/Davide Lamagna / Project" and the dark-mode switch go INTO it, so the page has one banner, not two).
// The only link to the home page is the name; there are no other home links in the header.
//
// What it does:
//   1. Loads theme.css and chrome.css from this site, so the colours and fonts always match.
//   2. Applies the visitor's saved theme (localStorage "theme", the same key the home page uses).
//   3. Inserts the shared header (name, links home, light/dark toggle) at the top of <body> and the footer at the end.
//   4. Keeps the old per-project keys in step so a project's own code still sees the right theme.
(function () {
  'use strict';
  var script = document.currentScript;
  if (!script) return;
  var ORIGIN = 'https://dlamagna.github.io';
  var BASE = script.src.replace(/assets\/js\/chrome\.js.*$/, '') || ORIGIN + '/';
  var root = document.documentElement;
  var LEGACY_KEYS = ['agentraffic-theme', 'edge-healer-theme', 'margin-theme', 'climbing-theme'];

  // The shared "theme" key wins; a choice saved earlier under a project's own key is picked up once.
  function read() {
    try {
      var v = localStorage.getItem('theme');
      if (v) return v;
      for (var i = 0; i < LEGACY_KEYS.length; i++) {
        var l = localStorage.getItem(LEGACY_KEYS[i]);
        if (l === 'dark') return 'dark';
      }
    } catch (e) {}
    return null;
  }
  function write(v) { try { localStorage.setItem('theme', v); } catch (e) { /* storage blocked: lasts for this page only */ } }
  function sync(dark) {
    LEGACY_KEYS.forEach(function (k) { try { localStorage.setItem(k, dark ? 'dark' : 'light'); } catch (e) {} });
  }
  function apply(dark) {
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    root.style.colorScheme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0d1117' : '#ffffff');
    sync(dark);
    var theme = dark ? 'dark' : 'light';
    // detail has both shapes: {dark} for new code, {theme, preference} as the project sites' own scripts expect.
    try { window.dispatchEvent(new CustomEvent('themechange', { detail: { dark: dark, theme: theme, preference: theme } })); } catch (e) {}
  }

  // 1. Stylesheets (added in the head, ahead of the project's own CSS where possible).
  function css(name) {
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = BASE + 'assets/css/' + name;
    var first = document.head.querySelector('link[rel="stylesheet"], style');
    document.head.insertBefore(l, first);
  }
  css('chrome.css'); css('theme.css');

  // 2. Saved theme, applied now. Light unless the visitor chose dark on any of these sites.
  var dark = read() === 'dark';
  root.setAttribute('data-theme-shared', 'on');
  apply(dark);

  // 3. Header and footer, once the body exists.
  function h(tag, attrs, html) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (html) el.innerHTML = html;
    return el;
  }
  function build() {
    var project = script.getAttribute('data-project') || '';
    var projectUrl = script.getAttribute('data-project-url') || '';
    var path = location.pathname;
    var full = script.getAttribute('data-wrap') === 'full';

    if (script.getAttribute('data-header') !== 'off' && !document.querySelector('.dl-header, .dl-merged')) {
      var brandHtml =
        '<a class="dl-header__name" href="' + ORIGIN + '/">Davide Lamagna</a>' +
        (project ? '<a class="dl-header__project" href="' + (projectUrl || path) + '">' + project + '</a>' : '');
      var btn = h('button', { 'class': 'dl-toggle', type: 'button', 'aria-label': 'Dark mode', 'aria-pressed': String(dark) },
        '<svg class="dl-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
        '<svg class="dl-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>');
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') !== 'dark';
        apply(next); write(next ? 'dark' : 'light');
        btn.setAttribute('aria-pressed', next ? 'true' : 'false');
      });
      var mergeSel = script.getAttribute('data-merge-into');
      var host = null;
      try { host = mergeSel ? document.querySelector(mergeSel) : null; } catch (e) { host = null; }
      if (host) {
        // One banner: the project's own, with the shared name and switch inside it.
        host.classList.add('dl-merged');
        var brand = h('div', { 'class': 'dl-header__brand' }, brandHtml);
        host.insertBefore(brand, host.firstChild);
        Array.prototype.forEach.call(host.children, function (c) {
          if (c === brand) return;
          var own = c.classList.contains('brand') ||
            (/^H1$/.test(c.tagName) && project && c.textContent.trim().toLowerCase() === project.toLowerCase());
          if (own) c.classList.add('dl-hide');
        });
        (host.querySelector('.header-end, .page-links') || host).appendChild(btn);
      } else {
        // No project banner on this page: a slim shared bar with just the name and the switch.
        var header = h('header', { 'class': 'dl-header' },
          '<div class="dl-wrap dl-header__inner"><div class="dl-header__brand">' + brandHtml + '</div><div class="dl-header__end"></div></div>');
        header.querySelector('.dl-header__end').appendChild(btn);
        if (full) header.classList.add('dl-full');
        document.body.insertBefore(header, document.body.firstChild);
      }
    }

    if (script.getAttribute('data-footer') !== 'off' && !document.querySelector('.dl-footer')) {
      var footer = h('footer', { 'class': 'dl-footer' },
        '<div class="dl-wrap">' +
          '<ul class="dl-footer__links">' +
            '<li><a href="mailto:davidelamagna17@gmail.com">Email</a></li>' +
            '<li><a href="https://www.linkedin.com/in/davide-lamagna-6ab91a193">LinkedIn</a></li>' +
            '<li><a href="https://github.com/dlamagna">GitHub</a></li>' +
            '<li><a href="https://scholar.google.com/citations?user=ZOqRIXUAAAAJ&amp;hl=en&amp;oi=sra" target="_blank" rel="noopener">Google Scholar</a></li>' +
          '</ul>' +
          '<p class="dl-footer__small">© 2026 Davide Lamagna · Barcelona</p>' +
        '</div>');
      if (full) footer.classList.add('dl-full');
      document.body.appendChild(footer);
    }
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);

  // Follow a theme change made in another tab or on another of these sites.
  window.addEventListener('storage', function (e) {
    if (e.key === 'theme') {
      var d = e.newValue === 'dark'; apply(d);
      var b = document.querySelector('.dl-toggle'); if (b) b.setAttribute('aria-pressed', d ? 'true' : 'false');
    }
  });
})();
