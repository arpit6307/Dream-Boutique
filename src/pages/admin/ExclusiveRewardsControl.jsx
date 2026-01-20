import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, Badge } from 'react-bootstrap';
import { doc, getDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config'; 
import { FaGem, FaSave, FaCheckCircle, FaBars, FaTicketAlt, FaInfoCircle } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext'; // Assuming you have Toast context like AddProduct

// Components
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';

const ExclusiveRewardsControl = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true); // Matches AddProduct style
  const { showToast } = useToast(); // Use Toast if available, else replace with alert

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  
  // Settings State
  const [isVisible, setIsVisible] = useState(false); 
  const [selectedCoupons, setSelectedCoupons] = useState([]); 

  // Data State
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // 1. Fetch Settings
      const settingsRef = doc(db, 'settings', 'exclusiveRewards');
      const settingsSnap = await getDoc(settingsRef);
      
      if (settingsSnap.exists()) {
        const data = settingsSnap.data();
        setIsVisible(data.isVisible || false);
        setSelectedCoupons(data.selectedCoupons || []);
      }

      // 2. Fetch Coupons
      const q = query(collection(db, 'coupons'), where('isActive', '==', true));
      const couponsSnap = await getDocs(q);
      const couponsList = couponsSnap.docs.map(doc => doc.data());
      setAvailableCoupons(couponsList);

    } catch (error) {
      console.error("Error loading data:", error);
      setMsg({ type: 'danger', text: 'Failed to load data.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckboxChange = (code) => {
    if (selectedCoupons.includes(code)) {
      setSelectedCoupons(selectedCoupons.filter(c => c !== code));
    } else {
      setSelectedCoupons([...selectedCoupons, code]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const settingsRef = doc(db, 'settings', 'exclusiveRewards');
      await setDoc(settingsRef, {
        isVisible,
        selectedCoupons
      });
      // Use standard alert if showToast context isn't wrapped perfectly here, or use setMsg
      setMsg({ type: 'success', text: 'Settings Updated Successfully!' });
    } catch (error) {
      console.error("Error saving:", error);
      setMsg({ type: 'danger', text: 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      
      {/* 1. Sidebar */}
      <AdminSidebar open={sidebarOpen} />

      {/* 2. Main Content Wrapper */}
      <div 
        className="flex-grow-1 d-flex flex-column transition-all"
        style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}
      >
        <div className="p-4 flex-grow-1">
            
            {/* --- Header Section (Matching AddProduct) --- */}
            <div className="d-flex justify-content-between align-items-center mb-5">
                 <div className="d-flex align-items-center gap-3">
                    <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                      <FaBars />
                    </Button>
                    <div>
                      <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>
                        Exclusive Rewards Control
                      </h3>
                      <small className="text-muted">
                        Manage the VIP floating sidebar and coupons
                      </small>
                    </div>
                 </div>
                 
                 {/* Save Button in Header */}
                 <Button variant="dark" className="shadow fw-bold text-uppercase px-4" onClick={handleSave} disabled={saving}>
                    {saving ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Changes</>}
                 </Button>
            </div>

            {msg && <Alert variant={msg.type} onClose={() => setMsg('')} dismissible className="shadow-sm border-0 mb-4 fw-bold">{msg.text}</Alert>}

            {/* Warning if ON but Empty */}
            {isVisible && selectedCoupons.length === 0 && (
                <Alert variant="warning" className="fw-bold shadow-sm border-0 d-flex align-items-center">
                    <FaInfoCircle className="me-2 fs-4" />
                    <div>
                        <strong>Attention Needed:</strong> You have enabled the widget, but NO coupons are selected! The button will stay hidden on the site until you select at least one coupon.
                    </div>
                </Alert>
            )}

            {loading ? (
                <div className="text-center py-5"><Spinner animation="border" /></div>
            ) : (
                <Row className="g-4">
                    
                    {/* LEFT COL: Visibility & Status */}
                    <Col lg={4}>
                        <Card className="border-0 shadow-sm h-100">
                            <Card.Body className="p-4">
                                <h5 className="fw-bold mb-4 text-uppercase text-muted small">Widget Settings</h5>
                                
                                <div className="bg-light p-3 rounded border mb-3">
                                    <Form.Check 
                                        type="switch"
                                        id="visibility-switch"
                                        label={<span className="fw-bold text-dark">Enable Floating Button</span>}
                                        checked={isVisible}
                                        onChange={(e) => setIsVisible(e.target.checked)}
                                        className="custom-switch fs-5"
                                    />
                                    <p className="text-muted small mt-2 mb-0">
                                        Toggle this to Show/Hide the "Exclusive Rewards" button on the left side of your shop.
                                    </p>
                                </div>

                                <div className="d-flex align-items-center gap-2 mt-4">
                                    <span className="text-muted small fw-bold">Current Status:</span>
                                    {isVisible ? (
                                        <Badge bg="success" className="px-3 py-2 rounded-pill">ACTIVE</Badge>
                                    ) : (
                                        <Badge bg="secondary" className="px-3 py-2 rounded-pill">DISABLED</Badge>
                                    )}
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* RIGHT COL: Coupon Selection */}
                    <Col lg={8}>
                        <Card className="border-0 shadow-sm h-100">
                            <Card.Header className="bg-white py-3 border-bottom">
                                <h5 className="fw-bold m-0 text-uppercase text-muted small">Select Coupons to Display</h5>
                            </Card.Header>
                            <Card.Body className="p-4">
                                {availableCoupons.length === 0 ? (
                                    <div className="text-center text-muted py-5">
                                        <FaTicketAlt size={40} className="mb-3 opacity-25"/>
                                        <p>No active coupons found.<br/>Go to "Coupons" page to create some first.</p>
                                    </div>
                                ) : (
                                    <Row className="g-3">
                                        {availableCoupons.map((coupon) => (
                                            <Col md={6} xl={4} key={coupon.code}>
                                                <div 
                                                    className={`p-3 border rounded position-relative h-100 cursor-pointer transition-all ${selectedCoupons.includes(coupon.code) ? 'bg-warning bg-opacity-10 border-warning shadow-sm' : 'bg-white hover-shadow'}`}
                                                    onClick={() => handleCheckboxChange(coupon.code)}
                                                    style={{cursor: 'pointer', transition: 'all 0.2s ease'}}
                                                >
                                                    {selectedCoupons.includes(coupon.code) && (
                                                        <div className="position-absolute top-0 end-0 m-2 text-warning animate__animated animate__fadeIn">
                                                            <FaCheckCircle size={20} />
                                                        </div>
                                                    )}
                                                    
                                                    <h5 className="fw-bold mb-1 font-monospace">{coupon.code}</h5>
                                                    <Badge bg="dark" className="mb-2">
                                                        {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                                                    </Badge>
                                                    
                                                    <div className="d-flex justify-content-between text-muted x-small mt-2 border-top pt-2">
                                                        <span>Limit: <strong>{coupon.usageLimit}</strong></span>
                                                        <span>Used: <strong>{coupon.usageCount}</strong></span>
                                                    </div>
                                                </div>
                                            </Col>
                                        ))}
                                    </Row>
                                )}
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            )}

        </div>

        {/* 3. Footer */}
        <AdminFooter />
      </div>

      <style>
        {`
            .hover-shadow:hover {
                box-shadow: 0 4px 15px rgba(0,0,0,0.05);
                transform: translateY(-2px);
            }
            .transition-all {
                transition: all 0.2s ease;
            }
        `}
      </style>
    </div>
  );
};

export default ExclusiveRewardsControl;