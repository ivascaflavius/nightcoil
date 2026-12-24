// logo.js
// The name, with a small snake curled up as its "o".
export const COIL = `<svg class="coil" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="round">
<path d="M61 17A35 35 0 1 1 28 23" stroke="var(--snake2)" stroke-width="29"/><path d="M61 17A35 35 0 1 1 28 23" stroke="var(--snake)" stroke-width="20"/>
<path d="M78 32A33 33 0 1 1 26 28" stroke="var(--belly)" stroke-width="5" stroke-dasharray="1 15"/></g>
<path d="M38 12l-13-5m13 5l-13 5" stroke="var(--apple)" stroke-width="4" stroke-linecap="round" fill="none"/>
<ellipse cx="55" cy="14" rx="21" ry="17" fill="var(--snake2)"/><ellipse cx="55" cy="14" rx="16.5" ry="12.5" fill="var(--snake)"/>
<circle cx="50" cy="8" r="5.5" fill="#fff"/><circle cx="50" cy="20" r="5.5" fill="#fff"/><circle cx="48" cy="8" r="3" fill="var(--eye)"/><circle cx="48" cy="20" r="3" fill="var(--eye)"/></svg>`;

export function writeLogo(el, name) {
  const at = name.lastIndexOf('o');
  el.setAttribute('aria-label', name);
  el.innerHTML = `<span aria-hidden="true">${name.slice(0, at)}${COIL}${name.slice(at + 1)}</span>`;
  return el;
}
