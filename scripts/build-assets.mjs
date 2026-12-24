// Builds every SVG in ../assets from the sources in ./src.
// Run: node scripts/build-assets.mjs
// Each picture is made twice, for GitHub's light and dark themes.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = (f) => join(here, "src", f);
const out = (f) => join(here, "..", "assets", f);

const font = readFileSync(src("epilogue-latin.woff2")).toString("base64");
const FONT = `@font-face{font-family:E;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;

// Portfolio palette (abdul_cv/css/style.css), with dark-theme partners.
const THEMES = {
  light: {
    bg: "#F2F2F0", ink: "#0F0E14", muted: "#55535C", card: "#0F0E14", cardInk: "#F2F2F0",
    comment: "#8A8794", tone: "#24232E", ok: "#46D38A",
    stack: {
      wp: { c: "#5B43F0", field: "#E6E1FF", tint: "#A99BFF" },
      sh: { c: "#0A7F99", field: "#D5EFF5", tint: "#5CC8E0" },
      lv: { c: "#D9472A", field: "#FFE2D6", tint: "#FF8A6E" },
      cu: { c: "#0F0E14", field: "#E9E5DA", tint: "#F2F2F0" },
    },
  },
  dark: {
    bg: "#0D1117", ink: "#F2F2F0", muted: "#A7A5AE", card: "#1A1922", cardInk: "#F2F2F0",
    comment: "#8A8794", tone: "#2B2A36", ok: "#46D38A",
    stack: {
      wp: { c: "#A99BFF", field: "#211B47", tint: "#A99BFF" },
      sh: { c: "#5CC8E0", field: "#0C2C35", tint: "#5CC8E0" },
      lv: { c: "#FF8A6E", field: "#3A1A12", tint: "#FF8A6E" },
      cu: { c: "#F2F2F0", field: "#22212A", tint: "#F2F2F0" },
    },
  },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const svg = (w, h, title, body, css) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${FONT}
text:not([font-family]){font-family:E,system-ui,sans-serif}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>
`;

// Simple word wrap by character count (Epilogue averages ~0.5em per character).
function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max) { lines.push(line); line = word; }
    else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

/* ---------------- hero: name + the code card that types real work ---------------- */

const SNIPPETS = [
  {
    key: "wp", stack: "WordPress", file: "zee-security-sentinel.php",
    lines: [
      ["", "<?php"],
      ["c", "/**"],
      ["c", " * Plugin Name: Zee Security Sentinel"],
      ["c", " * Description: Firewall and login protection."],
      ["c", " */"],
      ["", "add_action('wp_login_failed', function ($user) {"],
      ["", "  $ip   = $_SERVER['REMOTE_ADDR'];"],
      ["s", "  $hits = (int) get_transient(\"zss_$ip\") + 1;"],
      ["s", "  set_transient(\"zss_$ip\", $hits, HOUR_IN_SECONDS);"],
      ["", "});"],
    ],
  },
  {
    key: "sh", stack: "Shopify", file: "sections/main-product.liquid",
    lines: [
      ["", "{%- liquid"],
      ["c", "  # Merlin Catering, price on application"],
      ["s", "  assign poa = product.metafields.custom.poa"],
      ["", "-%}"],
      ["", "{%- if poa -%}"],
      ["s", "  {%- render 'enquire-button', product: product -%}"],
      ["", "{%- else -%}"],
      ["s", "  {{ product.price | money }}"],
      ["", "{%- endif -%}"],
    ],
  },
  {
    key: "lv", stack: "Laravel", file: "routes/web.php",
    lines: [
      ["c", "// States Credentialing CRM"],
      ["", "Route::middleware(['auth', 'verified'])"],
      ["", "  ->group(function () {"],
      ["c", "    // NPI Registry lookup pre-fills forms"],
      ["", "    Route::get('npi/{npi}', NpiController::class)"],
      ["s", "      ->middleware('throttle:30,1');"],
      ["c", "    // Abby, the in-app AI assistant"],
      ["", "    Route::post('assistant/ask',"],
      ["s", "      [AssistantController::class, 'ask']);"],
      ["", "  });"],
    ],
  },
  {
    key: "cu", stack: "Electron", file: "alphamerge.js",
    lines: [
      ["c", "// Alpha Merge Downloader, my Windows app"],
      ["", "class AlphaMerge extends EventEmitter {"],
      ["", "  constructor(settings) {"],
      ["", "    super();"],
      ["", "    this.settings = settings;"],
      ["c", "    // address -> adapter state"],
      ["s", "    this.adapters = new Map();"],
      ["", "  }"],
      ["", "}"],
    ],
  },
];

