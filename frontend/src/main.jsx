import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import '@carbon/styles/css/styles.min.css';
import './styles.css';
import App from './App';
import { AuthProvider } from './AuthContext';
import { artworkSource } from './utils/browser';

const svgFavicon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
if (svgFavicon) {
  const currentSource = svgFavicon.getAttribute('href');
  const source = artworkSource(currentSource, '/icons/icon-2000.png');
  if (source !== currentSource) {
    svgFavicon.setAttribute('href', source);
    svgFavicon.setAttribute('type', 'image/png');
  }
}

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
