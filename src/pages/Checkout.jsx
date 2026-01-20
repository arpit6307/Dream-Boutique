import React, { useState } from 'react';
import { Container, Row, Col, Form, Button, Card, Alert, Modal, Spinner } from 'react-bootstrap'; // ✅ Spinner Added
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { collection, addDoc, serverTimestamp, runTransaction, doc } from 'firebase/firestore'; 
import { FaLock, FaCheckCircle, FaTag } from 'react-icons/fa';
import confetti from 'canvas-confetti'; 

const Checkout = () => {
  // ✅ cartLoading add kiya taaki blank screen na aaye
  const { cartItems, clearCartDB, loading: cartLoading } = useCart(); 
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { discount = 0, couponCode = '', finalTotal: cartTotal = 0, shippingCost = 0 } = location.state || {};

  // Local state for Order Processing
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  // Calculations (Fallback logic agar state na mile)
  const cartSubtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const appliedShipping = location.state ? shippingCost : (cartSubtotal > 1999 ? 0 : 99); 
  const finalAmount = location.state ? cartTotal : (cartSubtotal + appliedShipping);

  const [formData, setFormData] = useState({
    fullName: '', phone: '', address: '', city: '', state: '', pincode: '', paymentMethod: 'COD'
  });

  // ✅ FIX 1: Agar Cart data abhi load ho raha hai, toh Spinner dikhao (Redirect mat karo)
  if (cartLoading) {
    return (
        <Container className="py-5 text-center" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Spinner animation="border" variant="dark" />
            <p className="ms-3 mb-0 fw-bold">Loading Checkout...</p>
        </Container>
    );
  }

  // ✅ FIX 2: Agar load hone ke baad bhi cart empty hai, tab Shop par bhejo
  if (cartItems.length === 0 && !showSuccessModal) return <Navigate to="/shop" />;
  if (!currentUser) return <Navigate to="/login" />;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // Firecracker Function
  const fireRealisticConfetti = () => {
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
      const randomInRange = (min, max) => Math.random() * (max - min) + min;

      const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
      }, 250);
  };

  // ✅ MAIN ORDER FUNCTION
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setPlacingOrder(true); // Loading start
    setError('');

    try {
      // 🔥 Transaction: Order Create + Stock Update
      await runTransaction(db, async (transaction) => {
        
        // 1. Stock Check (Sab items ka stock check karo)
        for (const item of cartItems) {
           const productRef = doc(db, 'products', item.id);
           const productDoc = await transaction.get(productRef);
           
           if (!productDoc.exists()) {
             throw new Error(`Product "${item.name}" no longer exists!`);
           }
           
           const data = productDoc.data();
           
           // Simple Stock Check
           if (data.inStock === false) {
              throw new Error(`Sorry, "${item.name}" is currently Out of Stock.`);
           }
        }

        // 2. Create Order Reference
        const newOrderRef = doc(collection(db, 'orders'));
        const orderData = {
            userId: currentUser.uid,
            userEmail: currentUser.email,
            items: cartItems, // Cart ke items
            amount: finalAmount,
            subtotal: cartSubtotal,
            discount: discount,
            couponApplied: couponCode,
            shippingFee: appliedShipping,
            shippingAddress: formData,
            status: 'Processing',
            createdAt: serverTimestamp(),
            paymentStatus: formData.paymentMethod === 'COD' ? 'Pending' : 'Paid'
        };

        // 3. Save Order
        transaction.set(newOrderRef, orderData);
      });

      // ✅ Transaction Success hone par hi Cart Clear karo
      await clearCartDB(); 
      
      setShowSuccessModal(true);
      fireRealisticConfetti();
      
      // 5-6 seconds baad redirect
      setTimeout(() => {
          navigate('/orders');
      }, 6000);

    } catch (err) {
      console.error("Order Error:", err);
      setError("Failed to place order: " + err.message);
      setPlacingOrder(false); // Stop loading if error
    }
  };

  return (
    <Container className="py-5">
      {/* Success Modal */}
      <Modal show={showSuccessModal} centered backdrop="static" keyboard={false}>
          <Modal.Body className="text-center p-5">
              <div className="mb-4 text-success display-1"><FaCheckCircle /></div>
              <h2 className="fw-bold" style={{fontFamily: 'Playfair Display'}}>Order Confirmed!</h2>
              <p className="text-muted">Thank you for shopping with Dream Boutique.</p>
              <p className="small text-muted">Redirecting you to orders...</p>
          </Modal.Body>
      </Modal>

      <h2 className="fw-bold mb-4 display-6" style={{ fontFamily: 'Playfair Display, serif' }}>Checkout</h2>
      {error && <Alert variant="danger">{error}</Alert>}

      <Row className="g-5">
        <Col lg={7}>
          <Card className="border-0 shadow-sm mb-4">
            <Card.Header className="bg-white py-3"><h5 className="mb-0 fw-bold">Shipping Details</h5></Card.Header>
            <Card.Body className="p-4">
              <Form onSubmit={handlePlaceOrder} id="checkout-form">
                <Row>
                  <Col md={6} className="mb-3"><Form.Control type="text" name="fullName" placeholder="Full Name" required onChange={handleChange} /></Col>
                  <Col md={6} className="mb-3"><Form.Control type="tel" name="phone" placeholder="Phone" required onChange={handleChange} /></Col>
                </Row>
                <Form.Group className="mb-3"><Form.Control as="textarea" rows={2} name="address" placeholder="Address" required onChange={handleChange} /></Form.Group>
                <Row>
                    <Col md={4} className="mb-3"><Form.Control type="text" name="city" placeholder="City" required onChange={handleChange} /></Col>
                    <Col md={4} className="mb-3"><Form.Control type="text" name="state" placeholder="State" required onChange={handleChange} /></Col>
                    <Col md={4} className="mb-3"><Form.Control type="text" name="pincode" placeholder="Zip" required onChange={handleChange} /></Col>
                </Row>
                <h5 className="fw-bold mt-4 mb-3">Payment Method</h5>
                <Form.Check type="radio" label="Cash on Delivery (COD)" name="paymentMethod" value="COD" checked={formData.paymentMethod === 'COD'} onChange={handleChange} className="mb-2" />
                <Form.Check type="radio" label="UPI / Online" name="paymentMethod" value="ONLINE" disabled />
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="border-0 shadow-sm bg-light">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-4">Order Summary</h5>
              {cartItems.map((item) => (
                <div key={`${item.id}-${item.selectedSize}`} className="d-flex justify-content-between mb-2 small">
                  <span>{item.name} x {item.quantity}</span>
                  <span>₹{item.price * item.quantity}</span>
                </div>
              ))}
              <hr />
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Subtotal</span>
                <span>₹{cartSubtotal}</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Shipping</span>
                <span>₹{appliedShipping}</span>
              </div>
              
              {discount > 0 && (
                  <div className="d-flex justify-content-between mb-2 text-success">
                    <span><FaTag /> Discount ({couponCode})</span>
                    <span>- ₹{discount}</span>
                  </div>
              )}

              <hr />
              <div className="d-flex justify-content-between mb-4">
                <span className="fw-bold fs-5">Total Amount</span>
                <span className="fw-bold fs-5">₹{finalAmount}</span>
              </div>

              <Button variant="dark" className="w-100 py-3 fw-bold text-uppercase rounded-0" type="submit" form="checkout-form" disabled={placingOrder}>
                {placingOrder ? "Processing..." : `Place Order • ₹${finalAmount}`}
              </Button>
              <div className="text-center text-muted small mt-3"><FaLock className="me-1" /> SSL Encrypted Payment</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Checkout;