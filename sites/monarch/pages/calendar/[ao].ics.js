// Builds calendar/<ao>.ics for every AO, e.g. https://f3-monarchstl.com/calendar/the-stable.ics
import { CALENDARS, icsText } from '@shared/lib/calendar.mjs';

export const getStaticPaths = () => CALENDARS.map((cal) => ({ params: { ao: cal.id }, props: { cal } }));
export const GET = ({ props }) => new Response(icsText(props.cal), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
