import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './api/mock.adapter'; // activates in-browser mock for the demo app
import App from './App';
import reportWebVitals from './reportWebVitals';

const rootEl = document.getElementById('root') as HTMLElement;

try {
  const root = ReactDOM.createRoot(rootEl);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (err: any) {
  rootEl.innerHTML = `<pre style="padding:24px;color:red;font-size:13px;white-space:pre-wrap">${err?.stack ?? err}</pre>`;
}

reportWebVitals();
