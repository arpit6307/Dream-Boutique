import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert } from 'react-bootstrap';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { FaEnvelope, FaTrash, FaReply, FaCheckDouble, FaCircle, FaBars } from 'react-icons/fa';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';

const Messages = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // ✅ 1. Real-time Fetch Messages
  useEffect(() => {
    const q = query(collection(db, 'messages'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Convert Timestamp to Date
        date: doc.data().createdAt?.toDate().toLocaleString() || 'Just now'
      }));
      setMessages(msgs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ✅ 2. Delete Message
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      await deleteDoc(doc(db, 'messages', id));
    }
  };

  // ✅ 3. Mark as Read
  const handleMarkRead = async (id, currentStatus) => {
    if (!currentStatus) {
      await updateDoc(doc(db, 'messages', id), { isRead: true });
    }
  };

  // ✅ 4. Reply via Email (Mailto Link)
  const handleReply = (email, subject) => {
    window.location.href = `mailto:${email}?subject=Re: ${subject}&body=Hi, thanks for contacting Dream Boutique...`;
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      <AdminSidebar open={sidebarOpen} />
      
      <div className="flex-grow-1 d-flex flex-column transition-all" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}>
        <div className="p-4 flex-grow-1">
            
            {/* Header */}
            <div className="d-flex align-items-center gap-3 mb-4">
                <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                  <FaBars />
                </Button>
                <div>
                  <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Customer Inquiries</h3>
                  <small className="text-muted">Manage messages from contact form</small>
                </div>
            </div>

            {loading ? <div className="text-center py-5"><Spinner animation="border" /></div> : (
              messages.length === 0 ? (
                <Alert variant="info" className="text-center py-5 shadow-sm border-0">
                    <FaEnvelope size={40} className="mb-3 opacity-25" />
                    <h5>No Messages Yet</h5>
                    <p className="text-muted">When customers contact you, their messages will appear here.</p>
                </Alert>
              ) : (
                <Row className="g-3">
                  {messages.map((msg) => (
                    <Col xs={12} key={msg.id}>
                      <Card className={`border-0 shadow-sm ${!msg.isRead ? 'border-start border-5 border-warning' : ''}`}>
                        <Card.Body className="p-4">
                          <div className="d-flex justify-content-between align-items-start mb-3">
                             <div className="d-flex align-items-center gap-3">
                                <div className={`rounded-circle d-flex align-items-center justify-content-center text-white fw-bold ${!msg.isRead ? 'bg-warning' : 'bg-secondary'}`} style={{width: '50px', height: '50px', fontSize: '1.2rem'}}>
                                    {msg.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h5 className="fw-bold mb-0 text-dark">
                                        {msg.name} {!msg.isRead && <Badge bg="danger" className="ms-2" style={{fontSize: '0.6rem'}}>NEW</Badge>}
                                    </h5>
                                    <small className="text-muted">{msg.email}</small>
                                </div>
                             </div>
                             <small className="text-muted fw-bold">{msg.date}</small>
                          </div>

                          <div className="bg-light p-3 rounded mb-3">
                             <h6 className="fw-bold text-dark mb-1">Subject: {msg.subject}</h6>
                             <p className="text-secondary mb-0" style={{whiteSpace: 'pre-wrap'}}>{msg.message}</p>
                          </div>

                          <div className="d-flex justify-content-end gap-2">
                             {!msg.isRead && (
                                <Button variant="outline-success" size="sm" onClick={() => handleMarkRead(msg.id, msg.isRead)}>
                                    <FaCheckDouble className="me-1" /> Mark Read
                                </Button>
                             )}
                             <Button variant="dark" size="sm" onClick={() => handleReply(msg.email, msg.subject)}>
                                <FaReply className="me-1" /> Reply
                             </Button>
                             <Button variant="outline-danger" size="sm" onClick={() => handleDelete(msg.id)}>
                                <FaTrash />
                             </Button>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )
            )}
        </div>
        <AdminFooter />
      </div>
    </div>
  );
};

export default Messages;