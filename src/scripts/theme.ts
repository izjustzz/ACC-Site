/**
 * Light/dark toggle. The choice lives on <html data-theme> and in localStorage;
 * an inline script in Base.astro applies a saved choice before first paint.
 */
const META_COLOR = { light: '#e4e6ea', dark: '#08090b' } as const;

export const isDark = () => document.documentElement.dataset.theme === 'dark';

function apply(dark: boolean) {
  const root = document.documentElement;
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {}
  document
    .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? META_COLOR.dark : META_COLOR.light);
  sync();
}

function sync() {
  const dark = isDark();
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(dark));
  });
}

export function mountThemeToggles() {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.addEventListener('click', () => apply(!isDark()));
  });
  sync();
}
