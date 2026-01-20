import React, { createContext, useContext, useState, useCallback } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle } from 'react-icons/fa';

const ToastContext = createContext();

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  // Toast dikhane ka function
  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    // 3 second baad auto remove
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Icon select karne ka logic
  const getIcon = (type) => {
    switch (type) {
      case 'success': return <FaCheckCircle className="text-success me-2" />;
      case 'error': return <FaExclamationCircle className="text-danger me-2" />;
      default: return <FaInfoCircle className="text-primary me-2" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Container (Top Right) */}
      <ToastContainer position="top-end" className="p-3" style={{ zIndex: 9999, position: 'fixed' }}>
        {toasts.map((toast) => (
          <Toast key={toast.id} onClose={() => setToasts(p => p.filter(t => t.id !== toast.id))} show={true} delay={3000} autohide className="border-0 shadow-lg mb-2">
            <Toast.Header closeButton={true} className="border-bottom-0 fw-bold">
              {getIcon(toast.type)}
              <strong className="me-auto text-capitalize">{toast.type}</strong>
              <small className="text-muted">Just now</small>
            </Toast.Header>
            <Toast.Body className="bg-white rounded-bottom">
              {toast.message}
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}