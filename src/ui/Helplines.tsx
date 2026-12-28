import { HELP, type HelpFor } from '../../shared/help.ts';
import { Phone } from './icons.tsx';

/** Numbers to call right now. On a phone one tap calls. */
export const Helplines = ({ who }: { who: HelpFor[] }) => <ul className="helplines">{who.map((k) => <li key={k}><a href={`tel:${HELP[k].number}`}><Phone /><span>{HELP[k].name}</span> <b>{HELP[k].number}</b></a></li>)}</ul>;
