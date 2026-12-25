import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/tokens.css';
import '@/styles/site.css';
import '@/styles/unlisted.css';
import '@/styles/header.css';
import '@/styles/cart.css';
import '@/styles/home.css';
import '@/styles/about.css';
import '@/styles/store.css';
import '@/styles/hover.css';
import { setUpMotion } from '@/lib/motion';
import { App } from './App';

/** The font is preloaded, so it's nearly always here already. Starting without it moves everything when it arrives, but nobody waits longer than this. */
const FONT_WAIT_MS = 400;

setUpMotion();
const start = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
void Promise.race([
  document.fonts.load("1em 'Figtree Variable'"),
  new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS)),
]).then(start, start);
