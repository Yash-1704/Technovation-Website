import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import './styles.css';
import App from './App.jsx';

const rootEl = document.getElementById('root');
const tree = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (rootEl.hasChildNodes()) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