function hero(t) {
  const W = 1280, H = 580;
  const SLOT = 10, LOOP = SNIPPETS.length * SLOT; // seconds: each snippet owns 10s of the loop
  const pct = (s) => ((s / LOOP) * 100).toFixed(3) + "%";
  const card = { x: 668, y: 48, w: 564, h: 484 };
  const CH = 9.6, LH = 31, FS = 16; // monospace advance, line height, size
  const codeX = card.x + 32, codeY = card.y + 112;
  let css = "", body = "";

  // name and statement
  body += `<rect width="${W}" height="${H}" fill="${t.bg}"/>`;
  const rand = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
  const hues = ["wp", "sh", "lv"].map((k) => t.stack[k].c);
  [0, 1, 2].forEach((g) => {
    const dots = Array.from({ length: 18 }, () => [rand() * 1280, rand() * H])
      .filter(([x, y]) => x > 640 || y < 300); // keep the small text clear
    let net = "";
    dots.forEach(([x, y], i) => {
      dots.slice(i + 1).forEach(([a, b]) => {
        const d = Math.hypot(a - x, b - y);
        if (d < 260) net += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}L${a.toFixed(0)} ${b.toFixed(0)}" stroke="${hues[g]}" stroke-opacity="${(0.42 * (1 - d / 260) + 0.08).toFixed(2)}" stroke-width="1.5"/>`;
      });
      net += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.5 + rand() * 3).toFixed(1)}" fill="${hues[g]}" fill-opacity=".75"/>`;
    });
    body += `<g class="n${g}">${net}</g>`;
    css += `.n${g}{animation:n${g} ${16 + g * 5}s ease-in-out infinite alternate}@keyframes n${g}{from{transform:translate(${-26 + g * 20}px,${18 - g * 14}px)}to{transform:translate(${30 - g * 26}px,${-20 + g * 18}px)}}`;
  });
  body += `<g class="rise" style="animation-delay:.05s"><text x="48" y="146" font-size="146" font-weight="900" letter-spacing="-6" fill="${t.ink}">Abdul</text></g>`;
  body += `<g class="rise" style="animation-delay:.15s"><text x="48" y="276" font-size="146" font-weight="900" letter-spacing="-6" fill="${t.ink}">Muqeet</text></g>`;
  body += `<g class="rise" style="animation-delay:.3s"><text x="52" y="358" font-size="25" font-weight="700" fill="${t.ink}">WordPress, Shopify and Laravel developer.</text>`;
  body += `<text x="52" y="392" font-size="21" fill="${t.ink}">Sites, stores, CRMs, plugins and apps for clients</text>`;
  body += `<text x="52" y="420" font-size="21" fill="${t.ink}">in the UK, the US, Canada, the UAE and beyond.</text></g>`;
  const stats = [["7+", "years building"], ["300+", "stores and sites"], ["50", "projects"], ["5.0", "Fiverr rating"]];
  stats.forEach(([n, l], i) => {
    const x = 52 + i * 150;
    body += `<g class="rise" style="animation-delay:${0.45 + i * 0.08}s"><text x="${x}" y="490" font-size="44" font-weight="900" letter-spacing="-1.5" fill="${t.ink}">${n}</text>`;
    body += `<text x="${x + 2}" y="518" font-size="16" fill="${t.muted}">${l}</text></g>`;
  });

  // code card
  body += `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" fill="${t.card}"/>`;
  body += `<clipPath id="cc"><rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}"/></clipPath><g clip-path="url(#cc)">`;

  SNIPPETS.forEach((sn, k) => {
    const s = t.stack[sn.key];
    const t0 = k * SLOT, tEnd = t0 + SLOT - 0.4;
    // visibility of the whole snippet
    css += `@keyframes v${k}{0%{opacity:${k === 0 ? 1 : 0}}${k ? `${pct(t0 - 0.01)}{opacity:0}${pct(t0)}{opacity:1}` : ""}${pct(tEnd)}{opacity:1}${pct(tEnd + 0.4)}{opacity:0}100%{opacity:0}}`;
    css += `.v${k}{animation:v${k} ${LOOP}s linear infinite both}`;
    body += `<g class="v${k}"${k ? ' opacity="0"' : ""}>`;
    body += `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="10" fill="${s.tint}"/>`;
    body += `<text x="${card.x + 32}" y="${card.y + 58}" font-size="18" font-weight="700" fill="${s.tint}">${sn.stack}</text>`;
    body += `<text x="${card.x + 32 + sn.stack.length * 11 + 14}" y="${card.y + 58}" font-size="16" font-family="${MONO}" fill="${t.comment}">${esc(sn.file)}</text>`;

    let clock = t0 + 0.5;
    sn.lines.forEach(([kind, code], i) => {
      const y = codeY + i * LH;
      const fill = kind === "c" ? t.comment : kind === "s" ? s.tint : t.cardInk;
      body += `<text x="${codeX}" y="${y}" font-size="${FS}" font-family="${MONO}" xml:space="preserve" fill="${fill}">${esc(code)}</text>`;
      const n = Math.max(code.length, 1);
      const dist = Math.ceil(n * CH) + 6;
      const dur = 0.12 + n * 0.012;
      const a = clock, b = clock + dur;
      clock = b + 0.08;
      const id = `t${k}_${i}`;
      // a cover in the card's colour slides right in character steps, with the caret riding its edge
      css += `@keyframes ${id}{0%{transform:translateX(0)}${pct(a)}{transform:translateX(0);animation-timing-function:steps(${n})}${pct(b)}{transform:translateX(${dist}px)}100%{transform:translateX(${dist}px)}}`;
      const last = i === sn.lines.length - 1;
      css += `@keyframes c${id}{0%,${pct(a - 0.01)}{opacity:0}${pct(a)}{opacity:1}${pct(last ? tEnd : b + 0.05)}{opacity:1}${pct(last ? tEnd + 0.01 : b + 0.06)},100%{opacity:0}}`;
      css += `.${id}{animation:${id} ${LOOP}s linear infinite both}.c${id}{animation:c${id} ${LOOP}s linear infinite both}`;
      body += `<g class="${id}" style="transform:translateX(${dist}px)"><rect x="${codeX - 2}" y="${y - 22}" width="${card.w}" height="${LH}" fill="${t.card}"/>`;
      body += `<rect class="c${id}" opacity="0" x="${codeX - 2}" y="${y - 18}" width="9" height="22" fill="${s.tint}"/></g>`;
    });
    body += `</g>`;
  });
  body += `</g>`;

  css += `.rise{opacity:0;animation:rise .9s cubic-bezier(.16,1,.3,1) forwards}
@keyframes rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.rise{opacity:1}.v1,.v2,.v3{opacity:0}}`;
  return svg(W, H, "Abdul Muqeet, WordPress, Shopify and Laravel developer", body, css);
}

