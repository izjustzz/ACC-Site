/**
 * Team roster for the About page (shown as a stack of folders).
 *
 * Portraits live in `public/team/` as 4:5 head-and-shoulders crops (~512px wide).
 * Without a portrait, the folder shows the person's initials.
 *
 * Optional extras appear only when filled in:
 * - major, hometown, quote: shown on the details line inside the open folder
 * - photos: shown in a row after the portrait (put files in `public/team/<first-name>/`,
 *   roughly 600px tall; any shape works)
 */

export type Photo = {
  src: string; // path under /public, e.g. '/team/zakir/rooftop.jpg'
  alt: string; // short description of the photo
};

export type Member = {
  name: string;
  role: string;
  linkedin: string; // full URL, or '#' until known
  photo?: string; // portrait path under /public, e.g. '/team/jane.jpg'
  major?: string; // e.g. "Computer Science, '27"
  hometown?: string; // e.g. 'Arlington, VA'
  quote?: string; // one line in their own words, without quote marks
  photos?: Photo[];
};

export type Group = {
  label: string; // plain-text name, used for screen readers
  title: [muted: string, strong: string]; // two-tone heading: grey line, then black line
  members: Member[];
};

export const team: Group[] = [
  {
    label: 'Executive board, 2026-27',
    title: ['Executive board,', '2026-27.'],
    members: [
      {
        name: 'Chris Enriquez',
        role: 'President',
        linkedin: 'https://www.linkedin.com/in/chrisenriquezwork/',
        photo: '/team/chris.jpg',
      },
      {
        name: 'Zakir Zurga',
        role: 'Cloud Development Director',
        linkedin: 'https://www.linkedin.com/in/zakirzurga/',
        photo: '/team/zakir.jpg',
      },
      {
        name: 'Stacey Chen',
        role: 'Design Director',
        linkedin: 'https://www.linkedin.com/in/staceychen-/',
        photo: '/team/stacey.jpg',
      },
      {
        name: 'Narwan Joyenda',
        role: 'Programming Director',
        linkedin: 'https://www.linkedin.com/in/narwan-joyenda/',
        photo: '/team/narwan.jpg',
      },
      {
        name: 'Kate Lustgarten',
        role: 'Operations Director',
        linkedin: 'https://www.linkedin.com/in/katelustgarten/',
        photo: '/team/kate.jpg',
      },
      {
        name: 'Malak Al-Imari',
        role: 'Communications Director',
        linkedin: 'https://www.linkedin.com/in/malak-al-imari/',
        photo: '/team/malak.jpg',
      },
    ],
  },
];
