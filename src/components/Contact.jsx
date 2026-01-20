import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Card, Spinner } from 'react-bootstrap';
import { FaPhoneAlt, FaEnvelope, FaMapMarkerAlt, FaPaperPlane } from 'react-icons/fa';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore'; 
import { db } from '../firebase/config';

const Contact = () => {
  // ✅ Fetch Contact Details from Admin
  const [contactInfo, setContactInfo] = useState({
    address: 'Gomti Nagar, Lucknow, Uttar Pradesh 226010',
    email: 'support@dreamboutique.com',
    phone: '+91 98765 43210'
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'contact'));
        if (docSnap.exists()) {
          setContactInfo(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (error) {
        console.error("Error fetching contact info:", error);
      }
    };
    fetchSettings();
  }, []);

  // Form Logic
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      await addDoc(collection(db, 'messages'), {
        ...formData,
        createdAt: serverTimestamp(),
        isRead: false
      });
      setStatus('success');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      console.error(error);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-5 bg-light">
      <Container>
        <div className="text-center mb-5">
          <h2 className="fw-bold display-6" style={{fontFamily: 'Playfair Display'}}>Get in Touch</h2>
          <div className="bg-dark mx-auto mt-3" style={{width: '60px', height: '3px'}}></div>
          <p className="text-muted mt-3">We'd love to hear from you. Send us a message!</p>
        </div>

        <Row className="g-5 justify-content-center">
          {/* Left Side: Contact Info */}
          <Col lg={5}>
            <Card className="border-0 shadow-lg h-100 bg-dark text-white overflow-hidden position-relative">
              {/* Decorative Circle */}
              <div className="position-absolute top-0 end-0 bg-warning rounded-circle opacity-10" style={{width: '200px', height: '200px', transform: 'translate(50%, -50%)'}}></div>
              
              <Card.Body className="p-5 d-flex flex-column justify-content-center position-relative z-1">
                <h3 className="fw-bold mb-5 text-warning">Contact Information</h3>
                
                <div className="d-flex mb-4 align-items-start">
                  <div className="bg-white bg-opacity-10 p-3 rounded-circle me-3 flex-shrink-0">
                    <FaMapMarkerAlt className="text-warning fs-5" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1 text-uppercase tracking-wide small text-white-50">Find Us</h6>
                    <p className="text-white mb-0 lead" style={{fontSize: '1rem'}}>{contactInfo.address}</p>
                  </div>
                </div>

                <div className="d-flex mb-4 align-items-start">
                  <div className="bg-white bg-opacity-10 p-3 rounded-circle me-3 flex-shrink-0">
                    <FaEnvelope className="text-warning fs-5" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1 text-uppercase tracking-wide small text-white-50">Email Us</h6>
                    <p className="text-white mb-0 lead" style={{fontSize: '1rem'}}>{contactInfo.email}</p>
                  </div>
                </div>

                <div className="d-flex align-items-start">
                  <div className="bg-white bg-opacity-10 p-3 rounded-circle me-3 flex-shrink-0">
                    <FaPhoneAlt className="text-warning fs-5" />
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1 text-uppercase tracking-wide small text-white-50">Call Us</h6>
                    <p className="text-white mb-0 lead" style={{fontSize: '1rem'}}>{contactInfo.phone}</p>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* Right Side: Form */}
          <Col lg={7}>
            <Card className="border-0 shadow-lg h-100">
              <Card.Body className="p-5">
                <h4 className="fw-bold mb-4 text-dark">Send us a Message</h4>
                
                {status === 'success' && <div className="alert alert-success">Message sent successfully! We will contact you soon.</div>}
                {status === 'error' && <div className="alert alert-danger">Something went wrong. Please try again.</div>}
                
                <Form onSubmit={handleSubmit}>
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Floating className="mb-3">
                        <Form.Control type="text" name="name" placeholder="Your Name" value={formData.name} onChange={handleChange} required className="bg-light border-0" />
                        <label htmlFor="name" className="text-muted">Your Name</label>
                      </Form.Floating>
                    </Col>
                    <Col md={6}>
                      <Form.Floating className="mb-3">
                        <Form.Control type="email" name="email" placeholder="Your Email" value={formData.email} onChange={handleChange} required className="bg-light border-0" />
                        <label htmlFor="email" className="text-muted">Your Email</label>
                      </Form.Floating>
                    </Col>
                    <Col md={12}>
                      <Form.Floating className="mb-3">
                        <Form.Control type="text" name="subject" placeholder="Subject" value={formData.subject} onChange={handleChange} required className="bg-light border-0" />
                        <label htmlFor="subject" className="text-muted">Subject</label>
                      </Form.Floating>
                    </Col>
                    <Col md={12}>
                      <Form.Floating className="mb-3">
                        <Form.Control as="textarea" name="message" placeholder="Message" style={{ height: '150px' }} value={formData.message} onChange={handleChange} required className="bg-light border-0" />
                        <label htmlFor="message" className="text-muted">Write your message...</label>
                      </Form.Floating>
                    </Col>
                    <Col md={12}>
                      <Button variant="dark" type="submit" className="w-100 py-3 fw-bold text-uppercase rounded-0" disabled={loading}>
                        {loading ? <Spinner size="sm" animation="border"/> : <><FaPaperPlane className="me-2"/> Send Message</>}
                      </Button>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        
        {/* ✅ Map Removed Successfully */}
      </Container>
    </section>
  );
};

export default Contact;