import type { Activity } from '../../shared/types.ts';
import './home.css';

/** What to get and what to do, in the slide's place. */
export function HomeTry({ activity: a, focus, need, todo }: { activity: Activity; focus: string[]; need: string; todo: string }) {
  return (
    <div className="try-slide">
      <h1>{a.title}</h1>
      <div>
        <h2>{need}</h2>
        <p>{a.need.join(', ')}</p>
        <h2>{todo}</h2>
        <ol>{a.todo.map((x, i) => <li key={i} className={focus.includes(String(i + 1)) ? 'lit' : ''}><em>{i + 1}</em>{x}</li>)}</ol>
      </div>
    </div>
  );
}
