import { again } from './lib/again.ts';
import { lazy, Suspense, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/stix-two-text/400.css';
import '@fontsource/stix-two-text/400-italic.css';
import './style.css';
import { App } from './ui/App.tsx';

/** The owner's page is loaded only when it is opened, so learners never download it. */
const Dash = lazy(() => again(() => import('./ui/Dash.tsx')));
const watch = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
function Root() { return useSyncExternalStore(watch, () => /^#\/dashboard(\/|$)/.test(location.hash)) ? <Suspense fallback={null}><Dash /></Suspense> : <App />; }

createRoot(document.getElementById('root')!).render(<Root />);
