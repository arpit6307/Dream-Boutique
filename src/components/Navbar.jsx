import React, { useState, useEffect } from 'react';
import { Navbar, Nav, Container, Badge, Offcanvas, Button } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaShoppingCart, FaUser, FaSignOutAlt, FaBoxOpen, FaHeart, FaTachometerAlt, FaBars, FaTimes, FaChevronRight, FaUserEdit } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import ConfirmationModal from './ConfirmationModal';
import { doc, onSnapshot } from 'firebase/firestore'; // ✅ Import onSnapshot
import { db } from '../firebase/config';

const AppNavbar = () => {
  const { currentUser, logout, isAdmin } = useAuth(); 
  const { getCartCount } = useCart();
  const { wishlist = [] } = useWishlist() || {}; 
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  // ✅ New State for Dynamic Brand Name
  const [brandName, setBrandName] = useState({ part1: 'Dream', part2: 'Boutique' });

  // ✅ 1. Fetch Brand Name Real-time from Firebase
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "website"), (doc) => {
        if (doc.exists()) {
            const data = doc.data();
            // Agar data hai to set karo, warna default rehne do
            setBrandName({
                part1: data.brandPart1 || 'Dream',
                part2: data.brandPart2 || 'Boutique'
            });
        }
    });
    return () => unsub();
  }, []);

  // Handlers
  const handleCloseMenu = () => setShowMenu(false);
  const handleShowMenu = () => setShowMenu(true);
  const handleCloseProfile = () => setShowProfile(false);
  const handleShowProfile = () => setShowProfile(true);

  const handleLogoutConfirm = async () => {
    try {
      await logout();
      setShowLogoutModal(false);
      handleCloseProfile();
      showToast('Logged out successfully!', 'success');
      navigate('/login');
    } catch (error) {
      console.error("Failed to log out", error);
      showToast('Failed to log out', 'error');
    }
  };

  const handleScrollToSection = (id) => {
    handleCloseMenu();
    const executeScroll = () => {
      const element = document.getElementById(id);
      if (element) {
        const yOffset = -60; 
        const y = element.getBoundingClientRect().top + window.scrollY + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    };
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(executeScroll, 600);
    } else {
      setTimeout(executeScroll, 400); 
    }
  };

  const safeWishlistCount = wishlist ? wishlist.length : 0;
  const safeCartCount = getCartCount ? getCartCount() : 0;

  const getUserAvatar = () => {
      if (currentUser?.photoURL) {
          return <img src={currentUser.photoURL} alt="User" className="w-100 h-100 rounded-circle object-fit-cover" />;
      }
      return currentUser?.email ? currentUser.email[0].toUpperCase() : 'U';
  };

  return (
    <>
      <Navbar bg="white" expand="lg" className="shadow-sm sticky-top py-3" style={{borderBottom: '1px solid #f0f0f0'}}>
        <Container fluid className="px-lg-5 px-3">
          
          {/* ================= MOBILE HEADER ================= */}
          <div className="d-flex d-lg-none justify-content-between align-items-center w-100">
            {/* Left: Menu Trigger */}
            <Button variant="link" className="text-dark p-0 border-0" onClick={handleShowMenu}>
               <FaBars size={24} />
            </Button>

            {/* ✅ Center: DYNAMIC BRAND NAME */}
            <Navbar.Brand as={Link} to="/" className="fw-bold fs-4 text-uppercase m-0" style={{ letterSpacing: '2px', fontFamily: 'Playfair Display, serif' }}>
              <span className="text-dark">{brandName.part1}</span>
              <span className="text-warning">{brandName.part2}</span>
            </Navbar.Brand>

            {/* Right: Cart Icon */}
            {currentUser ? (
                <Link to="/cart" className="text-dark position-relative" onClick={handleCloseMenu}>
                   <FaShoppingCart size={22} />
                   {safeCartCount > 0 && (
                     <Badge bg="dark" pill className="position-absolute top-0 start-100 translate-middle border border-white" style={{ fontSize: '0.6rem' }}>
                       {safeCartCount}
                     </Badge>
                   )}
                </Link>
            ) : (
                <div style={{width: '24px'}}></div> 
            )}
          </div>

          {/* ================= DESKTOP HEADER ================= */}
          {/* ✅ DYNAMIC BRAND NAME */}
          <Navbar.Brand as={Link} to="/" className="d-none d-lg-block fw-bold fs-3 text-uppercase" style={{ letterSpacing: '2px', fontFamily: 'Playfair Display, serif' }}>
             <span className="text-dark">{brandName.part1}</span>
             <span className="text-warning">{brandName.part2}</span>
          </Navbar.Brand>

          <Navbar.Collapse className="d-none d-lg-block">
            {/* Center Navigation */}
            <Nav className="mx-auto text-center fw-medium text-uppercase small" style={{letterSpacing: '1px'}}>
              <Nav.Link onClick={() => handleScrollToSection('about')} className="mx-3 text-dark link-hover">About</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('history')} className="mx-3 text-dark link-hover">History</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('gallery')} className="mx-3 text-dark link-hover">Gallery</Nav.Link>
              <Nav.Link as={Link} to="/shop" className="mx-3 text-dark link-hover">Shop</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('contact')} className="mx-3 text-dark link-hover">Contact</Nav.Link>
            </Nav>

            {/* Right Icons */}
            <Nav className="d-flex align-items-center gap-4">
               {currentUser ? (
                 <>
                   <Link to="/cart" className="text-dark position-relative" title="Cart">
                      <FaShoppingCart size={20} />
                      {safeCartCount > 0 && (
                        <Badge bg="warning" text="dark" className="position-absolute top-0 start-100 translate-middle rounded-circle" style={{fontSize: '0.5rem', padding: '3px 5px'}}>
                            {safeCartCount}
                        </Badge>
                      )}
                   </Link>

                   {/* Profile Trigger */}
                   <div 
                      className="d-flex align-items-center gap-2 cursor-pointer" 
                      onClick={handleShowProfile}
                      title="Open Profile"
                   >
                      <div className="bg-dark text-white rounded-circle d-flex align-items-center justify-content-center shadow-sm border border-warning hover-scale overflow-hidden" style={{width: '38px', height: '38px', transition: '0.3s'}}>
                        {getUserAvatar()}
                      </div>
                   </div>
                 </>
               ) : (
                 <Link to="/login"><Button variant="dark" size="sm" className="rounded-pill px-4">LOGIN</Button></Link>
               )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* ================= LEFT MOBILE MENU (Hamburger) ================= */}
      <Offcanvas show={showMenu} onHide={handleCloseMenu} placement="start" className="bg-white" style={{maxWidth: '80%', zIndex: 1060}}>
        <Offcanvas.Header className="justify-content-between pb-0">
           <h5 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>MENU</h5>
           <Button variant="link" className="text-dark p-0" onClick={handleCloseMenu}><FaTimes size={24}/></Button>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column pt-4">
           {/* Mobile Links */}
           <Nav className="flex-column gap-3 text-uppercase fw-bold" style={{letterSpacing: '1px', fontSize: '1.1rem'}}>
              <Nav.Link onClick={() => handleScrollToSection('about')} className="text-dark border-bottom pb-2">About Us</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('history')} className="text-dark border-bottom pb-2">Our History</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('gallery')} className="text-dark border-bottom pb-2">Gallery</Nav.Link>
              <Nav.Link as={Link} to="/shop" onClick={handleCloseMenu} className="text-dark border-bottom pb-2">Shop Collection</Nav.Link>
              <Nav.Link onClick={() => handleScrollToSection('contact')} className="text-dark border-bottom pb-2">Contact Support</Nav.Link>
           </Nav>
           
           {/* Mobile Footer Action */}
           <div className="mt-auto">
             {currentUser ? (
                <Button variant="outline-dark" className="w-100 py-2 d-flex align-items-center justify-content-center gap-2" onClick={() => { handleCloseMenu(); handleShowProfile(); }}>
                    <FaUser /> My Profile & Wishlist
                </Button>
             ) : (
                <div className="bg-light p-3 rounded text-center">
                    <p className="small text-muted mb-2">Join us for exclusive offers!</p>
                    <Link to="/login" onClick={handleCloseMenu}>
                        <Button variant="dark" className="w-100 py-2 text-uppercase fw-bold shadow-sm">
                            Login / Signup
                        </Button>
                    </Link>
                </div>
             )}
           </div>
        </Offcanvas.Body>
      </Offcanvas>

      {/* ================= RIGHT PROFILE SIDEBAR ================= */}
      <Offcanvas show={showProfile} onHide={handleCloseProfile} placement="end" style={{zIndex: 1070, borderLeft: '3px solid #d4af37'}}>
        <Offcanvas.Header className="bg-light border-bottom">
           <h5 className="fw-bold m-0 text-uppercase" style={{fontFamily: 'Playfair Display'}}>My Profile</h5>
           <Button variant="link" className="text-dark p-0" onClick={handleCloseProfile}><FaTimes size={22}/></Button>
        </Offcanvas.Header>
        
        <Offcanvas.Body className="p-0">
            {currentUser && (
                <>
                    {/* User Header */}
                    <div className="p-4 text-center bg-white">
                        <div className="bg-dark text-warning rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3 shadow-lg overflow-hidden border border-2 border-warning" style={{width: '80px', height: '80px', fontSize: '2rem'}}>
                            {getUserAvatar()}
                        </div>
                        <h5 className="fw-bold mb-0">{currentUser.displayName || "Valued Customer"}</h5>
                        <small className="text-muted d-block mb-3">{currentUser.email}</small>
                        
                        <Link to="/profile" onClick={handleCloseProfile} className="btn btn-outline-dark btn-sm rounded-pill px-4 hover-scale">
                           View Full Profile
                        </Link>
                        {isAdmin && <Badge bg="danger" className="d-block mx-auto mt-3 w-25">ADMIN</Badge>}
                    </div>

                    {/* Sidebar Links */}
                    <div className="bg-light h-100 p-3">
                        <p className="text-muted small fw-bold text-uppercase mb-3 px-2">Account</p>
                        
                        {isAdmin && (
                            <Link to="/admin" onClick={handleCloseProfile} className="d-flex align-items-center justify-content-between p-3 bg-white rounded shadow-sm mb-2 text-dark text-decoration-none hover-scale">
                                <div className="d-flex align-items-center gap-3"><FaTachometerAlt className="text-primary"/> <span>Admin Dashboard</span></div>
                                <FaChevronRight className="text-muted small"/>
                            </Link>
                        )}

                        <Link to="/profile" onClick={handleCloseProfile} className="d-flex align-items-center justify-content-between p-3 bg-white rounded shadow-sm mb-2 text-dark text-decoration-none hover-scale">
                            <div className="d-flex align-items-center gap-3"><FaUserEdit className="text-secondary"/> <span>Edit Profile / Address</span></div>
                            <FaChevronRight className="text-muted small"/>
                        </Link>

                        <Link to="/orders" onClick={handleCloseProfile} className="d-flex align-items-center justify-content-between p-3 bg-white rounded shadow-sm mb-2 text-dark text-decoration-none hover-scale">
                            <div className="d-flex align-items-center gap-3"><FaBoxOpen className="text-success"/> <span>My Orders</span></div>
                            <FaChevronRight className="text-muted small"/>
                        </Link>

                        <Link to="/wishlist" onClick={handleCloseProfile} className="d-flex align-items-center justify-content-between p-3 bg-white rounded shadow-sm mb-2 text-dark text-decoration-none hover-scale">
                            <div className="d-flex align-items-center gap-3"><FaHeart className="text-danger"/> <span>My Wishlist</span></div>
                            <div className="d-flex align-items-center gap-2">{safeWishlistCount > 0 && <Badge bg="danger" pill>{safeWishlistCount}</Badge>}<FaChevronRight className="text-muted small"/></div>
                        </Link>

                        <hr className="my-4"/>
                        
                        <Button variant="danger" className="w-100 py-2 shadow-sm" onClick={() => setShowLogoutModal(true)}>
                            <FaSignOutAlt className="me-2"/> Sign Out
                        </Button>
                    </div>
                </>
            )}
        </Offcanvas.Body>
      </Offcanvas>

      {/* Logout Confirmation */}
      <ConfirmationModal 
        show={showLogoutModal} 
        onHide={() => setShowLogoutModal(false)}
        onConfirm={handleLogoutConfirm}
        title="Sign Out?"
        message="Are you sure you want to sign out?"
        confirmText="Yes, Logout"
        variant="danger"
      />
    </>
  );
};

export default AppNavbar;