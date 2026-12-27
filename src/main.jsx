import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { inject } from '@vercel/analytics';
import './index.css';

inject();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
