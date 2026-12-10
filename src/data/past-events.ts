/**
 * Past-event highlights for the Events page (hand-curated; Meetup's feed only
 * lists upcoming events). Newest first.
 *
 * Photos live in `public/events/<slug>/` as optimized JPEGs (originals stay in
 * the git-ignored `Event photos/` folder). Photo 1 is shown largest at its own
 * aspect ratio; photos 2–3 are stacked beside it. The section hides itself
 * when this list is empty.
 */
import type { EventKind } from '../lib/meetup';

export type Photo = { src: string; alt: string; width: number; height: number };

export type PastEvent = {
  title: string;
  date: string; // 'YYYY-MM-DD'
  kind: EventKind;
  blurb: string; // one or two sentences
  photos: Photo[];
  url?: string; // Meetup event page
};

const MEETUP = 'https://www.meetup.com/aws-sbg-at-george-washington-university-foggy-bottom-campus/events/';
const lead = (slug: string, alt: string, width: number, height: number): Photo => ({
  src: `/events/${slug}/1.jpg`,
  alt,
  width,
  height,
});
const side = (slug: string, n: number, alt: string, portrait: boolean): Photo => ({
  src: `/events/${slug}/${n}.jpg`,
  alt,
  width: portrait ? 512 : 640,
  height: portrait ? 640 : 426,
});

export const pastEvents: PastEvent[] = [
  {
    title: 'AWS Sustainability Micro-Hackathon',
    date: '2026-04-15',
    kind: 'Hackathon',
    blurb:
      'Our last event of the spring. Members teamed up to build anything on the theme of sustainability, and ISTM professors judged the projects.',
    url: `${MEETUP}314058350/`,
    photos: [
      lead('sustainability-hackathon', 'Three judges at a table during the hackathon', 1100, 550),
      side('sustainability-hackathon', 2, 'Teams working on laptops around the room', false),
      side('sustainability-hackathon', 3, 'Two members at the front of the room after presenting', false),
    ],
  },
  {
    title: 'Build Your Own Full-Stack App',
    date: '2026-03-25',
    kind: 'Workshop',
    blurb:
      'A hands-on workshop where members built a full-stack app on AWS with Lambda, DynamoDB and other services.',
    url: `${MEETUP}313805227/`,
    photos: [
      lead('full-stack-workshop', 'Group photo of members at the full-stack workshop', 1000, 667),
      side('full-stack-workshop', 2, 'The presenter walking through the app', false),
      side('full-stack-workshop', 3, 'Members following along with the slides', false),
    ],
  },
  {
    title: 'Machine Learning with an AWS Solutions Architect',
    date: '2026-02-20',
    kind: 'Speaker',
    blurb: 'An AWS Solutions Architect led members through building a machine learning project on AWS.',
    url: `${MEETUP}313456291/`,
    photos: [
      lead('ml-solutions-architect', 'The AWS Solutions Architect speaking to the room', 800, 1000),
      side('ml-solutions-architect', 2, 'Speaker at the front with AWS slides on screen', true),
      side('ml-solutions-architect', 3, 'A member following along on a laptop', true),
    ],
  },
  {
    title: 'Intro to Cloud: Certs & Workshop',
    date: '2026-02-04',
    kind: 'Workshop',
    blurb:
      'Our launch event. A first look at cloud computing and AWS certifications, with a hands-on workshop to kick the club off.',
    url: `${MEETUP}313081367/`,
    photos: [
      lead('intro-to-cloud', 'Presenter at the front of a lecture hall', 800, 1000),
      side('intro-to-cloud', 2, 'A member working on a laptop', true),
      side('intro-to-cloud', 3, 'The lecture hall during the presentation', true),
    ],
  },
];
