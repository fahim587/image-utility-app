import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { AuthProvider } from "./pages/AuthContext"; // আপনার এরর অনুযায়ী পাথ এখানে pages ফোল্ডারে
import { initGA } from "./utils/ga";
initGA();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);