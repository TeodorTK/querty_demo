import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { getSettings } from './store/settings';
import { applyTheme } from './themes';
import './index.css';

// aplicăm tema înainte de prima randare (fără „flash”)
applyTheme(getSettings().theme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
