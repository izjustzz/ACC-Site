/**
 * Mobile menu toggle for the nav. Closes on Escape, on an outside click,
 * on following a link, and when the viewport grows past the mobile breakpoint.
 */
export function mountNav(nav: HTMLElement) {
  const btn = nav.querySelector<HTMLButtonElement>('[data-menu-btn]');
  const menu = nav.querySelector<HTMLElement>('[data-menu]');
  if (!btn || !menu) return;

  const setOpen = (open: boolean) => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  const isOpen = () => nav.classList.contains('open');

  btn.addEventListener('click', () => setOpen(!isOpen()));
  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      btn.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (isOpen() && !nav.contains(e.target as Node)) setOpen(false);
  });
  window.matchMedia('(min-width: 721px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}
