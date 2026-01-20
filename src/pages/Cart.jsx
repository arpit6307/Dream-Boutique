import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Card, Form, InputGroup, Image, Alert, Spinner, ProgressBar } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { FaTrash, FaShoppingCart, FaArrowRight, FaTag, FaCheckCircle, FaExclamationCircle, FaMinus, FaPlus, FaTruck, FaShieldAlt } from 'react-icons/fa';
import { useCart } from '../context/CartContext'; 
import { useAuth } from '../context/AuthContext'; 

const Cart = () => {
  // ✅ Context se data lo
  const { cartItems, removeFromCart, updateQuantity, loading: cartLoading } = useCart();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // --- State for Coupon & Shipping ---
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState({ amount: 0, type: '', value: 0, code: '' });
  const [couponMsg, setCouponMsg] = useState({ type: '', text: '' });
  const [loadingCoupon, setLoadingCoupon] = useState(false);
  
  // ✅ Shipping Rules from Admin Panel
  const [shippingRules, setShippingRules] = useState({ threshold: 1999, cost: 99 });

  // ✅ Effect: Fetch Shipping Settings
  useEffect(() => {
      const fetchShipping = async () => {
          try {
              const docSnap = await getDoc(doc(db, 'settings', 'shipping'));
              if (docSnap.exists()) {
                  const data = docSnap.data();
                  setShippingRules({ 
                      threshold: Number(data.freeShippingThreshold) || 1999, 
                      cost: Number(data.shippingCost) || 99 
                  });
              }
          } catch (e) { 
              console.error("Shipping settings error", e); 
          }
      };
      fetchShipping();
  }, []);

  // Handle Cart Loading
  if (cartLoading) {
    return (
        <Container className="py-5 text-center" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Spinner animation="border" variant="dark" />
            <p className="ms-3 mb-0 fw-bold">Loading Cart...</p>
        </Container>
    );
  }

  // --- Calculations ---
  const subtotal = cartItems.reduce((total, item) => total + (Number(item.price) * Number(item.quantity)), 0);
  
  // ✅ Dynamic Shipping Logic
  const isFreeShipping = subtotal >= shippingRules.threshold;
  const shipping = isFreeShipping ? 0 : shippingRules.cost;
  
  // Progress for Free Shipping
  const progress = Math.min((subtotal / shippingRules.threshold) * 100, 100);

  // Calculate Discount Amount
  let discountAmount = 0;
  if (discount.type === 'percentage') {
      discountAmount = (subtotal * discount.value) / 100;
  } else if (discount.type === 'flat') {
      discountAmount = discount.value;
  }
  
  // Cap discount (Discount shouldn't exceed subtotal)
  discountAmount = Math.min(discountAmount, subtotal);

  // Final Total
  const total = subtotal + shipping - discountAmount;

  // --- Coupon Logic ---
  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    setLoadingCoupon(true);
    setCouponMsg({ type: '', text: '' });

    try {
        const couponRef = doc(db, 'coupons', couponCode.toUpperCase());
        const snap = await getDoc(couponRef);

        if (snap.exists()) {
            const data = snap.data();
            const now = new Date();

            if (!data.isActive) throw new Error("This coupon is inactive.");
            if (data.expiryDate && new Date(data.expiryDate) < now) throw new Error("This coupon has expired.");
            if (data.usageLimit && data.usageCount >= data.usageLimit) throw new Error("Usage limit reached.");
            if (subtotal < data.minOrderValue) throw new Error(`Add items worth ₹${data.minOrderValue - subtotal} more.`); 

            setDiscount({ type: data.type, value: data.value, code: data.code });
            setCouponMsg({ type: 'success', text: `Coupon '${data.code}' Applied!` });
        } else {
            throw new Error("Invalid Coupon Code");
        }
    } catch (error) {
        setDiscount({ amount: 0, type: '', value: 0, code: '' });
        setCouponMsg({ type: 'danger', text: error.message });
    } finally {
        setLoadingCoupon(false);
    }
  };

  const removeCoupon = () => {
      setDiscount({ amount: 0, type: '', value: 0, code: '' });
      setCouponCode('');
      setCouponMsg({ type: '', text: '' });
  };

  // --- Render Empty Cart ---
  if (cartItems.length === 0) {
      return (
          <Container className="py-5 text-center" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div className="mb-4 text-muted opacity-25"><FaShoppingCart size={100}/></div>
              <h3 className="fw-bold mb-3" style={{ fontFamily: 'Playfair Display' }}>Your Bag is Empty</h3>
              <p className="text-muted mb-4">Looks like you haven't added any luxury threads yet.</p>
              <div>
                <Button as={Link} to="/shop" variant="dark" className="px-5 py-2 rounded-pill fw-bold shadow-sm hover-scale">
                    Explore Collection
                </Button>
              </div>
          </Container>
      );
  }

  return (
    <Container className="py-5">
      <div className="mb-4">
          <h2 className="fw-bold display-6" style={{fontFamily: 'Playfair Display'}}>Shopping Bag ({cartItems.length})</h2>
      </div>
      
      <Row className="g-5">
        
        {/* LEFT COLUMN: Cart Items */}
        <Col lg={8}>
            
            {/* Free Shipping Progress Bar */}
            <Card className="border-0 shadow-sm mb-4 overflow-hidden">
                <Card.Body className="p-3 bg-white">
                    <div className="d-flex align-items-center gap-2 mb-2">
                        <FaTruck className={isFreeShipping ? "text-success" : "text-muted"} />
                        <span className="fw-bold small">
                            {isFreeShipping 
                                ? <span className="text-success">You've unlocked FREE Shipping!</span> 
                                : `Add ₹${shippingRules.threshold - subtotal} more for Free Shipping`
                            }
                        </span>
                    </div>
                    <ProgressBar 
                        now={progress} 
                        variant={isFreeShipping ? "success" : "warning"} 
                        style={{height: '6px'}} 
                        className="rounded-pill"
                    />
                </Card.Body>
            </Card>

            <div className="d-flex flex-column gap-3">
                {cartItems.map((item) => (
                    <Card key={item.cartItemId} className="border-0 shadow-sm overflow-hidden">
                        <Card.Body className="p-3">
                            <Row className="align-items-center">
                                {/* Image */}
                                <Col xs={3} sm={2}>
                                    <div className="position-relative bg-light rounded overflow-hidden" style={{paddingTop: '100%'}}>
                                        <Image 
                                            src={item.image} 
                                            alt={item.name} 
                                            className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover" 
                                        />
                                    </div>
                                </Col>
                                
                                {/* Details */}
                                <Col xs={9} sm={6}>
                                    <div className="d-flex justify-content-between align-items-start">
                                        <div>
                                            {/* ✅ FIX: Removed 'text-truncate' so full name is visible */}
                                            <h6 className="mb-1 fw-bold text-dark" style={{ lineHeight: '1.4' }}>
                                                {item.name}
                                            </h6>
                                            
                                            {/* ✅ Visual Color & Size Display */}
                                            <div className="d-flex align-items-center gap-3 mt-2">
                                                {/* Color Indicator */}
                                                <div className="d-flex align-items-center gap-1 bg-light px-2 py-1 rounded border">
                                                    <span 
                                                        className="rounded-circle border" 
                                                        style={{width: '12px', height: '12px', backgroundColor: item.selectedColor || '#000'}}
                                                    ></span>
                                                    <small className="fw-bold" style={{fontSize: '0.75rem'}}>{item.selectedColor || 'N/A'}</small>
                                                </div>
                                                
                                                {/* Size Indicator */}
                                                <div className="bg-light px-2 py-1 rounded border">
                                                    <small className="fw-bold" style={{fontSize: '0.75rem'}}>Size: {item.selectedSize}</small>
                                                </div>
                                            </div>

                                            <div className="fw-bold text-primary mt-2">₹{item.price}</div>
                                        </div>
                                    </div>
                                </Col>

                                {/* Quantity & Remove (Desktop) */}
                                <Col xs={12} sm={4} className="mt-3 mt-sm-0 d-flex justify-content-between align-items-center">
                                    <div className="bg-light d-inline-flex rounded-pill px-2 py-1 border align-items-center">
                                        <Button variant="link" size="sm" className="text-dark p-0 px-2" onClick={() => updateQuantity(item.id, item.selectedSize, item.quantity - 1)} disabled={item.quantity <= 1}>
                                            <FaMinus size={10} />
                                        </Button>
                                        <span className="fw-bold px-2 small">{item.quantity}</span>
                                        <Button variant="link" size="sm" className="text-dark p-0 px-2" onClick={() => updateQuantity(item.id, item.selectedSize, item.quantity + 1)}>
                                            <FaPlus size={10} />
                                        </Button>
                                    </div>
                                    <Button variant="link" className="text-danger p-0 d-block ms-3" onClick={() => removeFromCart(item.id, item.selectedSize)}>
                                        <FaTrash />
                                    </Button>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                ))}
            </div>
        </Col>

        {/* RIGHT COLUMN: Order Summary */}
        <Col lg={4}>
            <Card className="border-0 shadow-lg bg-white sticky-top" style={{ top: '100px', borderRadius: '15px' }}>
                <Card.Body className="p-4">
                    <h5 className="fw-bold mb-4" style={{ fontFamily: 'Playfair Display' }}>Order Summary</h5>
                    
                    <div className="d-flex justify-content-between mb-2">
                        <span className="text-muted">Subtotal</span>
                        <span className="fw-bold">₹{subtotal.toLocaleString()}</span>
                    </div>

                    {/* Display Dynamic Shipping Info */}
                    <div className="d-flex justify-content-between mb-2">
                        <span className="text-muted">Shipping</span>
                        {shipping === 0 ? (
                            <span className="text-success fw-bold">Free <small className="text-muted fw-normal">(Orders &gt; ₹{shippingRules.threshold})</small></span>
                        ) : (
                            <span>₹{shipping}</span>
                        )}
                    </div>

                    {discount.code && (
                        <div className="d-flex justify-content-between mb-2 text-success bg-success bg-opacity-10 p-2 rounded">
                            <span>
                                <FaTag className="me-1"/> {discount.code} 
                                {discount.type === 'percentage' ? ` (${discount.value}%)` : ''}
                            </span>
                            <span className="fw-bold">- ₹{discountAmount.toLocaleString()}</span>
                        </div>
                    )}

                    <hr className="my-3" />

                    <div className="d-flex justify-content-between mb-4">
                        <span className="fs-5 fw-bold">Total Amount</span>
                        <span className="fs-4 fw-bold text-dark">₹{total.toLocaleString()}</span>
                    </div>

                    {/* Coupon Input */}
                    <div className="mb-4">
                        <Form.Label className="small fw-bold text-muted text-uppercase">Have a Coupon?</Form.Label>
                        {!discount.code ? (
                            <div>
                                <InputGroup>
                                    <Form.Control 
                                        placeholder="Enter Code" 
                                        value={couponCode} 
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())} 
                                        className="border-secondary shadow-none"
                                    />
                                    <Button variant="dark" onClick={handleApplyCoupon} disabled={loadingCoupon}>
                                        {loadingCoupon ? <Spinner size="sm" animation="border"/> : 'Apply'}
                                    </Button>
                                </InputGroup>
                                {couponMsg.text && couponMsg.type === 'danger' && (
                                    <div className="text-danger small mt-2 d-flex align-items-center">
                                        <FaExclamationCircle className="me-1"/> {couponMsg.text}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Alert variant="success" className="d-flex justify-content-between align-items-center py-2 mb-0 border-success">
                                <div className="d-flex align-items-center small fw-bold">
                                    <FaCheckCircle className="me-2"/> Coupon Applied!
                                </div>
                                <Button variant="close" size="sm" onClick={removeCoupon} aria-label="Remove Coupon"></Button>
                            </Alert>
                        )}
                    </div>

                    <Button 
                        variant="dark" 
                        size="lg" 
                        className="w-100 fw-bold shadow-sm py-3 text-uppercase"
                        onClick={() => navigate('/checkout', { 
                            state: { 
                                discount: discountAmount, 
                                couponCode: discount.code,
                                shippingCost: shipping, 
                                finalTotal: total 
                            } 
                        })}
                    >
                        Proceed to Checkout <FaArrowRight className="ms-2"/>
                    </Button>

                    <div className="text-center mt-3 text-muted small">
                        <FaShieldAlt className="text-success me-1"/> 100% Secure Checkout
                    </div>

                </Card.Body>
            </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Cart;