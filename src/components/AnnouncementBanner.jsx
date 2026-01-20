import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Badge, Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';

// --- SVG ICONS ---
const TicketIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
    <path d="M0 4.5A1.5 1.5 0 0 1 1.5 3h13A1.5 1.5 0 0 1 16 4.5V6a.5.5 0 0 1-.5.5 1.5 1.5 0 0 0 0 3 .5.5 0 0 1 .5.5v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 11.5V10a.5.5 0 0 1 .5-.5 1.5 1.5 0 0 0 0-3A.5.5 0 0 1 0 6V4.5ZM1.5 4a.5.5 0 0 0-.5.5v1.05a2.5 2.5 0 0 1 0 4.9v1.05a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-1.05a2.5 2.5 0 0 1 0-4.9V4.5a.5.5 0 0 0-.5-.5h-13Z"/>
  </svg>
);

const AnnouncementBanner = () => {
  const { currentUser } = useAuth();
  const [saleData, setSaleData] = useState(null);
  const [exclusiveCoupons, setExclusiveCoupons] = useState([]);
  const [isSaleActive, setIsSaleActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [loading, setLoading] = useState(true);

  // --- Fetch Data ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Fetch Sale Data
        const saleSnap = await getDoc(doc(db, 'sales', 'currentSale'));
        if (saleSnap.exists() && saleSnap.data().isActive) {
          setSaleData(saleSnap.data());
        }

        // 2. Fetch Exclusive Coupons (Simulating index fix by filtering in JS)
        const q = query(collection(db, 'coupons'), where('isActive', '==', true));
        const couponSnap = await getDocs(q);
        
        // Filter logic: Usage Limit <= 50 AND Usage Count < Limit
        const validCoupons = couponSnap.docs
            .map(doc => doc.data())
            .filter(c => c.usageLimit <= 50 && c.usageCount < c.usageLimit)
            .slice(0, 2); // Sirf top 2 coupons dikhayenge taaki banner patla rahe

        setExclusiveCoupons(validCoupons);

      } catch (error) {
        console.error("Banner Data Error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- Timer Logic ---
  useEffect(() => {
    if (!saleData) return;
    const checkStatus = () => {
        const now = new Date();
        const end = new Date(saleData.endDate);
        const start = new Date(saleData.startDate);

        if (now >= start && now <= end) {
            setIsSaleActive(true);
        } else {
            setIsSaleActive(false);
            if (now < start) {
                // Countdown to start
                const diff = start - now;
                setTimeLeft(calculateTime(diff));
            }
        }
    };
    const timer = setInterval(checkStatus, 1000);
    checkStatus();
    return () => clearInterval(timer);
  }, [saleData]);

  const calculateTime = (ms) => ({
      days: Math.floor(ms / (1000 * 60 * 60 * 24)),
      hours: Math.floor((ms / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((ms / 1000 / 60) % 60),
      seconds: Math.floor((ms / 1000) % 60),
  });

  const copyCode = (code) => {
      navigator.clipboard.writeText(code);
      alert(`Code ${code} copied!`);
  };

  if (loading || (!saleData && exclusiveCoupons.length === 0)) return null;

  return (
    <section className="bg-dark text-white position-relative overflow-hidden py-3 shadow-lg border-bottom border-warning">
      {/* Background Effect */}
      <div className="position-absolute top-0 start-0 w-100 h-100 bg-gradient opacity-50" style={{background: 'linear-gradient(45deg, #2c3e50, #000000)'}}></div>
      
      <Container className="position-relative z-2">
        <Row className="align-items-center g-3">
            
            {/* --- LEFT SIDE: SALE INFO (Compact) --- */}
            <Col lg={4} md={12} className="text-center text-lg-start border-end border-secondary border-opacity-25 pe-lg-4">
                {saleData ? (
                    <>
                        <Badge bg="warning" text="dark" className="mb-2 text-uppercase letter-spacing-2">
                            {isSaleActive ? 'Live Now' : 'Coming Soon'}
                        </Badge>
                        <h3 className="fw-bold mb-1 text-white" style={{fontFamily: 'Playfair Display'}}>
                            {saleData.saleName}
                        </h3>
                        {isSaleActive ? (
                            <Link to="/shop" className="btn btn-sm btn-outline-light rounded-pill px-4 mt-2 fw-bold">
                                Shop Sale <i className="bi bi-arrow-right ms-1"></i>
                            </Link>
                        ) : (
                            <div className="d-flex justify-content-center justify-content-lg-start gap-2 mt-2">
                                {Object.entries(timeLeft).map(([unit, val]) => (
                                    val > 0 && <span key={unit} className="badge bg-secondary fw-normal">{val}{unit[0]}</span>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <h4 className="fw-bold mb-0">Welcome to Dream Boutique</h4>
                )}
            </Col>

            {/* --- RIGHT SIDE: EXCLUSIVE REWARDS (Horizontal List) --- */}
            <Col lg={8} md={12}>
                <div className="d-flex flex-column flex-md-row align-items-center justify-content-lg-end gap-3">
                    
                    {/* Label */}
                    <div className="text-center text-lg-end d-none d-lg-block" style={{minWidth: '120px'}}>
                        <h6 className="fw-bold text-warning mb-0 text-uppercase small">Exclusive<br/>Rewards</h6>
                    </div>

                    {/* Coupons Cards (Side by Side) */}
                    {exclusiveCoupons.length > 0 ? (
                        exclusiveCoupons.map((coupon, idx) => (
                            <Card key={idx} className="bg-white text-dark border-0 shadow-sm overflow-hidden" style={{minWidth: '240px', maxWidth: '100%'}}>
                                <Card.Body className="p-2 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-2">
                                        <div className="bg-warning bg-opacity-10 p-2 rounded-circle text-warning">
                                            <TicketIcon />
                                        </div>
                                        <div>
                                            <div className="fw-bold small">{coupon.code}</div>
                                            <div className="text-muted" style={{fontSize: '0.7rem'}}>
                                                {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                                            </div>
                                        </div>
                                    </div>
                                    <Button 
                                        size="sm" 
                                        variant="dark" 
                                        className="py-1 px-2 ms-2" 
                                        style={{fontSize: '0.7rem'}}
                                        onClick={() => copyCode(coupon.code)}
                                    >
                                        Copy
                                    </Button>
                                </Card.Body>
                                <div className="progress" style={{height: '3px'}}>
                                    <div 
                                        className="progress-bar bg-warning" 
                                        style={{width: `${(coupon.usageCount / coupon.usageLimit) * 100}%`}}
                                    ></div>
                                </div>
                            </Card>
                        ))
                    ) : (
                        <div className="text-white-50 small fst-italic">No exclusive coupons available right now.</div>
                    )}
                </div>
            </Col>

        </Row>
      </Container>
    </section>
  );
};

export default AnnouncementBanner;