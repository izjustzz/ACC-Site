/**
 * Folder stack on the About page: one folder open at a time.
 * Click a tab or the strip under it to open/close; Up/Down/Home/End move between tabs.
 * A link to #member-id opens that member's folder.
 */
export function mountFolders(root: HTMLElement) {
  const folders = [...root.querySelectorAll<HTMLElement>('.folder')];
  const tabs = folders.map((f) => f.querySelector<HTMLButtonElement>('.tab')!);

  const set = (f: HTMLElement, open: boolean) => {
    f.classList.toggle('open', open);
    f.querySelector('.tab')!.setAttribute('aria-expanded', String(open));
    f.querySelector<HTMLElement>('.body')!.inert = !open;
  };
  const toggle = (f: HTMLElement) => {
    const open = !f.classList.contains('open');
    folders.forEach((x) => set(x, x === f && open));
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => toggle(folders[i]));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      tabs[(to + tabs.length) % tabs.length].focus();
    });
  });
  folders.forEach((f) => f.querySelector('[data-strip]')!.addEventListener('click', () => toggle(f)));

  const fromHash = () => {
    const f = folders.find((x) => '#' + x.id === location.hash);
    if (f && !f.classList.contains('open')) toggle(f);
  };
  fromHash();
  window.addEventListener('hashchange', fromHash);
}
