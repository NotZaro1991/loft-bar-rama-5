import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {recoverFromStaleChunk} from './utils/lazyWithRetry';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  recoverFromStaleChunk();
});

createRoot(document.getElementById('root')!).render(<App />);
