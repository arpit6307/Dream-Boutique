import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Badge, Modal, Accordion } from 'react-bootstrap';
import { 
  FaFacebook, FaInstagram, FaTwitter, FaPinterest, 
  FaCcVisa, FaCcMastercard, FaGooglePay, 
  FaMapMarkerAlt, FaEnvelope, FaPhoneAlt 
} from 'react-icons/fa';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore
import { db } from '../firebase/config';

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');

  // 1. DYNAMIC DATA STATE
  const [footerData, setFooterData] = useState({
    brandName: 'Dream Boutique',
    footerDesc: 'Weaving traditions into modern elegance.',
    address: 'Hazratganj, Lucknow, India', // Default fallback
    phone: '+91 98765 43210',
    email: 'support@dreamboutique.com',
    newsletterText: 'Subscribe to receive updates, access to exclusive deals, and more.',
    socials: {},
    privacyPolicy: 'Loading policy...',
    faqs: []
  });

  // 2. FETCH SETTINGS
  useEffect(() => {
    const fetchFooterData = async () => {
      try {
        const docRef = doc(db, "settings", "website"); // Reads from the SAME doc as Admin saves to
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setFooterData(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (error) {
        console.error("Error loading footer data:", error);
      }
    };
    fetchFooterData();
  }, []);

  // Modal States
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showFaq, setShowFaq] = useState(false);

  // Shop Filter Logic
  const handleShopLink = (category) => {
    navigate('/shop', { state: { selectedCategory: category } }); 
    window.scrollTo(0, 0);
  };

  // Scroll Logic
  const handleScrollTo = (id) => {
    if (location.pathname === "/") {
      scrollToSection(id);
    } else {
      navigate("/", { state: { scrollTo: id } });
    }
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
        const headerOffset = 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        window.scrollTo({ top: offsetPosition, behavior: "smooth" });
    }
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      showToast('Thank you for subscribing!', 'success');
      setEmail('');
    }
  };

  return (
    <>
      <footer className="bg-dark text-light py-5 mt-auto" style={{ borderTop: '4px solid #d4af37' }}>
        <Container>
          <Row className="gy-4">
            
            {/* 1. BRAND INFO */}
            <Col md={4}>
              <h4 className="fw-bold mb-3" style={{ fontFamily: 'Playfair Display, serif', color: '#d4af37' }}>
                {footerData.brandName || (footerData.brandPart1 ? `${footerData.brandPart1} ${footerData.brandPart2}` : 'Dream Boutique')}
              </h4>
              <p className="text-secondary small" style={{ lineHeight: '1.8' }}>
                {footerData.footerDesc}
              </p>
              
              <div className="d-flex flex-column gap-2 text-secondary small mt-3">
                 <div className="d-flex align-items-center gap-2">
                    <FaMapMarkerAlt size={14} className="text-warning"/> <span>{footerData.address}</span>
                 </div>
                 <div className="d-flex align-items-center gap-2">
                    <FaPhoneAlt size={14} className="text-warning"/> <span>{footerData.phone}</span>
                 </div>
                 <div className="d-flex align-items-center gap-2">
                    <FaEnvelope size={14} className="text-warning"/> <span>{footerData.email}</span>
                 </div>
              </div>

              <div className="d-flex gap-3 mt-4">
                {footerData.socials?.instagram && <a href={footerData.socials.instagram} target="_blank" rel="noreferrer" className="text-light hover-text-warning"><FaInstagram size={20} /></a>}
                {footerData.socials?.facebook && <a href={footerData.socials.facebook} target="_blank" rel="noreferrer" className="text-light hover-text-warning"><FaFacebook size={20} /></a>}
                {footerData.socials?.twitter && <a href={footerData.socials.twitter} target="_blank" rel="noreferrer" className="text-light hover-text-warning"><FaTwitter size={20} /></a>}
                {footerData.socials?.pinterest && <a href={footerData.socials.pinterest} target="_blank" rel="noreferrer" className="text-light hover-text-warning"><FaPinterest size={20} /></a>}
              </div>
            </Col>

            {/* 2. QUICK LINKS */}
            <Col md={2} xs={6}>
              <h6 className="text-uppercase fw-bold mb-3 tracking-wide text-white">Quick Links</h6>
              <ul className="list-unstyled text-secondary small d-flex flex-column gap-2">
                <li><Link to="/" className="text-decoration-none text-secondary hover-text-white transition-all">Home</Link></li>
                <li><span onClick={() => handleShopLink('All')} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">New Arrivals</span></li>
                <li><span onClick={() => handleShopLink('Sarees')} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">Sarees</span></li>
                <li><span onClick={() => handleShopLink('Men')} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">Men's Collection</span></li>
                <li><span onClick={() => handleScrollTo('about')} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">About Us</span></li>
              </ul>
            </Col>

            {/* 3. SUPPORT */}
            <Col md={2} xs={6}>
              <h6 className="text-uppercase fw-bold mb-3 tracking-wide text-white">Support</h6>
              <ul className="list-unstyled text-secondary small d-flex flex-column gap-2">
                <li><Link to="/orders" className="text-decoration-none text-secondary hover-text-white transition-all">Track Order</Link></li>
                <li><Link to="/profile" className="text-decoration-none text-secondary hover-text-white transition-all">My Account</Link></li>
                
                {/* Dynamic Privacy Policy Trigger */}
                <li>
                    <span onClick={() => setShowPrivacy(true)} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">
                        Privacy Policy
                    </span>
                </li>
                
                {/* Dynamic FAQs Trigger */}
                <li>
                    <span onClick={() => setShowFaq(true)} className="text-decoration-none text-secondary hover-text-white cursor-pointer transition-all">
                        FAQs
                    </span>
                </li>
              </ul>
            </Col>

            {/* 4. NEWSLETTER & PAYMENTS */}
            <Col md={4}>
              <h6 className="text-uppercase fw-bold mb-3 tracking-wide text-white">Stay in the Loop</h6>
              <p className="text-secondary small">{footerData.newsletterText}</p>
              
              <Form className="d-flex gap-2 mb-4" onSubmit={handleSubscribe}>
                <Form.Control 
                  type="email" 
                  placeholder="Enter your email" 
                  className="rounded-0 bg-dark text-light border-secondary shadow-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button type="submit" variant="light" className="rounded-0 px-4 fw-bold">JOIN</Button>
              </Form>

              <h6 className="text-uppercase fw-bold mb-2 tracking-wide text-white-50" style={{fontSize: '0.75rem'}}>100% Secure Payments</h6>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                  <FaGooglePay size={38} className="text-light border border-secondary rounded p-1" title="Google Pay"/>
                  <FaCcVisa size={32} className="text-light" title="Visa"/>
                  <FaCcMastercard size={32} className="text-light" title="Mastercard"/>
                  <Badge bg="secondary" className="border rounded-0 px-2 fw-normal" style={{fontSize:'0.75rem'}}>UPI</Badge>
                  <Badge bg="secondary" className="border rounded-0 px-2 fw-normal" style={{fontSize:'0.75rem'}}>PhonePe</Badge>
                  <Badge bg="secondary" className="border rounded-0 px-2 fw-normal" style={{fontSize:'0.75rem'}}>Paytm</Badge>
              </div>
            </Col>
          </Row>
          
          <hr className="border-secondary my-4" />
          
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center text-secondary small">
            <p className="m-0">&copy; {new Date().getFullYear()} {footerData.brandName || (footerData.brandPart1 ? `${footerData.brandPart1} ${footerData.brandPart2}` : 'Dream Boutique')}. All Rights Reserved.</p>
            <p className="m-0">Developed with ❤️ by <span className="text-warning">Arpit Singh Yadav</span></p>
          </div>
        </Container>
      </footer>

      {/* ✅ PRIVACY POLICY MODAL */}
      <Modal show={showPrivacy} onHide={() => setShowPrivacy(false)} size="lg" centered scrollable>
        <Modal.Header closeButton className="border-0">
          <Modal.Title className="fw-bold" style={{fontFamily: 'Playfair Display'}}>Privacy Policy</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-secondary" style={{lineHeight: '1.8', whiteSpace: 'pre-line'}}>
          {footerData.privacyPolicy}
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="dark" onClick={() => setShowPrivacy(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* ✅ FAQ MODAL */}
      <Modal show={showFaq} onHide={() => setShowFaq(false)} size="lg" centered scrollable>
        <Modal.Header closeButton className="border-0">
          <Modal.Title className="fw-bold" style={{fontFamily: 'Playfair Display'}}>Frequently Asked Questions</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Accordion flush>
            {footerData.faqs && footerData.faqs.length > 0 ? (
                footerData.faqs.map((faq, index) => (
                    <Accordion.Item eventKey={index.toString()} key={index}>
                      <Accordion.Header>{faq.q}</Accordion.Header>
                      <Accordion.Body className="small text-secondary">
                        {faq.a}
                      </Accordion.Body>
                    </Accordion.Item>
                ))
            ) : (
                <p className="text-center text-muted">No FAQs available yet.</p>
            )}
          </Accordion>
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="dark" onClick={() => setShowFaq(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default Footer;