/* ---------------- what I build: one band per stack ---------------- */

const STACKS = [
  ["wp", "WordPress", "Custom themes and plugins, WooCommerce, Elementor, ACF and Gutenberg, built so a client can run the site without me.", "Built: Berlet Plastic Surgery, Zee Medical Billing, Open Road Access, VitalAxion."],
  ["sh", "Shopify", "Online Store 2.0 themes in Liquid, sections a merchant can edit, metafields, Shopify APIs and app integrations.", "Built: ShopGate Hub, The Tile Craft, Merlin Catering, Raza Beauty."],
  ["lv", "Laravel", "SaaS platforms, multi-tenant CRMs, client portals and REST APIs in Laravel and MySQL, with Inertia and React.", "Built: EBlink CRM, States Credentialing CRM, Salflows, Samnadhub."],
  ["cu", "Custom", "WordPress security and speed plugins, Windows apps, Chrome extensions, AI agents and API integrations.", "Built: Alpha Merge Downloader, Zee Security Sentinel, Speed Optimizer."],
];

function stacks(t) {
  const W = 1280, BAND = 168, GAP = 12, H = STACKS.length * (BAND + GAP) - GAP;
  let body = "", css = "";
  STACKS.forEach(([key, name, what, built], i) => {
    const s = t.stack[key];
    const y = i * (BAND + GAP);
    body += `<g class="band" style="animation-delay:${0.1 + i * 0.09}s">`;
    body += `<rect y="${y}" width="${W}" height="${BAND}" fill="${s.field}"/>`;
    body += `<text x="40" y="${y + 104}" font-size="64" font-weight="900" letter-spacing="-2.5" fill="${s.c}">${name}</text>`;
    const lines = wrap(what, 64);
    lines.forEach((l, j) => {
      body += `<text x="470" y="${y + 52 + j * 30}" font-size="21" fill="${t.ink}">${esc(l)}</text>`;
    });
    body += `<text x="470" y="${y + 60 + lines.length * 30}" font-size="18" font-weight="700" fill="${t.ink}">${esc(built)}</text>`;
    body += `</g>`;
  });
  css += `.band{opacity:0;animation:slidein .9s cubic-bezier(.16,1,.3,1) forwards}
@keyframes slidein{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.band{opacity:1}}`;
  return svg(W, H, "What I build: WordPress, Shopify, Laravel and custom software", body, css);
}

/* ---------------- infographics: developer and security panels ---------------- */

const PROMPT = "abdul@dev:~$";
const tint = (t, key) => (key === "ok" ? t.ok : t.stack[key].tint);
const POP = `@keyframes show{to{opacity:1}}
.blink{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{fill-opacity:0}}
@media (prefers-reduced-motion:reduce){.show{opacity:1!important}}`;

// Dark panel with a shell prompt and a blinking caret, shared by the infographics.
// The caret is a character in the same text run, so it follows the command whatever monospace font the viewer has.
function panel(t, W, H, command) {
  return `<rect width="${W}" height="${H}" fill="${t.card}"/>` +
    `<text x="40" y="58" font-size="17" font-family="${MONO}" xml:space="preserve" fill="${t.comment}">${PROMPT} <tspan fill="${t.cardInk}">${esc(command)}</tspan> <tspan class="blink" fill="${t.ok}">█</tspan></text>`;
}
const show = (delay) => `class="show" opacity="0" style="animation:show .3s ease-out ${delay.toFixed(2)}s forwards"`;

const SKILLS = [
  ["WordPress", 9, "Expert", "wp", "themes · plugins · WooCommerce · Elementor · ACF"],
  ["Shopify", 7, "Advanced", "sh", "Liquid · Online Store 2.0 · metafields · APIs"],
  ["Laravel", 7, "Advanced", "lv", "CRMs · multi-tenant SaaS · Inertia + React · REST"],
  ["Frontend", 9, "Expert", "wp", "HTML · CSS · JavaScript · Tailwind · GSAP"],
  ["Speed", 9, "Expert", "ok", "Core Web Vitals · LiteSpeed · WP Rocket · Cloudflare"],
  ["Security and upkeep", 9, "Expert", "ok", "hardening · malware cleanup · backups · migrations"],
  ["Technical SEO", 7, "Advanced", "sh", "schema · sitemaps · Rank Math · Search Console"],
  ["AI and automation", 7, "Advanced", "lv", "Claude · MCP servers · OpenAI · AI agents"],
];

