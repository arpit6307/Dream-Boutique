import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css'; // Ya './App.css' agar wahan hai

// --- Context Providers ---
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuthModalProvider } from './context/AuthModalContext'; // ✅ New Gatekeeper Modal
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      {/* 1. Auth Provider (Sabse Upar - User Data) */}
      <AuthProvider>
        
        {/* 2. Toast Provider (Notifications) */}
        <ToastProvider>
          
          {/* 3. Auth Modal Provider (Login Popup Control) */}
          {/* Isko Cart/Wishlist se upar rakha hai taaki wo isey call kar sakein */}
          <AuthModalProvider>
            
            {/* 4. Wishlist Provider (Depends on Auth, Toast & Modal) */}
            <WishlistProvider>
              
              {/* 5. Cart Provider (Depends on Auth, Toast & Modal) */}
              <CartProvider>
                
                {/* Main Application */}
                <App />
                
              </CartProvider>
            </WishlistProvider>
          </AuthModalProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);