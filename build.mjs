// Статична збірка лендингу: node build.mjs → dist/. Без залежностей (ADR-043).
import { mkdir, writeFile, copyFile, rm } from "node:fs/promises";
import { config, langs } from "./content.mjs";
const site = (process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || "http://localhost:3000").replace(/\/$/, "");

const codes = Object.keys(langs);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ext = 'target="_blank" rel="noopener noreferrer"';

const alternates = [
  ...codes.map((c) => `<link rel="alternate" hreflang="${langs[c].locale}" href="${site}/${c}/">`),
  `<link rel="alternate" hreflang="x-default" href="${site}/">`,
].join("\n  ");

const analytics = config.umami.websiteId
  ? `<script defer src="${config.umami.script}" data-website-id="${config.umami.websiteId}"></script>`
  : "";

const head = (title, description, canonical, meta = {}) => `<!doctype html>
<html lang="${canonical.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${meta.keywords?.length ? `<meta name="keywords" content="${esc(meta.keywords.join(", "))}">` : ""}
  <meta name="theme-color" content="#f6faf6">
  <link rel="canonical" href="${canonical.url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Lingomot">
  <meta property="og:locale" content="${meta.ogLocale || "en_US"}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical.url}">
  <meta property="og:image" content="${site}/${meta.ogImage || "og/lingomot-en.png"}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(meta.ogImageAlt || "Lingomot vocabulary flashcards")}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${site}/${meta.ogImage || "og/lingomot-en.png"}">
  <meta name="twitter:image:alt" content="${esc(meta.ogImageAlt || "Lingomot vocabulary flashcards")}">
  ${alternates}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  ${analytics}
</head>`;

const switcher = (current, t) => `<nav class="langs" aria-label="${t.langLabel}">${codes
  .map((c) => c === current
    ? `<span aria-current="true">${langs[c].name}</span>`
    : `<a href="/${c}/" hreflang="${langs[c].locale}" lang="${langs[c].locale}">${langs[c].name}</a>`)
  .join("")}</nav>`;

const logo = `<a class="logo" href="/" aria-label="Lingomot"><span class="tile" aria-hidden="true">L</span>Lingomot<span class="logo-period">.</span></a>`;
const languageMemory = `<script>
  document.querySelectorAll('.langs a[hreflang]').forEach((link) => {
    link.addEventListener('click', () => {
      try { localStorage.setItem('lingomot-language', link.getAttribute('hreflang').split('-')[0]); } catch {}
    });
  });
</script>`;

