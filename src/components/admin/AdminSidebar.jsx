import React, { useState } from 'react';
import { Nav, Button } from 'react-bootstrap';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  FaChartLine, FaBoxOpen, FaClipboardList, FaSignOutAlt, FaPlus, 
  FaTicketAlt, FaHistory, FaStore, FaMagic, FaBolt, FaGem, FaGlobe, FaEnvelope, FaArrowLeft,
  FaStar
} from 'react-icons/fa'; 
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmationModal from '../ConfirmationModal';

const AdminSidebar = ({ open }) => {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // ✅ LOGIC 1: EXIT ADMIN (Go to Home without Logout)
  const handleExitAdmin = () => {
    navigate('/'); 
    showToast('Returned to Store', 'info');
  };

  // ✅ LOGIC 2: REAL LOGOUT (Secure Logout)
  const handleLogoutConfirm = async () => {
    try {
      await logout();
      setShowLogoutModal(false);
      showToast('Logged out successfully!', 'success');
      navigate('/login'); 
    } catch (error) {
      console.error("Failed to log out", error);
      showToast('Failed to log out', 'error');
    }
  };

  // Styles for Active/Inactive Links
  const navLinkStyle = ({ isActive }) => ({
    color: isActive ? '#d4af37' : 'rgba(255,255,255,0.7)',
    backgroundColor: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
    borderLeft: isActive ? '4px solid #d4af37' : '4px solid transparent',
    padding: '12px 20px',
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.3s ease',
    fontSize: '0.95rem',
    fontWeight: isActive ? '600' : '400'
  });

  return (
    <>
      <div 
        className="bg-dark text-white d-flex flex-column shadow-lg" 
        style={{ 
          width: open ? '280px' : '0px', 
          height: '100vh',           // Fixed Full Height
          position: 'fixed', 
          left: 0,
          top: 0,
          zIndex: 1000,
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          whiteSpace: 'nowrap',
          overflow: 'hidden'         // Hide horizontal scroll
        }}
      >
        {/* 1. Brand Header (Fixed Top) */}
        <div className="p-4 border-bottom border-secondary d-flex align-items-center gap-3 flex-shrink-0">
           <div className="bg-warning text-dark rounded-circle p-2 d-flex justify-content-center align-items-center" style={{width: '40px', height: '40px'}}>
              <FaMagic />
           </div>
           {open && <h4 className="m-0 fw-bold" style={{fontFamily: 'Playfair Display'}}>Admin Panel</h4>}
        </div>

        {/* 2. Scrollable Navigation Area */}
        <div className="flex-grow-1 py-3 overflow-auto custom-scrollbar">
          
          {/* SECTION: OVERVIEW */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Overview</small>
          <Nav className="flex-column mb-4">
            <NavLink to="/admin" end style={navLinkStyle}><FaChartLine className="me-3"/> Dashboard</NavLink>
            <NavLink to="/admin/live-feed" style={navLinkStyle}><FaHistory className="me-3"/> Live Activity</NavLink>
          </Nav>

          {/* SECTION: INVENTORY */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Inventory</small>
          <Nav className="flex-column mb-4">
            <NavLink to="/admin/add-product" style={navLinkStyle}><FaPlus className="me-3"/> Add Product</NavLink>
            <NavLink to="/admin/products" style={navLinkStyle}><FaBoxOpen className="me-3"/> All Products</NavLink>
          </Nav>

          {/* SECTION: SALES & OPERATIONS */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Sales</small>
          <Nav className="flex-column mb-4">
            <NavLink to="/admin/orders" style={navLinkStyle}><FaClipboardList className="me-3"/> Manage Orders</NavLink>
            <NavLink to="/admin/offline-sales" style={navLinkStyle}><FaStore className="me-3"/> Offline Entry</NavLink>
          </Nav>

          {/* SECTION: MARKETING (Coupons & Rewards) */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Marketing</small>
          <Nav className="flex-column mb-4">
              <NavLink to="/admin/coupons" style={navLinkStyle}><FaTicketAlt className="me-3"/> Coupons</NavLink>
              <NavLink to="/admin/flash-sale" style={navLinkStyle}><FaBolt className="me-3"/> Flash Sales</NavLink>
              <NavLink to="/admin/exclusive-rewards" style={navLinkStyle}><FaGem className="me-3"/> Exclusive Rewards</NavLink>
          </Nav>

          {/* SECTION: CUSTOMER SUPPORT & REVIEWS */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Support</small>
          <Nav className="flex-column mb-4">
              <NavLink to="/admin/messages" style={navLinkStyle}><FaEnvelope className="me-3"/> Inquiries / Messages</NavLink>
              <NavLink to="/admin/reviews" style={navLinkStyle}><FaStar className="me-3"/> Reviews</NavLink>
          </Nav>

          {/* SECTION: CONFIGURATION */}
          <small className="text-secondary fw-bold text-uppercase px-4 mb-2 d-block" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Configuration</small>
          <Nav className="flex-column mb-4">
              <NavLink to="/admin/website-settings" style={navLinkStyle}><FaGlobe className="me-3"/> Website Settings</NavLink>
          </Nav>
          
          {/* Extra Space for easy scrolling */}
          <div style={{height: '50px'}}></div>
        </div>

        {/* 3. Footer / Actions (Fixed Bottom) */}
        <div className="p-3 border-top border-secondary bg-black bg-opacity-25 flex-shrink-0 d-grid gap-2">
          
          {/* BUTTON 1: BACK TO STORE */}
          <Button 
            variant="outline-light" 
            className="w-100 d-flex align-items-center justify-content-center gap-2 py-2" 
            onClick={handleExitAdmin}
            title="Go to Website"
          >
            <FaArrowLeft /> {open && "Back to Store"}
          </Button>

          {/* BUTTON 2: LOGOUT (Real) */}
          <Button 
            variant="danger" 
            className="w-100 d-flex align-items-center justify-content-center gap-2 py-2 shadow" 
            onClick={() => setShowLogoutModal(true)}
            title="Sign Out"
          >
            <FaSignOutAlt /> {open && "Logout"}
          </Button>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmationModal 
        show={showLogoutModal} 
        onHide={() => setShowLogoutModal(false)}
        onConfirm={handleLogoutConfirm}
        title="Admin Sign Out?"
        message="Are you sure you want to log out of the admin panel?"
        confirmText="Yes, Logout"
        variant="danger"
      />
    </>
  );
};

export default AdminSidebar;