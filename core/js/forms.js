// The forms on Work with me (work together, ask a question, suggest a place), and the big "it is on its way" panel that
// takes the place of a form once it is sent. The planner uses the same panel.
//
// Netlify keeps what is sent and emails it to Mady (README, "Inquiries"). It knows one form, "work-with-me", and reads its
// fields from the page when the site is published: a new field in any of the three forms also needs a line in the first one.
import { joinList } from './join-list.js';
import { esc } from './ui.js';

const TEST_COPY = /^(localhost|127\.0\.0\.1)$|\.github\.io$/;
const SUBJECT = {
  work: v => `${v.service}: message from ${v.name}`,
  question: v => `Question from ${v.name}`,
  place: v => `Place for the map: ${v.place}, ${v.city}`,
};
const glide = (el, block) => el.scrollIntoView({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

// Shows the panel written next to the form in the page (data-sent="<id of the form>"). Moving the focus there is also what
// makes a screen reader read it out. `to` is the address the answer or the plan goes to; without one the other line shows.
export function showSent(form, to) {
  const box = document.querySelector(`[data-sent="${form.id}"]`), first = [...form.querySelectorAll('input:not([type=hidden]), textarea')].find(x => !x.closest('.hp'));
  for (const el of box.querySelectorAll('.to')) el.textContent = to;
  for (const el of box.querySelectorAll('[data-if]')) el.hidden = (el.dataset.if === 'email') !== !!to;
  const extra = box.querySelector('.status'); extra.className = 'status'; extra.textContent = '';
  form.hidden = true; box.hidden = false;
  box.focus({ preventScroll: true }); glide(box, 'center');
  box.querySelector('button').onclick = () => { hideSent(form); first.focus({ preventScroll: true }); glide(form, 'start'); };
  return extra;
}
export function hideSent(form) { document.querySelector(`[data-sent="${form.id}"]`).hidden = true; form.hidden = false; }
// Adds the person to Mady's list and says in `box` how that went.
export async function addToList(box, email, name) { box.textContent = ''; box.className = 'status ' + await joinList(box, email, name); }

// The options to pick from, as set in the editor. "Something else" is written in the page and stays last.
export function choices(box, services) {
  const last = box.lastElementChild, other = last.querySelector('b').textContent.trim();
  last.querySelector('input').value = other;       // its words can be changed in the editor too
  const names = (services || []).map(s => String(s || '').trim()).filter(s => s && s.toLowerCase() !== other.toLowerCase());
  if (!names.length) return;
  box.replaceChildren(...names.map(s => { const el = last.cloneNode(true); el.querySelector('input').value = s; el.querySelector('b').textContent = s; return el; }), last);
}

export function writeForms(site) { for (const form of document.querySelectorAll('form[data-kind]')) writeForm(form, site); }
function writeForm(form, site) {
  const btn = form.querySelector('[type=submit]'), box = form.querySelector('.status'), label = btn.textContent, el = form.elements, about = form.querySelector('.about');
  // What is missing is said right under that field; everything else at the end of the form, where the box is in the page.
  const end = document.createComment('status'); box.before(end); form.noValidate = true;
  const say = (kind, html, field) => { if (field) (field.closest('.choices, .row') || field.closest('label')).after(box); else end.after(box); box.className = 'status ' + kind; box.innerHTML = html; };
  const mark = (field, on) => { if (on) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', box.id); } else { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); } };
  const clear = () => { for (const f of form.querySelectorAll('[aria-invalid]')) mark(f, false); say('', ''); };
  // The first thing that is missing or wrong, in the order of the form. data-need is what to say about it.
  const wrong = () => [...el].find(f => f.dataset.need && ((f.required && !(f.type === 'radio' ? el[f.name].value : f.value.trim())) || (f.type === 'email' && !f.checkValidity())));
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') || e.target.type === 'radio') clear(); });
  const picked = () => { if (about) { about.hidden = !el.service.value; about.querySelector('b').textContent = el.service.value; } };
  form.addEventListener('change', picked); picked();       // a browser can bring back an earlier choice after Back
  form.addEventListener('submit', async e => {
    e.preventDefault(); clear();
    const bad = wrong();
    if (bad) { mark(bad, true); say('err', esc(bad.dataset.need), bad); bad.focus(); glide(box, 'nearest'); return; }
    if (TEST_COPY.test(location.hostname)) return say('info', 'This is a test copy of the site, so nothing was sent. On the live site this goes to Mady.');
    const sent = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]).filter(([k, v]) => v || k === 'fax'));      // "fax" is the trap for robots: Netlify throws away a message that fills it in
    sent.subject = SUBJECT[form.dataset.kind](sent);
    btn.disabled = true; btn.textContent = 'Sending…';
    let ok = false;
    try { ok = (await fetch(location.pathname, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(sent).toString(), signal: AbortSignal.timeout(20000) })).ok; } catch { /* said below */ }
    btn.disabled = false; btn.textContent = label;
    if (!ok) {
      const mail = `mailto:${site.contactEmail}?subject=${encodeURIComponent(sent.subject)}&body=${encodeURIComponent([sent.place && `${sent.place}, ${sent.city}`, sent.message].filter(Boolean).join('\n\n'))}`;
      say('err', `That did not go through. What you wrote is still here, so please try again${site.contactEmail ? `, or email me at <a href="${esc(mail)}">${esc(site.contactEmail)}</a>` : ''}.`);
      btn.focus({ preventScroll: true }); return glide(box, 'nearest');
    }
    form.reset(); picked(); el.name.value = sent.name; if (sent.email) el.email.value = sent.email;      // ready for another one
    const extra = showSent(form, sent.email || '');
    if (sent.news) await addToList(extra, sent.email, sent.name);
  });
}
