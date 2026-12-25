import { useState } from 'react';
import { enter, leave, useAccount } from '../lib/account.ts';
import { Down, Google } from './icons.tsx';

/** At the bottom of the side bar: who is logged in, or the way to log in. `making`: a lesson is being written and would be lost by leaving. */
export function Account({ making }: { making: boolean }) {
  const { user, google } = useAccount(), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  if (!user) return google && !making
    ? <div className="account"><button className="log-in" onClick={() => enter()}><Google />Log in with Google</button><p>Keep your lessons, on every device.</p></div>
    : <p className="where">Lessons are saved in this browser only.</p>;
  const out = () => { setBusy(true); setProblem(''); leave().catch((e: Error) => { setBusy(false); setProblem(e instanceof TypeError ? 'You could not be logged out. Please try again.' : e.message); }); };
  return (
    <div className="account">
      <button className="mine" aria-expanded={open} onClick={() => setOpen(!open)}><i aria-hidden>{[...user.name][0]?.toUpperCase()}</i><span><b>{user.name}</b><small>{user.email}</small></span><Down /></button>
      {open && <button className="log-out" disabled={busy} onClick={out}>{busy ? 'Logging out…' : 'Log out'}</button>}
      {problem && <p className="wrong" role="alert">{problem}</p>}
    </div>
  );
}