function skills(t) {
  const W = 1280, ROW = 96, H = 120 + 4 * ROW + 8;
  let body = panel(t, W, H, "skills --depth");
  SKILLS.forEach(([name, level, word, key, tools], i) => {
    const x0 = i < 4 ? 40 : 680, y = 120 + (i % 4) * ROW, c = tint(t, key);
    body += `<text x="${x0}" y="${y + 22}" font-size="22" font-weight="700" fill="${t.cardInk}">${esc(name)}</text>`;
    body += `<text x="${x0 + 560}" y="${y + 22}" text-anchor="end" font-size="15" font-family="${MONO}" fill="${c}">${word}</text>`;
    for (let b = 0; b < 10; b++) {
      const x = x0 + b * 56;
      body += `<rect x="${x}" y="${y + 36}" width="51" height="14" fill="${t.tone}"/>`;
      if (b < level) body += `<rect ${show(0.3 + i * 0.12 + b * 0.05)} x="${x}" y="${y + 36}" width="51" height="14" fill="${c}"/>`;
    }
    body += `<text x="${x0}" y="${y + 76}" font-size="14" font-family="${MONO}" fill="${t.comment}">${esc(tools)}</text>`;
  });
  return svg(W, H, "Skill depth: WordPress, frontend, speed, security and upkeep at expert level; Shopify, Laravel, technical SEO and AI automation at advanced level", body, POP);
}

const NODES = [
  ["Visitor", ["browser or bot", "HTTPS only"]],
  ["Cloudflare", ["WAF and CDN", "SSL + HSTS", "bot fight mode"]],
  ["Firewall", ["Security Sentinel", "login rate limits", "IP blocklist"]],
  ["App", ["WordPress, Laravel", "nonces and roles", "sanitised input"]],
  ["Backups", ["daily, offsite", "tested restores"]],
];
const LOG = [
  ["12:04:31", "ALLOW", "GET ", "/collections/fridges", "", "200  48 ms"],
  ["12:04:32", "BLOCK", "POST", "/wp-login.php", "203.0.113.24", "brute force, 5 tries in 1 h"],
  ["12:04:33", "ALLOW", "GET ", "/api/npi/1234567890", "", "200  61 ms"],
  ["12:04:35", "BLOCK", "GET ", "/.env", "198.51.100.7", "sensitive file probe"],
];

function security(t) {
  const W = 1280, H = 540, LANE = 312, BAD = t.stack.lv.tint;
  let body = panel(t, W, H, "trace --request https://client-site.com");
  const cx = (i) => 140 + i * 250;
  body += `<rect x="140" y="${LANE - 2}" width="1000" height="4" fill="${t.tone}"/>`;
  NODES.forEach(([title, lines], i) => {
    const x = cx(i) - 100;
    body += `<rect x="${x}" y="110" width="200" height="164" fill="${t.tone}"/>`;
    body += `<rect x="${x}" y="110" width="200" height="6" fill="${i ? t.ok : t.comment}"/>`;
    body += `<text x="${x + 20}" y="156" font-size="21" font-weight="700" fill="${t.cardInk}">${title}</text>`;
    lines.forEach((l, j) => (body += `<text x="${x + 20}" y="${190 + j * 24}" font-size="14" font-family="${MONO}" fill="${t.comment}">${esc(l)}</text>`));
    body += `<rect x="${cx(i) - 2}" y="274" width="4" height="${LANE - 274}" fill="${t.tone}"/>`;
  });
  // good requests travel the whole lane; the attack stops at the firewall
  [0, 2, 4].forEach((d) => (body += `<rect class="pkt" style="animation-delay:${d}s" x="133" y="${LANE - 7}" width="14" height="14" fill="${t.ok}"/>`));
  body += `<rect class="atk" x="133" y="${LANE - 7}" width="14" height="14" fill="${BAD}"/>`;
  body += `<text class="hit" x="${cx(2) + 14}" y="${LANE - 14}" font-size="14" font-weight="700" font-family="${MONO}" fill="${BAD}">403 blocked</text>`;
  LOG.forEach(([time, verdict, method, path, ip, note], i) => {
    const y = 384 + i * 36;
    const c = verdict === "BLOCK" ? BAD : t.ok;
    body += `<g ${show(0.4 + i * 0.35)}><text x="40" y="${y}" font-size="16" font-family="${MONO}" xml:space="preserve" fill="${t.comment}">${time}  <tspan fill="${c}" font-weight="700">${verdict}</tspan>  <tspan fill="${t.cardInk}">${method}  ${esc(path.padEnd(22))}</tspan>${ip.padEnd(14)}  ${esc(note)}</text></g>`;
  });
  const css = `${POP}
.pkt{opacity:0;animation:pkt 6s linear infinite}
@keyframes pkt{0%{opacity:0;transform:translateX(0)}5%{opacity:1}92%{opacity:1}100%{opacity:0;transform:translateX(1000px)}}
.atk{opacity:0;animation:atk 6s linear 1s infinite}
@keyframes atk{0%{opacity:1;transform:translateX(0)}40%{opacity:1;transform:translateX(${cx(2) - 140 - 16}px)}44%{opacity:0}48%{opacity:1}52%{opacity:0;transform:translateX(${cx(2) - 140 - 16}px)}100%{opacity:0;transform:translateX(${cx(2) - 140 - 16}px)}}
.hit{opacity:0;animation:hit 6s linear 1s infinite}
@keyframes hit{0%,39%{opacity:0}40%,75%{opacity:1}80%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.pkt,.atk{opacity:0}.hit{opacity:1}}`;
  return svg(W, H, "Website security: requests pass Cloudflare WAF, a login-rate-limiting firewall and a hardened WordPress or Laravel app with offsite backups; attacks such as brute-force logins are blocked", body, css);
}

