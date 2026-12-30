import type { Assembly, Meeting } from './church.ts';

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** A weekly calendar event with a reminder 30 minutes before, the same lead time as Android. */
export function calendarFile(assembly: Assembly, meeting: Meeting): string {
  const [, hour, minute, half] = meeting.time.match(/^(\d+):(\d+) (AM|PM)$/)!;
  const h = (Number(hour) % 12) + (half === 'PM' ? 12 : 0);
  // The first of each weekday from Sunday 3 January 2027; it repeats every week after that.
  const date = `202701${String(3 + meeting.weekday).padStart(2, '0')}`;
  const escape = (s: string) => s.replace(/([\\,;])/g, '\\$1');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life Giving Gospel Centre//App//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Kolkata',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0530',
    'TZOFFSETTO:+0530',
    'TZNAME:IST',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${meeting.id}@life-giving-gospel-centre`,
    'DTSTAMP:20270101T000000Z',
    `DTSTART;TZID=Asia/Kolkata:${date}T${String(h).padStart(2, '0')}${minute}00`,
    `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[meeting.weekday]}`,
    `SUMMARY:${escape(`${meeting.title} (${assembly.area})`)}`,
    `LOCATION:${escape(`${assembly.name}, Chennai`)}`,
    `DESCRIPTION:${escape(meeting.description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(meeting.title)}`,
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
