/**
 * Team roster for the About page.
 *
 * Photos live in `public/team/` as 4:5 head-and-shoulders crops (~512px wide).
 * Without a photo, the card shows the person's initials.
 */

export type Member = {
  name: string;
  role: string;
  linkedin: string; // full URL, or '#' until known
  photo?: string; // path under /public, e.g. '/team/jane.jpg'
  bio?: string; // optional one-liner
};

export type Group = {
  label: string;
  members: Member[];
};

export const team: Group[] = [
  {
    label: 'Executive board, 2026–27',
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
