// Builds calendar/events/<id>.ics, one event each
import { EVENTS, eventsIcs } from '../../../data/events.mjs';

export const getStaticPaths = () => EVENTS.map((event) => ({ params: { id: event.id }, props: { event } }));
export const GET = ({ props }) => new Response(eventsIcs([props.event]), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
