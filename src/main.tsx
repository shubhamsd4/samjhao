import { createRoot } from 'react-dom/client';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource/stix-two-text/400.css';
import '@fontsource/stix-two-text/400-italic.css';
import './style.css';
import { App } from './ui/App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
