import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts are bundled with the app (no Google Fonts request), so the timer can measure them reliably.
import '@fontsource/inter/latin-200.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/gaegu/latin-700.css';
import '@fontsource/special-elite/latin-400.css';   // XMAS
import './styles.css';
import './christmas/christmas.css';   // XMAS
import App from './App';
import { initCloud } from './cloud';
import { catchGiftLink } from './christmas/gifts';   // XMAS

initCloud();
catchGiftLink();   // XMAS

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