const CHECKS = [
  "SSL certificate and HSTS",
  "Security headers (CSP, X-Frame-Options)",
  "Admin login rate limits and 2FA",
  "Core Web Vitals: LCP < 2.5s, INP < 200ms, CLS < 0.1",
  "Schema, sitemap.xml and robots.txt",
  "Daily offsite backups, restore tested",
  "Uptime monitoring and error logging",
];

function checklist(t) {
  const W = 1280, H = 500;
  let body = panel(t, W, H, "launch-check --before-handover");
  CHECKS.forEach((label, i) => {
    const y = 122 + i * 40;
    // leader dots sit in a fixed column, so they never depend on how wide the label renders
    body += `<g ${show(0.4 + i * 0.3)}><text x="40" y="${y}" font-size="17" font-family="${MONO}" xml:space="preserve" fill="${t.ok}">[ ok ]  <tspan fill="${t.cardInk}">${esc(label)}</tspan></text>`;
    body += `<text x="720" y="${y}" font-size="17" font-family="${MONO}" fill="${t.comment}" fill-opacity=".45">${".".repeat(46)}</text>`;
    body += `<text x="1240" y="${y}" text-anchor="end" font-size="17" font-family="${MONO}" fill="${t.ok}">pass</text></g>`;
  });
  body += `<g ${show(0.6 + CHECKS.length * 0.3)}><text x="40" y="452" font-size="54" font-weight="900" letter-spacing="-2" fill="${t.ok}">Ready to ship.</text></g>`;
  return svg(W, H, "Launch checklist before every handover: SSL and HSTS, security headers, login rate limits and 2FA, Core Web Vitals, schema and sitemap, offsite backups, uptime monitoring", body, POP);
}

const CAREER = [
  ["2017", "Aptech", "Web development training", "cu"],
  ["2018", "Softarena Solution", ".NET Framework MVC", "cu"],
  ["2019", "Freelance, Fiverr", "Python, Django, PHP", "sh"],
  ["2021", "National IT Solution", "WordPress developer", "wp"],
  ["2022", "Zi Softech", "Web developer, team lead", "wp"],
  ["2024", "Zee IT Service", "WordPress developer", "wp"],
  ["2025", "EcomFlows Limited", "Senior WordPress, Shopify", "sh"],
  ["Now", "ThemeHive", "Shopify and Laravel", "lv"],
];
// uneven spacing leaves room for the long labels near the right edge
const CAREER_X = [80, 230, 390, 550, 710, 850, 1030, 1200];

function timeline(t) {
  const W = 1280, H = 360, LINE = 178;
  let body = `<rect width="${W}" height="${H}" fill="${t.bg}"/>`;
  body += `<rect class="draw" x="40" y="${LINE}" width="1200" height="6" fill="${t.ink}"/>`;
  CAREER.forEach(([year, org, role, key], i) => {
    const x = CAREER_X[i], up = i % 2 === 0, end = i === CAREER.length - 1;
    const ax = end ? x + 9 : x - 9, anchor = end ? ` text-anchor="end"` : "";
    const y = up ? 70 : 250, d = 0.5 + i * 0.14;
    body += `<rect ${show(d)} x="${x - 9}" y="${LINE - 6}" width="18" height="18" fill="${t.stack[key].c}"/>`;
    body += `<g ${show(d + 0.08)}><text x="${ax}" y="${y + 34}"${anchor} font-size="34" font-weight="900" letter-spacing="-1.2" fill="${t.ink}">${year}</text>`;
    body += `<text x="${ax}" y="${y + 62}"${anchor} font-size="17" font-weight="700" fill="${t.ink}">${esc(org)}</text>`;
    body += `<text x="${ax}" y="${y + 86}"${anchor} font-size="15" fill="${t.muted}">${esc(role)}</text></g>`;
  });
  const css = `${POP}
.draw{transform-box:fill-box;transform-origin:0 50%;animation:draw 1.2s cubic-bezier(.16,1,.3,1) forwards;transform:scaleX(0)}
@keyframes draw{to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.draw{transform:none}}`;
  return svg(W, H, "Career timeline 2017 to now: Aptech, Softarena Solution, freelance on Fiverr, National IT Solution, Zi Softech team lead, Zee IT Service, EcomFlows Limited senior developer, ThemeHive Technologies", body, css);
}

/* ---------------- GitHub activity, refreshed daily by .github/workflows/stats.yml ---------------- */

function activity(t, s) {
  const W = 1280, H = 440, BASE = 360, TALL = 130;
  let body = panel(t, W, H, `gh stats --user abdul-muqeet2k`);
  const nums = [
    [s.contributions, "contributions, last year"],
    [s.currentStreak, "day streak, current"],
    [s.longestStreak, "day streak, longest"],
    [s.repos, "public repositories"],
    [s.stars, "stars earned"],
  ];
  nums.forEach(([n, label], i) => {
    const x = 40 + i * 245;
    body += `<g ${show(0.2 + i * 0.1)}><text x="${x}" y="152" font-size="56" font-weight="900" letter-spacing="-2" fill="${i === 1 ? t.ok : t.cardInk}">${n}</text>`;
    body += `<text x="${x + 2}" y="182" font-size="14" font-family="${MONO}" fill="${t.comment}">${label}</text></g>`;
  });
  const max = Math.max(1, ...s.weeks);
  const step = 1200 / s.weeks.length;
  s.weeks.forEach((n, i) => {
    const h = n ? Math.max(8, Math.round((n / max) * TALL)) : 3;
    const x = (40 + i * step).toFixed(1);
    body += `<rect class="bar" style="animation-delay:${(0.6 + i * 0.015).toFixed(3)}s" x="${x}" y="${BASE - h}" width="${(step - 5).toFixed(1)}" height="${h}" fill="${n ? t.ok : t.tone}"/>`;
  });
  body += `<text x="40" y="${BASE + 40}" font-size="14" font-family="${MONO}" fill="${t.comment}">contributions per week, last 52 weeks · updated ${s.updated}</text>`;
  const css = `${POP}
.bar{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0);animation:grow .7s cubic-bezier(.16,1,.3,1) forwards}
@keyframes grow{to{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){.bar{transform:none}}`;
  return svg(W, H, `GitHub activity of Abdul Muqeet: ${s.contributions} contributions in the last year, ${s.currentStreak}-day current streak, ${s.repos} public repositories`, body, css);
}

