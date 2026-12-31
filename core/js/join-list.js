// Adds someone who ticked "email me" to Mady's list in Kit (kit.com), and adds what happens next to the message in `box`.
// This runs in the visitor's own browser because Kit checks for robots: when it is not sure, it answers with a page where the
// visitor shows they are a person, and only then adds them. Kit then emails them a button to confirm.
const FORM = 10412578;      // the Kit form "Website sign-ups"; its number is not a secret
export async function joinList(box, email, name) {
  let out = {};
  try {
    const r = await fetch(`https://app.kit.com/forms/${FORM}/subscriptions`, { method: 'POST', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ email_address: email, 'fields[first_name]': name.trim().split(' ')[0] }) });
    out = await r.json();
  } catch { /* said below */ }
  if (out.status === 'success') return box.append(' For news of new cities, press the button in the email that just went to you.');
  if (out.status !== 'quarantined' || !/^https:\/\/app\.kit\.com\//.test(out.url)) return box.append(' You could not be added to the list for new cities just now.');
  const a = Object.assign(document.createElement('a'), { href: out.url, target: '_blank', rel: 'noopener', textContent: 'show that you are a person' });
  a.style.color = 'inherit';
  box.append(' For news of new cities there is one more step: ', a, '.');
}
