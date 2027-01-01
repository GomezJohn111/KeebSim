import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/national-park/wght.css';
import './index.css';
import App from './App';

// Keycap legends are drawn to canvas once, so their typeface has to be ready first.
const legendFont = document.fonts.load('500 48px "National Park Variable"').catch(() => undefined);
const timeout = new Promise((resolve) => setTimeout(resolve, 1500));

void Promise.race([legendFont, timeout]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
