/** Links used across the site (nav, footer, CTAs). */
export const MEETUP_URL =
  'https://www.meetup.com/aws-sbg-at-george-washington-university-foggy-bottom-campus/';

export const JOIN_URL = MEETUP_URL;

/** GWU RevConnect club page (Resources in the nav). */
export const REVCONNECT_URL = 'https://revconnect.gwu.edu/AWSBuilder/club_signup';

export const INSTAGRAM_URL = 'https://www.instagram.com/gwubuilders/';

export type NavLink = { label: string; href: string; external?: boolean };

export const NAV_LINKS: NavLink[] = [
  { label: 'About', href: '/about' },
  { label: 'Events', href: '/events' },
  { label: 'Resources', href: REVCONNECT_URL, external: true },
];
