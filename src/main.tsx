import { MotionConfig } from 'framer-motion';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { content } from './config/content';
import { applyCalmClass } from './lib/motion';
import './styles.css';

applyCalmClass();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion={content.respectReducedMotion ? 'user' : 'never'}>
      <App />
    </MotionConfig>
  </StrictMode>,
);
