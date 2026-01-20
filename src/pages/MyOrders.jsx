import React, { useEffect, useState } from 'react';
import { Container, Card, Badge, Spinner, Row, Col, Button } from 'react-bootstrap';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { FaBoxOpen, FaExternalLinkAlt } from 'react-icons/fa';

const MyOrders = () => {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!currentUser) return;
      try {
        const q = query(
          collection(db, 'orders'),
          where('userId', '==', currentUser.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [currentUser]);

  // ✅ TRACKING URL GENERATOR
  const getTrackingUrl = (courier, trackingId) => {
    if (!trackingId) return "#";
    switch (courier) {
        case 'BlueDart': return `https://www.bluedart.com/tracking`; 
        case 'Ekart': return `https://ekartlogistics.com/track/${trackingId}`;
        case 'Delhivery': return `https://www.delhivery.com/track/package/${trackingId}`;
        default: return `https://t.17track.net/en#nums=${trackingId}`;
    }
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border"/></div>;

  return (
    <div className="bg-light min-vh-100 py-5">
      <Container>
        <h2 className="fw-bold mb-4" style={{fontFamily: 'Playfair Display'}}>My Orders</h2>
        
        {orders.length === 0 ? (
           <div className="text-center py-5">
              <FaBoxOpen className="text-muted display-1 mb-3"/>
              <h4>No orders yet</h4>
              <Button href="/shop" variant="dark" className="mt-2">Start Shopping</Button>
           </div>
        ) : (
           <Row className="g-4">
             {orders.map(order => (
               <Col md={12} key={order.id}>
                 <Card className="border-0 shadow-sm">
                    <Card.Header className="bg-white py-3 d-flex justify-content-between align-items-center">
                        <div>
                            <span className="fw-bold text-uppercase me-2">Order #{order.id.slice(0,8)}</span>
                            <Badge bg={order.status === 'Delivered' ? 'success' : order.status === 'Cancelled' ? 'danger' : 'warning'}>
                                {order.status}
                            </Badge>
                        </div>
                        <span className="text-muted small">
                            {order.createdAt ? new Date(order.createdAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                        </span>
                    </Card.Header>
                    
                    <Card.Body>
                        <Row>
                            <Col md={8}>
                                {order.items.map((item, idx) => (
                                    <div key={idx} className="d-flex align-items-center gap-3 mb-3">
                                        <img src={item.image} alt={item.name} style={{width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px'}}/>
                                        <div>
                                            <h6 className="m-0 fw-bold">{item.name}</h6>
                                            <small className="text-muted">Qty: {item.quantity} | Size: {item.selectedSize}</small>
                                        </div>
                                    </div>
                                ))}
                            </Col>

                            <Col md={4} className="border-start">
                                <div className="mb-3">
                                    <small className="text-muted text-uppercase fw-bold">Total</small>
                                    <h4 className="fw-bold">₹{order.totalAmount}</h4>
                                </div>
                                
                                {order.status === 'Shipped' && order.trackingId && (
                                    <div className="bg-light p-3 rounded border">
                                        <small className="text-muted d-block mb-1">Shipped via <strong>{order.courier}</strong></small>
                                        <div className="d-flex align-items-center justify-content-between">
                                            <code className="fs-6 text-dark">{order.trackingId}</code>
                                            <Button 
                                                variant="dark" 
                                                size="sm" 
                                                href={getTrackingUrl(order.courier, order.trackingId)} 
                                                target="_blank"
                                                className="d-flex align-items-center gap-1"
                                            >
                                                Track <FaExternalLinkAlt size={10}/>
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </Col>
                        </Row>
                    </Card.Body>
                 </Card>
               </Col>
             ))}
           </Row>
        )}
      </Container>
    </div>
  );
};

export default MyOrders;