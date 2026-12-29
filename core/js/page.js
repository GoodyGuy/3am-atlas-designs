// Set-up for the plain content pages: header, footer, hills, cursor, and the email links.
import { initPage, reachHTML } from './site.js';
import { dressPage } from './decor.js';
import { esc } from './ui.js';

const page = document.querySelector('script[data-page]').dataset.page;
const site = await initPage(page);
dressPage(page);

// Words set in the content editor (site.json). The page keeps its built-in text for anything left blank.
const $id = id => document.getElementById(id);
const txt = (id, v) => { const el = $id(id); if (el && v) el.textContent = v; };
// The About text comes from a rich-text box: keep headings, paragraphs, lists, links and emphasis, drop anything else.
function cleanHTML(html) {
  const ok = new Set(['H2', 'H3', 'P', 'UL', 'OL', 'LI', 'A', 'STRONG', 'EM', 'B', 'I', 'BR', 'BLOCKQUOTE']);
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'), root = doc.body.firstChild;
  (function walk(node) {
    for (const el of [...node.children]) {
      if (!ok.has(el.tagName)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED)$/.test(el.tagName)) el.remove(); else { walk(el); el.replaceWith(...el.childNodes); } continue; }
      for (const a of [...el.attributes]) if (!(el.tagName === 'A' && a.name === 'href' && !/^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name);
      if (el.tagName === 'A' && /^https?:/i.test(el.getAttribute('href') || '')) { el.target = '_blank'; el.rel = 'noopener'; }
      walk(el);
    }
  })(root);
  return root.innerHTML;
}
function mdToHTML(md) {
  const e = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inline = s => e(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/ {2,}$/gm, '<br>');
  const out = [];
  for (const block of String(md).replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = block.split('\n').filter(l => l.trim());
    if (!lines.length) continue;
    const h = /^(#{1,3})\s+(.*)$/.exec(lines[0]);
    if (h && lines.length === 1) { out.push(`<h${Math.max(2, h[1].length)}>${inline(h[2])}</h${Math.max(2, h[1].length)}>`); continue; }
    if (lines.every(l => /^\s*[-*+]\s+/.test(l))) { out.push('<ul>' + lines.map(l => `<li>${inline(l.replace(/^\s*[-*+]\s+/, ''))}</li>`).join('') + '</ul>'); continue; }
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) { out.push('<ol>' + lines.map(l => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>'); continue; }
    out.push(`<p>${lines.map(inline).join('<br>')}</p>`);
  }
  return out.join('\n');
}
const mady = site.mady || {}, about = site.about || {}, work = site.work || {};
if (page === 'about') {
  txt('about-h', about.heading); txt('about-intro', about.intro); txt('about-countries', mady.countries);
  txt('reach-h', about.contactTitle); txt('reach-text', about.contactText);
  $id('reach-list').innerHTML = reachHTML(site); $id('reach').hidden = !$id('reach-list').innerHTML;
  txt('job-h', about.jobTitle); txt('job-text', about.jobText);
  if (about.body && about.body.trim()) $id('about-body').innerHTML = cleanHTML(/^\s*</.test(about.body) ? about.body : mdToHTML(about.body));
  const img = document.querySelector('.page-top .portrait img'); if (img && mady.photo) img.src = mady.photo;
  (about.tags || []).slice(0, 2).forEach((t, i) => { const el = document.querySelector(`.page-top .tagchip.${'ab'[i]}`); if (el && t) el.textContent = t; });
  const names = site.cities.filter(c => c.status === 'live' && c.count > 0).map(c => c.name);
  if (names.length > 5) txt('about-cities', `From ${names[0]} to ${names.at(-1)}, with more being pinned city by city.`);
  else if (names.length) txt('about-cities', `${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) + ' are' : names[0] + ' is'} on the map so far. The rest are being pinned city by city.`);
}
if (page === 'work') {
  txt('work-intro', work.intro); txt('brands', work.brands); txt('brands-line', work.brandsLine); txt('contact-h', work.contactTitle);
  if (work.services && work.services.length) $id('services').innerHTML = work.services.filter(Boolean).map(s => `<div class="panel tile"><b>${esc(s)}</b></div>`).join('');
  if (work.testimonials && work.testimonials.length) $id('quotes').innerHTML = work.testimonials.filter(q => q && q.quote).map(q =>
    `<figure class="panel quote"><blockquote style="margin:0"><p>${esc(q.quote)}</p></blockquote>${q.name ? `<footer>${esc(q.name)}</footer>` : ''}</figure>`).join('');
}

// Email links are filled in from site.json so the address lives in one place.
const mail = (id, subject) => { const a = document.getElementById(id); if (a && site.contactEmail) a.href = `mailto:${site.contactEmail}?subject=${encodeURIComponent(subject)}`; };
mail('mail-work', 'Working together');
mail('mail-pin', 'A place for the map');
mail('mail-q', 'A question about the site');
window.__ready = true;
export { site };