/* ---------------- project reel: two rows of real screenshots drifting in opposite directions ---------------- */

function reel() {
  const W = 1280, TW = 340, TH = 190, GAP = 16, H = TH * 2 + GAP;
  const files = readdirSync(src("reel")).sort();
  let body = "", css = "";
  [1, 2].forEach((row) => {
    const names = files.filter((f) => f.startsWith(`${row}-`));
    const run = names.length * (TW + GAP), y = (row - 1) * (TH + GAP);
    const tiles = names.map((f, i) => `<image href="data:image/webp;base64,${readFileSync(join(src("reel"), f)).toString("base64")}" x="${i * (TW + GAP)}" y="${y}" width="${TW}" height="${TH}"/>`).join("");
    // the strip is drawn twice, so the loop has no visible seam
    body += `<g class="r${row}"><g id="s${row}">${tiles}</g><use href="#s${row}" x="${run}"/></g>`;
    const [a, b] = row === 1 ? [0, -run] : [-run, 0];
    css += `.r${row}{animation:r${row} ${names.length * 7}s linear infinite}@keyframes r${row}{from{transform:translateX(${a}px)}to{transform:translateX(${b}px)}}`;
  });
  return svg(W, H, "Projects by Abdul Muqeet: WordPress and Laravel sites, Shopify stores, custom plugins and the Alpha Merge Downloader", body, css);
}

/* ---------------- 50 projects by platform, counted from abdul.ecomflows.net on 2026-12-24 ---------------- */

const PLATFORMS = [
  ["WordPress, WooCommerce", 30, "wp"],
  ["Shopify", 14, "sh"],
  ["Custom code", 7, "cu"],
  ["Laravel", 6, "lv"],
];
const PROOF = [["260+", "client reviews"], ["12+", "companies and agencies"], ["3", "custom WordPress plugins"], ["6", "countries with clients"]];

function projects(t) {
  const W = 1280, H = 520;
  let body = panel(t, W, H, "projects --count --by platform");
  PLATFORMS.forEach(([name, n, key], i) => {
    const y = 104 + i * 62, c = tint(t, key);
    body += `<text x="40" y="${y + 30}" font-size="22" font-weight="700" fill="${t.cardInk}">${esc(name)}</text>`;
    for (let k = 0; k < n; k++) body += `<rect ${show(0.3 + i * 0.25 + k * 0.03)} x="${372 + k * 26}" y="${y + 6}" width="21" height="34" fill="${c}"/>`;
    body += `<text x="1240" y="${y + 38}" text-anchor="end" font-size="40" font-weight="900" letter-spacing="-1.5" fill="${c}">${n}</text>`;
  });
  body += `<text x="40" y="372" font-size="14" font-family="${MONO}" fill="${t.comment}">50 projects in the portfolio. Seven use two platforms and are counted in both.</text>`;
  PROOF.forEach(([n, label], i) => {
    const x = 40 + i * 305;
    body += `<g ${show(1.3 + i * 0.1)}><text x="${x}" y="456" font-size="52" font-weight="900" letter-spacing="-2" fill="${t.cardInk}">${n}</text><text x="${x + 2}" y="486" font-size="16" fill="${t.comment}">${label}</text></g>`;
  });
  return svg(W, H, "50 portfolio projects by platform: 30 WordPress and WooCommerce, 14 Shopify, 7 custom code, 6 Laravel", body, POP);
}

/* ---------------- how Alpha Merge downloads one file over several links ---------------- */

const LINKS = [
  ["Ethernet", "#F08A24", 16, 1.5],
  ["Wi-Fi", "#46D38A", 10, 2.3],
  ["Phone hotspot", "#4C8DF6", 6, 3.6],
];

