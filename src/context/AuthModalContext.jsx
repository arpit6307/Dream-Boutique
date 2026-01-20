import React, { createContext, useContext, useState } from 'react';
import { Modal, Button, Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaUserPlus, FaSignInAlt, FaTimes } from 'react-icons/fa';

const AuthModalContext = createContext();

export const useAuthModal = () => useContext(AuthModalContext);

export const AuthModalProvider = ({ children }) => {
  const [show, setShow] = useState(false);

  const showAuthModal = () => setShow(true);
  const hideAuthModal = () => setShow(false);

  return (
    <AuthModalContext.Provider value={{ showAuthModal, hideAuthModal }}>
      {children}

      {/* --- PROFESSIONAL LOGIN/SIGNUP POPUP --- */}
      <Modal 
        show={show} 
        onHide={hideAuthModal} 
        centered 
        backdrop="static" // User bahar click karke band nahi kar payega (Optional)
        keyboard={false}
        contentClassName="border-0 rounded-4 overflow-hidden"
      >
        <Modal.Header className="border-0 pb-0 justify-content-end">
            <Button variant="link" onClick={hideAuthModal} className="text-muted p-0"><FaTimes size={20}/></Button>
        </Modal.Header>
        
        <Modal.Body className="text-center px-4 pb-5 pt-0">
            <div className="mb-4">
                <h2 className="fw-bold" style={{fontFamily: 'Playfair Display'}}>Dream Boutique</h2>
                <div className="bg-warning mx-auto mt-2" style={{width: '50px', height: '3px'}}></div>
            </div>
            
            <h5 className="fw-bold mb-3">Unlock Your Dream Wardrobe</h5>
            <p className="text-muted mb-4 small">
                To add items to your cart or wishlist, please log in to your account. 
                New here? Create an account to get exclusive access.
            </p>

            <div className="d-grid gap-3">
                {/* Login Button */}
                <Button 
                    as={Link} 
                    to="/login" 
                    onClick={hideAuthModal} 
                    variant="dark" 
                    className="py-3 text-uppercase fw-bold rounded-0 d-flex align-items-center justify-content-center gap-2"
                >
                    <FaSignInAlt /> Log In
                </Button>

                <div className="d-flex align-items-center">
                    <hr className="flex-grow-1" />
                    <span className="px-2 text-muted small">OR</span>
                    <hr className="flex-grow-1" />
                </div>

                {/* Signup Button */}
                <Button 
                    as={Link} 
                    to="/signup" 
                    onClick={hideAuthModal} 
                    variant="outline-dark" 
                    className="py-3 text-uppercase fw-bold rounded-0 d-flex align-items-center justify-content-center gap-2"
                >
                    <FaUserPlus /> Create New Account
                </Button>
            </div>
        </Modal.Body>
      </Modal>
    </AuthModalContext.Provider>
  );
};