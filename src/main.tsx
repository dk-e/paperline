import { createRoot } from 'react-dom/client';
import App from './App';
import { keepThisTab } from './session';
import './style.css';

// Decide before rendering so a restored tab that is about to close never flashes.
const timeout = new Promise<boolean>(resolve => setTimeout(() => resolve(true), 1500));
void Promise.race([keepThisTab(), timeout]).then(keep => {
  if (keep) createRoot(document.getElementById('root')!).render(<App />);
});
