// Writes public/calendar/*.ics from src/data/church.ts. Run it after changing meeting times.
// Real files are used because iPhones do not open calendar events made inside a Home Screen app.
import { mkdir, writeFile } from 'node:fs/promises';
import { calendarFile } from '../src/data/calendar.ts';
import { ASSEMBLIES } from '../src/data/church.ts';

const folder = new URL('../public/calendar/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const a of ASSEMBLIES) for (const m of a.meetings) await writeFile(new URL(`${m.id}.ics`, folder), calendarFile(a, m));
