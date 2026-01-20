import React, { useState, useEffect } from 'react';
import { Container, Card, Badge, Spinner, Button } from 'react-bootstrap';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';
import { FaBars, FaShoppingBag, FaBoxOpen, FaClock, FaCheckCircle, FaUser, FaCircle } from 'react-icons/fa';

const LiveActivity = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Listen for Latest Orders (Last 20)
    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(20));
    
    // 2. Listen for Latest Products (Last 20)
    const qProducts = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(20));

    // Combine Data Logic
    const unsubscribeOrders = onSnapshot(qOrders, (orderSnap) => {
      const orderActivities = orderSnap.docs.map(doc => ({
        id: doc.id,
        type: 'order',
        data: doc.data(),
        time: doc.data().createdAt?.seconds * 1000 || Date.now()
      }));

      // Nested Snapshot for Products (To keep both in sync)
      const unsubscribeProducts = onSnapshot(qProducts, (prodSnap) => {
        const productActivities = prodSnap.docs.map(doc => ({
          id: doc.id,
          type: 'product',
          data: doc.data(),
          time: doc.data().createdAt?.seconds * 1000 || Date.now()
        }));

        // Merge & Sort by Time (Newest First)
        const combined = [...orderActivities, ...productActivities].sort((a, b) => b.time - a.time);
        
        setActivities(combined);
        setLoading(false);
      });

      return () => unsubscribeProducts();
    });

    return () => unsubscribeOrders();
  }, []);

  // Format Time Helper
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      
      <AdminSidebar open={sidebarOpen} />

      <div 
        className="flex-grow-1 d-flex flex-column transition-all"
        style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}
      >
        <div className="p-4 flex-grow-1">
          
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-5">
             <div className="d-flex align-items-center gap-3">
                <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                  <FaBars />
                </Button>
                <div>
                  <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Live Activity Feed</h3>
                  <div className="d-flex align-items-center gap-2">
                     <span className="spinner-grow spinner-grow-sm text-success" role="status" aria-hidden="true"></span>
                     <small className="text-muted">Monitoring real-time events...</small>
                  </div>
                </div>
             </div>
          </div>

          {/* Timeline Feed */}
          <Container fluid style={{ maxWidth: '800px' }}>
            {loading ? (
              <div className="text-center py-5">
                 <Spinner animation="border" variant="warning" />
                 <p className="mt-2 text-muted">Syncing feed...</p>
              </div>
            ) : (
              <div className="timeline-container">
                {activities.map((item, index) => (
                  <div key={item.id} className="d-flex gap-3 mb-4 animate__animated animate__fadeInUp" style={{animationDelay: `${index * 0.05}s`}}>
                    
                    {/* Icon Column */}
                    <div className="d-flex flex-column align-items-center">
                       <div 
                         className={`rounded-circle d-flex align-items-center justify-content-center shadow-sm text-white`}
                         style={{
                           width: '45px', height: '45px',
                           backgroundColor: item.type === 'order' ? '#2ecc71' : '#3498db',
                           zIndex: 1
                         }}
                       >
                          {item.type === 'order' ? <FaShoppingBag /> : <FaBoxOpen />}
                       </div>
                       {/* Vertical Line */}
                       {index !== activities.length - 1 && (
                         <div style={{width: '2px', flexGrow: 1, backgroundColor: '#e9ecef', marginTop: '5px'}}></div>
                       )}
                    </div>

                    {/* Content Card */}
                    <Card className="border-0 shadow-sm flex-grow-1 hover-scale">
                      <Card.Body className="p-3 d-flex justify-content-between align-items-center">
                         <div>
                            {item.type === 'order' ? (
                               <>
                                 <h6 className="fw-bold mb-1">New Order Received! <Badge bg="success" className="ms-1">₹{item.data.totalAmount}</Badge></h6>
                                 <p className="mb-0 text-muted small">
                                    Customer <strong>{item.data.shippingAddress?.fullName || 'Guest'}</strong> placed an order for {item.data.items?.length} items.
                                 </p>
                                 <small className="text-primary fw-bold mt-1 d-block">Order ID: #{item.id.slice(0,6).toUpperCase()}</small>
                               </>
                            ) : (
                               <>
                                 <h6 className="fw-bold mb-1">New Product Added <Badge bg="info" className="ms-1">{item.data.category}</Badge></h6>
                                 <p className="mb-0 text-muted small">
                                    <strong>{item.data.name}</strong> was added to inventory.
                                 </p>
                                 <small className="text-success fw-bold mt-1 d-block">Price: ₹{item.data.price}</small>
                               </>
                            )}
                         </div>
                         <div className="text-end" style={{minWidth: '80px'}}>
                            <small className="text-muted d-flex align-items-center justify-content-end gap-1">
                               <FaClock size={12}/> {formatTime(item.time)}
                            </small>
                         </div>
                      </Card.Body>
                    </Card>

                  </div>
                ))}

                {activities.length === 0 && (
                  <div className="text-center text-muted py-5">
                     <h4>No recent activity.</h4>
                     <p>Actions will appear here as they happen.</p>
                  </div>
                )}
              </div>
            )}
          </Container>

        </div>

        <AdminFooter />
      </div>
    </div>
  );
};

export default LiveActivity;