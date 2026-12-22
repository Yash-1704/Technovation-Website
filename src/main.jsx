import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Self-hosted latin subsets for non-critical Intro & Hero weights
// (Team Gallery fonts dm-mono, newsreader, oswald are lazy-loaded with teamGallery.js)
// (Critical 400/700 IBM Plex Mono & 400-italic Instrument Serif are preloaded from /fonts/* in index.html)
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';

import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
