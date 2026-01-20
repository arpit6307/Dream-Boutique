import React, { useEffect, useState } from 'react';
import { Container, Card, Badge, Spinner, Row, Col, Button } from 'react-bootstrap';
import { db } from '../firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { FaBoxOpen, FaCalendarAlt, FaShippingFast } from 'react-icons/fa';

const Orders = () => {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      // 1. Agar user login nahi hai, toh load mat karo
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const q = query(
          collection(db, 'orders'),
          where('userId', '==', currentUser.uid)
        );

        const querySnapshot = await getDocs(q);
        const ordersData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        // 2. Sort: Newest First
        ordersData.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

        setOrders(ordersData);
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [currentUser]);

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp.seconds * 1000).toLocaleDateString("en-IN", {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Processing': return 'primary';
      case 'Shipped': return 'warning';
      case 'Delivered': return 'success';
      case 'Cancelled': return 'danger';
      default: return 'secondary';
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center" style={{ minHeight: '60vh' }}>
        <Spinner animation="border" variant="dark" />
        <p className="mt-2">Loading your orders...</p>
      </Container>
    );
  }

  if (orders.length === 0) {
    return (
      <Container className="py-5 text-center" style={{ minHeight: '60vh' }}>
        <FaBoxOpen size={50} className="text-muted mb-3" />
        <h3 className="fw-bold">No Orders Yet</h3>
        <p className="text-muted">You haven't placed any orders yet.</p>
        <Button as={Link} to="/shop" variant="dark" className="px-4 py-2 mt-2 rounded-0 text-uppercase fw-bold">
          Start Shopping
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="fw-bold mb-4 display-6" style={{ fontFamily: 'Playfair Display, serif' }}>My Orders</h2>

      <Row className="g-4">
        {orders.map((order) => (
          <Col md={12} key={order.id}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-white py-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <small className="text-muted text-uppercase d-block mb-1">Order ID</small>
                  <span className="fw-bold text-dark">#{order.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div>
                  <small className="text-muted text-uppercase d-block mb-1">Date Placed</small>
                  <span className="d-flex align-items-center gap-1">
                    <FaCalendarAlt size={12} className="text-secondary" /> {formatDate(order.createdAt)}
                  </span>
                </div>
                <div>
                  <small className="text-muted text-uppercase d-block mb-1">Total Amount</small>
                  <span className="fw-bold text-dark">₹{order.amount}</span>
                </div>
                <div>
                   <Badge bg={getStatusColor(order.status)} className="px-3 py-2 rounded-pill text-uppercase tracking-wide">
                     {order.status}
                   </Badge>
                </div>
              </Card.Header>
              
              <Card.Body className="p-4">
                {order.items && order.items.map((item, index) => (
                  <div key={index} className="d-flex align-items-center gap-3 mb-3 pb-3 border-bottom last-no-border">
                    
                    {/* ✅ FIX: item.images[0] ki jagah item.image use kiya */}
                    <img 
                      src={item.image || 'https://via.placeholder.com/60'} 
                      alt={item.name} 
                      className="rounded"
                      style={{ width: '60px', height: '60px', objectFit: 'cover' }}
                    />
                    
                    <div className="flex-grow-1">
                      <h6 className="mb-1 fw-bold">{item.name}</h6>
                      <small className="text-muted">Size: {item.selectedSize} | Qty: {item.quantity}</small>
                    </div>
                    <div className="fw-bold">₹{item.price * item.quantity}</div>
                  </div>
                ))}
                
                <div className="d-flex justify-content-between align-items-center mt-3 pt-2">
                  <div className="text-muted small">
                     <FaShippingFast className="me-1" /> Payment: {order.paymentStatus}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </Container>
  );
};

export default Orders;