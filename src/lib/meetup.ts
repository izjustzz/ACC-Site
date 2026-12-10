/**
 * Upcoming events, pulled from the group's public Meetup iCal feed at build
 * time. The site is static, so new Meetup events appear on the next build
 * (the deploy workflow also rebuilds daily).
 *
 * For local testing without network/events, point MEETUP_ICAL_FILE at a .ics
 * file: `MEETUP_ICAL_FILE=./sample.ics npm run dev`.
 */
import { readFile } from 'node:fs/promises';
import { MEETUP_URL } from '../data/links';

export const ICAL_URL = `${MEETUP_URL}events/ical/`;
export const TZ = 'America/New_York';

export type EventKind = 'Workshop' | 'Hackathon' | 'Build night' | 'Speaker' | 'Social' | 'Event';

export type MeetupEvent = {
  id: string;
  title: string;
  kind: EventKind;
  start: Date;
  end: Date;
  location?: string;
  url: string;
  summary?: string;
};

/* ---------------- iCal parsing ---------------- */

const unescape = (v: string) =>
  v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

/** Offset (ms) of `tz` from UTC at instant `ts`. */
function tzOffset(ts: number, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(ts)
      .map((p) => [p.type, p.value]),
  );
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUTC - ts;
}

/** Parse an iCal DATE-TIME value (with optional TZID) into a real Date. */
function parseDate(value: string, tzid?: string) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?(Z)?$/);
  if (!m) return new Date(NaN);
  const [, y, mo, d, hh = '0', mi = '0', ss = '0', z] = m;
  const wall = Date.UTC(+y, +mo - 1, +d, +hh, +mi, +ss);
  if (z) return new Date(wall);
  const tz = tzid ?? TZ;
  let ts = wall - tzOffset(wall, tz);
  ts = wall - tzOffset(ts, tz); // second pass settles DST edges
  return new Date(ts);
}

function classify(title: string): EventKind {
  const t = title.toLowerCase();
  if (/workshop|hands[- ]on|lab|tutorial|bootcamp/.test(t)) return 'Workshop';
  if (/hack/.test(t)) return 'Hackathon';
  if (/build night|project night|jam/.test(t)) return 'Build night';
  if (/speaker|talk|panel|fireside|q&a|guest/.test(t)) return 'Speaker';
  if (/social|mixer|game|pizza|kickoff|meet ?& ?greet|networking/.test(t)) return 'Social';
  return 'Event';
}

/** First paragraph of a Meetup description, trimmed to a sentence boundary. */
function summarize(desc?: string) {
  if (!desc) return undefined;
  const para = desc
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').replace(/[*_#]/g, '').trim())
    .find((p) => p.length > 20);
  if (!para) return undefined;
  if (para.length <= 220) return para;
  const cut = para.slice(0, 220);
  const stop = cut.lastIndexOf('. ');
  return stop > 80 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, '') + '…';
}

export function parseICal(ics: string): MeetupEvent[] {
  const lines = ics.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events: MeetupEvent[] = [];
  let cur: Record<string, { value: string; params: Record<string, string> }> | null = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT' && cur) {
      const get = (k: string) => cur![k]?.value;
      const start = parseDate(get('DTSTART') ?? '', cur.DTSTART?.params.TZID);
      const endRaw = get('DTEND');
      const end = endRaw
        ? parseDate(endRaw, cur.DTEND?.params.TZID)
        : new Date(start.getTime() + 2 * 3600_000);
      const title = unescape(get('SUMMARY') ?? 'Untitled event');
      if (!Number.isNaN(start.getTime())) {
        events.push({
          id: get('UID') ?? `${title}-${start.toISOString()}`,
          title,
          kind: classify(title),
          start,
          end,
          location: get('LOCATION') ? unescape(get('LOCATION')!) : undefined,
          url: get('URL') ?? `${MEETUP_URL}events/`,
          summary: summarize(get('DESCRIPTION') ? unescape(get('DESCRIPTION')!) : undefined),
        });
      }
      cur = null;
    } else if (cur) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const [key, ...paramParts] = line.slice(0, i).split(';');
      const params = Object.fromEntries(paramParts.map((p) => p.split('=') as [string, string]));
      cur[key.toUpperCase()] = { value: line.slice(i + 1), params };
    }
  }
  return events.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/* ---------------- Fetch ---------------- */

/** Upcoming events (not yet ended). Never throws: a failed fetch yields []. */
export async function getUpcomingEvents(now = new Date()): Promise<MeetupEvent[]> {
  try {
    const file = process.env.MEETUP_ICAL_FILE;
    const ics = file
      ? await readFile(file, 'utf8')
      : await fetch(ICAL_URL, { signal: AbortSignal.timeout(10_000) }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.text();
        });
    return parseICal(ics).filter((e) => e.end > now);
  } catch (err) {
    console.warn(`[meetup] Could not load events (${(err as Error).message}); showing none.`);
    return [];
  }
}

/* ---------------- Formatting (always in DC time) ---------------- */

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts });

export const dayNum = (d: Date) => fmt({ day: 'numeric' }).format(d);
export const monthShort = (d: Date) => fmt({ month: 'short' }).format(d).toUpperCase();
export const weekdayShort = (d: Date) => fmt({ weekday: 'short' }).format(d).toUpperCase();
export const weekdayLong = (d: Date) => fmt({ weekday: 'long' }).format(d);
export const fullDate = (d: Date) => fmt({ month: 'long', day: 'numeric', year: 'numeric' }).format(d);

export function timeRange(start: Date, end: Date) {
  const t = fmt({ hour: 'numeric', minute: '2-digit' });
  const [s, e] = [t.format(start), t.format(end)];
  const sp = s.slice(-2);
  return sp === e.slice(-2) ? `${s.slice(0, -3)} – ${e}` : `${s} – ${e}`;
}
