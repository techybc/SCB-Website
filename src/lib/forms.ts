// Form handling: validate in the browser, then send through the site's Worker (POST data-api, see worker/index.ts).
// If the Worker can't send (email not configured yet, network or server error), fall back to opening a
// pre-filled email (mailto) to the right inbox, so no application is lost.
const labelOf = (x: Element) => {
  const l = x.closest('label'); const host = l?.querySelector('span') ?? l;
  const t = host && [...host.childNodes].find(n => n.nodeType === 3 && n.textContent!.trim());
  return t?.textContent!.trim() || (x as HTMLInputElement).name;
};

export function initForm(f: HTMLFormElement) {
  const err = f.querySelector<HTMLElement>('.err')!, done = f.querySelector<HTMLElement>('.done')!;
  let text = '';

  // Show parent/guardian fields when the person is under 18:
  // trial form from "Date of birth", fan club form from "Age group".
  const dob = f.querySelector<HTMLInputElement>('input[name="Date of birth"]');
  const ageGroup = f.querySelector<HTMLSelectElement>('select[name="Age group"]');
  const guard = f.querySelector<HTMLElement>('.guardian');
  if ((dob || ageGroup) && guard) {
    const check = () => {
      let minor = false;
      if (dob?.valueAsDate) { const d = dob.valueAsDate, t = new Date(); let a = t.getFullYear() - d.getFullYear(); const m = t.getMonth() - d.getMonth();
        if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--; minor = a < 18; }
      if (ageGroup?.value) minor = ageGroup.value !== ageGroup.dataset.adult;
      guard.hidden = !minor;
      guard.querySelectorAll<HTMLInputElement>('input').forEach(i => { i.required = !i.hasAttribute('data-optional') && minor; i.disabled = !minor; });
    };
    if (dob) { dob.max = new Date().toISOString().slice(0, 10); dob.addEventListener('change', check); }
    ageGroup?.addEventListener('change', check); check();
  }

  f.addEventListener('input', e => (e.target as HTMLElement).removeAttribute('aria-invalid'));
  const btn = f.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const btnText = btn.textContent;
  const resetCheck = () => (window as any).turnstile?.reset?.();

  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (btn.disabled) return;
    const els = [...f.elements] as HTMLInputElement[];
    els.forEach(x => x.removeAttribute('aria-invalid'));
    const bad = els.filter(x => x.willValidate && !x.checkValidity());
    if (bad.length) {
      bad.forEach(x => x.setAttribute('aria-invalid', 'true'));
      err.textContent = 'Please check: ' + [...new Set(bad.map(labelOf))].join(', ') + '.';
      bad[0].focus(); return;
    }
    err.textContent = '';
    const rows: Record<string, string> = {};
    for (const x of els) {
      if (!x.name || x.type === 'submit' || x.disabled || x.name === 'website' || x.name === 'cf-turnstile-response') continue;
      if (x.type === 'checkbox') { if (x.checked) rows[x.name] = (rows[x.name] ? rows[x.name] + ', ' : '') + (x.value === 'on' ? 'Yes' : x.value); continue; }
      if (x.type === 'file') { rows[x.name] = x.files?.[0] ? x.files[0].name + ' (please attach to this email)' : ''; continue; }
      rows[x.name] = x.value.trim();
    }
    if ((f.elements.namedItem('website') as HTMLInputElement)?.value) return; // honeypot
    text = Object.entries(rows).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
    const subj = `${f.dataset.subj}: ${rows['Full name'] || rows['Company'] || rows['Fan name'] || ''}`;

    if (f.dataset.api) {
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await fetch(f.dataset.api, { method: 'POST', body: new FormData(f) });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok) {
          f.classList.add('is-sent');
          f.querySelector<HTMLElement>('.sent')?.focus();
          f.scrollIntoView({ block: 'start', behavior: 'smooth' });
          return;
        }
        if (r.status === 400 && d.error) { err.textContent = d.error; resetCheck(); return; }
      } catch { /* network error: fall back to email below */ }
      finally { btn.disabled = false; btn.textContent = btnText; }
    }

    done.classList.add('show'); done.scrollIntoView({ block: 'nearest' });
    location.href = `mailto:${f.dataset.to}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text)}`;
  });
  done.querySelector<HTMLButtonElement>('[data-copy]')!.addEventListener('click', e => {
    const b = e.currentTarget as HTMLButtonElement, t = b.textContent;
    navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1600); })
      .catch(() => { b.textContent = 'Copy failed, select the text manually'; });
  });
}