function merge(t) {
  const W = 1280, H = 470, T = 9; // seconds per loop
  let body = panel(t, W, H, "alpha-merge get big-file.zip --connections 32"), css = POP;
  const X0 = 210, X1 = 850;
  body += `<rect x="40" y="110" width="150" height="236" fill="${t.tone}"/><text x="60" y="222" font-size="21" font-weight="700" fill="${t.cardInk}">Server</text><text x="60" y="248" font-size="14" font-family="${MONO}" fill="${t.comment}">one file</text>`;
  LINKS.forEach(([name, c, n, dur], i) => {
    const y = 144 + i * 84;
    body += `<text x="${X0}" y="${y - 12}" font-size="17" font-weight="700" fill="${t.cardInk}">${name}</text><text x="${X1}" y="${y - 12}" text-anchor="end" font-size="14" font-family="${MONO}" fill="${c}">${n} connections</text>`;
    body += `<rect x="${X0}" y="${y}" width="${X1 - X0}" height="16" fill="${t.tone}"/>`;
    for (let k = 0; k < 4; k++) body += `<rect class="p${i}" style="animation-delay:-${((k * dur) / 4).toFixed(2)}s" x="${X0}" y="${y}" width="44" height="16" fill="${c}"/>`;
    css += `.p${i}{animation:p${i} ${dur}s linear infinite}@keyframes p${i}{to{transform:translateX(${X1 - X0 - 44}px)}}`;
  });
  // the finished file: 32 parts, each in the colour of the link that fetched it
  const parts = [];
  const left = LINKS.map((l) => l[2]);
  for (let k = 0; k < 32; k++) {
    const i = left.map((n, j) => [n / LINKS[j][2], j]).sort((a, b) => b[0] - a[0])[0][1];
    left[i]--; parts.push(LINKS[i][1]);
  }
  body += `<rect x="880" y="110" width="360" height="236" fill="${t.tone}"/><text x="900" y="146" font-size="21" font-weight="700" fill="${t.cardInk}">Your PC</text><text x="1220" y="146" text-anchor="end" font-size="14" font-family="${MONO}" fill="${t.comment}">32 parts, 1 file</text>`;
  parts.forEach((c, k) => {
    const at = 4 + k * 2.3;
    css += `.f${k}{animation:f${k} ${T}s linear infinite both}@keyframes f${k}{0%,${at.toFixed(1)}%{opacity:.12}${(at + 1).toFixed(1)}%,96%{opacity:1}100%{opacity:.12}}`;
    body += `<rect class="f${k}" x="${900 + (k % 8) * 40.5}" y="${168 + Math.floor(k / 8) * 41}" width="36" height="36" fill="${c}"/>`;
  });
  body += `<text x="40" y="396" font-size="19" font-weight="700" fill="${t.cardInk}">Faster links fetch more of the file.</text>`;
  body += `<text x="40" y="426" font-size="19" fill="${t.cardInk}">When a connection finishes, it takes over half of the largest part still downloading, so none of them sits idle.</text>`;
  return svg(W, H, "How Alpha Merge Downloader works: one file is split over Ethernet, Wi-Fi and a phone hotspot with up to 32 connections, then joined on your PC", body, css);
}

/* ---------------- client reviews, word for word from abdul.ecomflows.net ---------------- */

const REVIEWS = [
  ["This Shopify ecommerce website developer is amazing. I got amazed by the level of work he provided. He went above and beyond.", "holmanjanelle", "United States, Shopify", "sh"],
  ["Abdul brings an excellent combination of technical expertise and creativity.", "VitalAxion", "Management team, WooCommerce", "wp"],
  ["His work on CRM functionality, dashboard development and multi-tenant architecture demonstrates strong development and analytical capabilities.", "EBlink CRM", "Product management team, Laravel", "lv"],
  ["Abdul demonstrates exceptional expertise in website development, security and custom software solutions.", "Zee Medical Billing", "Management team, WordPress and security", "wp"],
  ["Wonderful work. Your deep expertise in web design is evident in every detail: clean, thoughtful, and exceptionally executed.", "jujujackpot", "Singapore, Shopify", "sh"],
];

function reviews(t) {
  const W = 1280, H = 400, SLOT = 6, LOOP = REVIEWS.length * SLOT;
  const pct = (s) => ((s / LOOP) * 100).toFixed(2) + "%";
  let body = `<rect width="${W}" height="${H}" fill="${t.card}"/>`, css = "";
  const star = "M0-13 3.8-4.6 13-3.7 6.100 2.600 8.100 11.600 0 6.900-8.100 11.600-6.100 2.600-13-3.700-3.800-4.600Z";
  body += `<text x="40" y="176" font-size="150" font-weight="900" letter-spacing="-7" fill="${t.cardInk}">5.0</text>`;
  for (let i = 0; i < 5; i++) body += `<path ${show(0.3 + i * 0.12)} transform="translate(${60 + i * 40} 222) scale(1.25)" d="${star}" fill="#F5B301"/>`;
  body += `<text x="42" y="284" font-size="22" font-weight="700" fill="${t.cardInk}">260+ client reviews</text><text x="42" y="314" font-size="18" fill="${t.comment}">Level 2 seller on Fiverr</text>`;
  REVIEWS.forEach(([quote, who, where, key], k) => {
    const a = k * SLOT, c = t.stack[key].tint, lines = wrap(quote, 42);
    const y = 200 - (lines.length * 46) / 2;
    css += `.q${k}{animation:q${k} ${LOOP}s linear infinite both}@keyframes q${k}{0%{opacity:${k ? 0 : 1};transform:none}${k ? `${pct(a)}{opacity:0;transform:translateY(26px)}${pct(a + 0.5)}{opacity:1;transform:none}` : ""}${pct(a + SLOT - 0.5)}{opacity:1;transform:none}${pct(a + SLOT - 0.05)}{opacity:0;transform:translateY(-26px)}100%{opacity:0}}`;
    body += `<g class="q${k}"${k ? ' opacity="0"' : ""}>`;
    lines.forEach((l, j) => (body += `<text x="430" y="${y + j * 46}" font-size="35" font-weight="700" letter-spacing="-.6" fill="${t.cardInk}">${esc(l)}</text>`));
    body += `<text x="430" y="${y + lines.length * 46 + 14}" font-size="20" font-weight="700" fill="${c}">${esc(who)}</text><text x="430" y="${y + lines.length * 46 + 42}" font-size="17" fill="${t.comment}">${esc(where)}</text></g>`;
    body += `<rect x="${430 + k * 162}" y="364" width="150" height="5" fill="${t.tone}"/><rect class="b${k}" x="${430 + k * 162}" y="364" width="150" height="5" fill="${c}"/>`;
    css += `.b${k}{transform-box:fill-box;transform-origin:0 50%;animation:b${k} ${LOOP}s linear infinite both}@keyframes b${k}{0%,${pct(a)}{transform:scaleX(0)}${pct(a + SLOT - 0.05)}{transform:scaleX(1)}${pct(Math.min(a + SLOT, LOOP))},100%{transform:scaleX(0)}}`;
  });
  css += `${POP}@media (prefers-reduced-motion:reduce){.q1,.q2,.q3,.q4{opacity:0}}`;
  return svg(W, H, "Client reviews: 5.0 from 260+ reviews. " + REVIEWS.map(([q, w]) => `${w}: ${q}`).join(" "), body, css);
}