function page(code) {
  const t = langs[code];
  const tpl = config.templates[code];
  const support = [
    `<a class="btn secondary" href="${config.koFiUrl}" ${ext}>${t.koFiCta}</a>`,
    t.monobankCta ? `<a class="btn secondary" href="${config.monobankUrl}" ${ext}>${t.monobankCta}</a>` : "",
  ].join("");
  return `${head(t.title, t.description, { lang: t.locale, url: `${site}/${code}/` }, {
    keywords: t.keywords,
    ogLocale: { uk: "uk_UA", en: "en_US", pl: "pl_PL" }[code],
    ogImage: `og/lingomot-${code}.png`,
    ogImageAlt: t.ogImageAlt,
  })}
<body>
<header class="bar"><div class="wrap bar-in">${logo}${switcher(code, t)}</div></header>
<main id="main">
  <section class="hero wrap">
    <div class="hero-copy"><p class="eyebrow"><span class="eyebrow-dot"></span>${t.eyebrow}</p><h1>${t.h1}</h1>
      <p class="lead">${t.lead}</p><div class="hero-actions"><a class="btn primary" href="${config.appUrl}?lang=${code}" data-umami-event="open-app">${t.cta}<span aria-hidden="true">↗</span></a><a class="btn text-link" href="#how">${t.secondaryCta}<span aria-hidden="true">↓</span></a></div></div>
    <div class="hero-visual" aria-hidden="true"><div class="visual-orbit orbit-a"></div><div class="visual-orbit orbit-b"></div><div class="floating-tag tag-left"><span class="tag-dot"></span>3 <span>${t.proof[0][1]}</span></div><article class="flashcard back-card"><span class="card-label">LINGOMOT</span><strong>serendipity</strong><span class="card-sub">/ˌser.ənˈdɪp.ə.ti/</span><span class="card-line"></span><span class="card-answer">${t.backAnswer}</span></article><article class="flashcard front-card"><span class="card-label">${t.previewLabel}</span><strong>${t.previewWord}</strong><span class="card-sub">${t.previewPronunciation}</span><span class="card-line"></span><span class="card-hint">${t.previewHint}</span></article><span class="floating-tag tag-right"><span class="tag-check">✓</span> ${t.previewAnswer}</span></div>
  </section>
  <div class="proof-strip wrap">${t.proof.map(([n, label], i) => `<div class="proof-item"><strong>${n}</strong><span>${label}</span></div>${i < t.proof.length - 1 ? '<span class="proof-divider" aria-hidden="true"></span>' : ''}`).join("")}</div>
  <section class="feature-section" id="features"><div class="wrap"><div class="section-intro"><p class="eyebrow">${t.featureEyebrow}</p><h2>${t.featuresTitle}</h2><p>${t.featuresLead}</p></div><div class="feature-layout"><ul class="feature-list">${t.features.map(([h, p], i) => `<li class="feature-card"><span class="feature-number">0${i + 1}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ul><aside class="paste-demo"><div class="demo-top"><span class="demo-dot"></span><span class="demo-dot"></span><span class="demo-dot"></span><span class="demo-label">${t.pasteLabel}</span></div><div class="demo-lines">${t.pasteRows.map((line, i) => `<div class="demo-line"><span class="line-number">0${i + 1}</span><span>${line}</span></div>`).join("")}</div><div class="demo-result"><span class="demo-success">✓</span><span><strong>4</strong> <span>${t.readyLabel}</span></span><span class="demo-arrow">→</span></div></aside></div></div></section>
  <section class="how-section wrap" id="how"><div class="section-intro"><p class="eyebrow">${t.processEyebrow}</p><h2>${t.howTitle}</h2></div><ol class="steps">${t.steps.map(([h, p], i) => `<li class="step"><span class="step-index">0${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol></section>
  <section class="privacy-section"><div class="wrap privacy-inner"><div class="privacy-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 7h6M9 11h6M9 15h3"/></svg></div><div><p class="eyebrow">${t.privacyEyebrow}</p><h2>${t.privacyTitle}</h2><p>${t.privacyText}</p></div></div></section>
  ${tpl ? `<section class="template-section wrap"><div><p class="eyebrow">${t.templateEyebrow}</p><h2>${t.templateTitle}</h2><p>${t.templateText}</p></div><a class="btn secondary" href="https://docs.google.com/spreadsheets/d/${tpl}/copy" ${ext} data-umami-event="template-copy">${t.templateCta}<span aria-hidden="true">↗</span></a></section>` : ""}
  <section class="final-cta"><div class="wrap cta-inner"><div><p class="eyebrow">${t.ctaEyebrow}</p><h2>${t.supportTitle}</h2><p>${t.supportText}</p></div><div class="cta-actions"><a class="btn primary" href="${config.appUrl}?lang=${code}" data-umami-event="open-app">${t.supportCta}<span aria-hidden="true">↗</span></a>${support}</div></div></section>
</main>
<footer class="wrap foot"><span>${logo}</span><span>${t.footer}</span><span>© Lingomot</span></footer>
${languageMemory}
</body>
</html>
`;
}

const languageRedirect = `<script>
  (() => {
    const supported = ${JSON.stringify(codes)};
    const key = 'lingomot-language';
    let language = '';
    try { language = localStorage.getItem(key) || ''; } catch {}
    if (!supported.includes(language)) {
      const preferences = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
      for (const preference of preferences) {
        const base = preference.toLowerCase().split('-')[0];
        if (supported.includes(base)) { language = base; break; }
      }
    }
    if (!supported.includes(language)) language = 'en';
    try { localStorage.setItem(key, language); } catch {}
    location.replace('/' + language + '/');
  })();
</script>`;

const chooser = `${head("Lingomot", langs.en.description, { lang: "en", url: `${site}/` }, {
  keywords: langs.en.keywords,
  ogImage: "og/lingomot-en.png",
  ogImageAlt: langs.en.ogImageAlt,
})}
<body>
<header class="bar"><div class="wrap bar-in">${logo}</div></header>
<main id="main" class="wrap hero">
  <div><p class="eyebrow">LANGUAGE / МОВА / JĘZYK</p><h1>Lingomot</h1><p class="lead">Redirecting to your language… / Перехід до вашої мови… / Przekierowanie do Twojego języka…</p>
  <div class="row">${codes.map((c) => `<a class="btn secondary" href="/${c}/" hreflang="${langs[c].locale}" lang="${langs[c].locale}">${langs[c].name}</a>`).join("")}</div></div>
</main>
${languageRedirect}
</body>
</html>
`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${codes.map((c) => `<url><loc>${site}/${c}/</loc>${codes.map((o) => `<xhtml:link rel="alternate" hreflang="${langs[o].locale}" href="${site}/${o}/"/>`).join("")}<xhtml:link rel="alternate" hreflang="x-default" href="${site}/"/></url>`).join("\n")}
</urlset>
`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#08783a"/><text x="16" y="23" font-family="system-ui,sans-serif" font-size="20" font-weight="700" text-anchor="middle" fill="#fff">L</text></svg>
`;

await rm("dist", { recursive: true, force: true });
for (const c of codes) { await mkdir(`dist/${c}`, { recursive: true }); await writeFile(`dist/${c}/index.html`, page(c)); }
await writeFile("dist/index.html", chooser);
await writeFile("dist/sitemap.xml", sitemap);
await writeFile("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await writeFile("dist/favicon.svg", favicon);
await copyFile("style.css", "dist/style.css");
await mkdir("dist/og", { recursive: true });
for (const c of codes) await copyFile(`og/lingomot-${c}.png`, `dist/og/lingomot-${c}.png`);
console.log(`OK: ${codes.length} мови, ${site}`);
