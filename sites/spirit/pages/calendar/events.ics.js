// The feed behind "Subscribe to all events". Past events stay in it until they are deleted from events.mjs.
import { EVENTS, eventsIcs } from '@shared/lib/events.mjs';

export const GET = () => new Response(eventsIcs(EVENTS, 'F3 Spirit of STL Events'), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