/* ---------------- how AI is used in a build ---------------- */

const STEPS = [
  ["Scope", ["Read the codebase", "and the brief, then", "plan every change"], "wp"],
  ["Build", ["Claude Code and MCP", "servers write the", "first draft"], "sh"],
  ["Review", ["I read every diff, run", "the tests and check it", "in a real browser"], "lv"],
  ["Ship", ["Deploy, monitor and", "support it after", "launch"], "ok"],
];

function ai(t) {
  const W = 1280, H = 400, T = 8;
  let body = panel(t, W, H, "claude --build --with-human-review"), css = POP;
  body += `<rect x="40" y="118" width="1200" height="8" fill="${t.tone}"/><rect class="flow" x="40" y="118" width="1200" height="8" fill="${t.cardInk}"/>`;
  css += `.flow{transform-box:fill-box;transform-origin:0 50%;animation:flow ${T}s linear infinite both}@keyframes flow{0%{transform:scaleX(0)}88%,100%{transform:scaleX(1)}}`;
  STEPS.forEach(([name, lines, key], i) => {
    const x = 40 + i * 304, c = tint(t, key), at = i * 22;
    css += `.a${i}{animation:a${i} ${T}s linear infinite both}@keyframes a${i}{0%,${at}%{opacity:${i ? 0.25 : 1}}${at + 3}%,97%{opacity:1}100%{opacity:${i ? 0.25 : 1}}}`;
    body += `<g class="a${i}"><rect x="${x}" y="108" width="28" height="28" fill="${c}"/><text x="${x}" y="218" font-size="58" font-weight="900" letter-spacing="-2.500" fill="${c}">${name}</text>`;
    lines.forEach((l, j) => (body += `<text x="${x + 2}" y="${262 + j * 30}" font-size="21" fill="${t.cardInk}">${esc(l)}</text>`));
    body += `</g>`;
  });
  return svg(W, H, "How I build with AI: scope, build with Claude Code and MCP servers, review every diff and test, then ship and support", body, css);
}

/* ---------------- buttons and closing ---------------- */

function button(t, label, w) {
  const H = 60;
  const body = `<rect width="${w}" height="${H}" fill="${t.ink}"/><text x="${w / 2}" y="38" text-anchor="middle" font-size="20" font-weight="700" fill="${t.bg}">${esc(label)}</text>`;
  return svg(w, H, label, body, "");
}

function closing(t) {
  const W = 1280, H = 330;
  const s = t.stack.wp;
  let body = `<rect width="${W}" height="${H}" fill="${s.field}"/>`;
  body += `<text x="40" y="96" font-size="34" font-weight="900" letter-spacing="-1" fill="${t.ink}">Available now for remote work, senior roles and contracts.</text>`;
  body += `<text x="40" y="136" font-size="21" fill="${t.ink}">Write to muqeet.pugc@gmail.com with what you are building and when it needs to ship.</text>`;
  body += `<g class="big"><text x="30" y="300" font-size="176" font-weight="900" letter-spacing="-8" fill="${s.c}">Abdul Muqeet</text></g>`;
  const css = `.big{opacity:0;animation:up 1.1s cubic-bezier(.16,1,.3,1) .2s forwards}
@keyframes up{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.big{opacity:1}}`;
  return svg(W, H, "Available now for remote work, senior roles and contracts. muqeet.pugc@gmail.com", body, css);
}

/* ---------------- write ---------------- */

const statsFile = join(here, "stats.json");
const stats = existsSync(statsFile) ? JSON.parse(readFileSync(statsFile, "utf8")) : null;

const BUTTONS = [["portfolio", "See the portfolio", 236], ["linkedin", "LinkedIn", 160], ["email", "Email me", 160], ["fiverr", "Hire me on Fiverr", 236]];

for (const [mode, t] of Object.entries(THEMES)) {
  writeFileSync(out(`hero-${mode}.svg`), hero(t));
  writeFileSync(out(`stacks-${mode}.svg`), stacks(t));
  writeFileSync(out(`closing-${mode}.svg`), closing(t));
  for (const [name, fn] of Object.entries({ skills, security, checklist, timeline, projects, merge, reviews, ai })) writeFileSync(out(`${name}-${mode}.svg`), fn(t));
  if (stats) writeFileSync(out(`activity-${mode}.svg`), activity(t, stats));
  BUTTONS.forEach(([id, label, w]) => writeFileSync(out(`btn-${id}-${mode}.svg`), button(t, label, w)));
}
writeFileSync(out("reel.svg"), reel());
console.log("assets written");
