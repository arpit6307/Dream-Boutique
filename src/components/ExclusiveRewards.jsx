import React, { useState, useEffect } from 'react';
import { Button, Badge, Offcanvas } from 'react-bootstrap';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore'; // ✅ Added doc, getDoc
import { db } from '../firebase/config';
import { FaCopy, FaFire, FaGift, FaChevronRight, FaTimes } from 'react-icons/fa';

const ExclusiveRewards = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [isVisible, setIsVisible] = useState(false); // ✅ Visibility State

  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);

  useEffect(() => {
    const fetchSettingsAndCoupons = async () => {
      try {
        // 1. Fetch Admin Settings
        const settingsRef = doc(db, 'settings', 'exclusiveRewards');
        const settingsSnap = await getDoc(settingsRef);
        
        // Agar settings nahi hain ya 'isVisible' false hai, toh band kar do
        if (!settingsSnap.exists() || !settingsSnap.data().isVisible) {
            setLoading(false);
            return; 
        }

        setIsVisible(true);
        const selectedCodes = settingsSnap.data().selectedCoupons || [];

        // 2. Fetch Coupons if visible
        if (selectedCodes.length > 0) {
            const q = query(collection(db, 'coupons'), where('isActive', '==', true));
            const snap = await getDocs(q);
            
            // Filter only Selected Coupons
            const filteredCoupons = snap.docs
                .map(doc => doc.data())
                .filter(c => selectedCodes.includes(c.code)); // ✅ Sirf Selected dikhao

            setCoupons(filteredCoupons);
        }

      } catch (error) {
        console.error("Error fetching rewards:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettingsAndCoupons();
  }, []);

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    alert(`Code ${code} Copied!`);
  };

  // ✅ Agar Loading hai ya Button OFF hai ya Coupons Empty hain -> Return Null
  if (loading || !isVisible || coupons.length === 0) return null;

  return (
    <>
      {/* 1. FLOATING SIDE TRIGGER BUTTON */}
      <div 
        className="position-fixed top-50 start-0 translate-middle-y z-3" 
        style={{ marginLeft: show ? '350px' : '0', transition: 'margin 0.3s ease' }} 
      >
        <Button 
            variant="warning" 
            onClick={handleShow}
            className="rounded-end-pill py-3 ps-2 pe-3 shadow-lg d-flex align-items-center gap-2 border border-light"
            style={{ 
                writingMode: 'vertical-rl', 
                textOrientation: 'mixed', 
                transform: 'rotate(180deg)',
                borderLeft: 'none'
            }}
        >
            <FaGift size={20} className="mb-2 text-dark" style={{transform: 'rotate(90deg)'}}/> 
            <span className="fw-bold text-dark tracking-wide" style={{ letterSpacing: '2px' }}>EXCLUSIVE REWARDS</span>
            <FaChevronRight size={16} className="mt-2 text-dark" style={{transform: 'rotate(90deg)'}}/>
        </Button>
      </div>

      {/* 2. SIDEBAR DRAWER */}
      <Offcanvas 
        show={show} 
        onHide={handleClose} 
        placement="start" 
        className="bg-dark text-white border-end border-warning"
        style={{ width: '380px' }}
      >
        <Offcanvas.Header className="border-bottom border-secondary border-opacity-25 bg-black bg-opacity-50">
          <Offcanvas.Title className="fw-bold" style={{ fontFamily: 'Playfair Display' }}>
            <span className="text-warning">VIP</span> Rewards
          </Offcanvas.Title>
          <Button variant="link" onClick={handleClose} className="text-white p-0">
             <FaTimes size={24} />
          </Button>
        </Offcanvas.Header>

        <Offcanvas.Body className="p-0 custom-scrollbar" style={{ background: '#111' }}>
            <div className="p-4 text-center bg-gradient bg-opacity-10" style={{background: 'linear-gradient(to bottom, #1a1a1a, #000)'}}>
                <p className="small text-secondary mb-0">Unlock limited edition coupons reserved for our elite shoppers.</p>
            </div>

            <div className="p-3 d-flex flex-column gap-3">
                {coupons.map((coupon, index) => (
                    <div key={index} className="ticket-card position-relative p-3 text-white" style={{ background: 'linear-gradient(145deg, #222, #000)', border: '1px solid #333', borderRadius: '12px', overflow: 'hidden' }}>
                        <div className="position-absolute top-0 start-0 w-100 h-100 border border-warning opacity-25 rounded-3 pointer-events-none"></div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <Badge bg="danger" className="d-flex align-items-center gap-1" style={{fontSize: '0.65rem'}}>
                                <FaFire /> {coupon.usageLimit - coupon.usageCount} Left
                            </Badge>
                            <small className="text-muted fw-bold" style={{fontSize: '0.6rem'}}>LIMITED</small>
                        </div>
                        <div className="d-flex align-items-center justify-content-between dashed-border py-2 my-2 border-top border-bottom border-secondary border-opacity-25">
                            <div>
                                <h4 className="fw-bold text-warning mb-0 letter-spacing-1">{coupon.code}</h4>
                                <div className="text-white-50 x-small text-uppercase">
                                    {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                                </div>
                            </div>
                            <Button size="sm" variant="outline-warning" className="rounded-pill px-3 fw-bold" onClick={() => copyCode(coupon.code)}>
                                <FaCopy />
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
};

export default ExclusiveRewards;