import React, { useState } from 'react';
import { Container, Row, Col, Form, Button, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../firebase/config';
import { doc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { FaEye, FaEyeSlash, FaArrowRight } from 'react-icons/fa';

const Signup = () => {
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      return showToast('Passwords do not match', 'error');
    }
    if (formData.password.length < 6) {
      return showToast('Password must be at least 6 characters', 'error');
    }

    setLoading(true);
    try {
      // 1. Create Auth User
      const userCredential = await signup(formData.email, formData.password);
      const user = userCredential.user;
      const fullName = `${formData.firstName} ${formData.lastName}`;

      // 2. Update Auth Profile (Display Name)
      await updateProfile(user, { displayName: fullName });

      // 3. Save Extra Details to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        displayName: fullName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        createdAt: new Date().toISOString(),
        role: 'user' // Default role
      });

      showToast('Account created successfully!', 'success');
      navigate('/');
    } catch (error) {
      console.error(error);
      showToast('Failed to create account. Email might be in use.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid className="vh-100 p-0 overflow-hidden bg-white">
      <Row className="h-100 g-0 flex-row-reverse">
        
        {/* Right Side: Image (Visible on Desktop) */}
        <Col lg={6} className="d-none d-lg-block position-relative">
          <img 
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80" 
            alt="Fashion" 
            className="w-100 h-100 object-fit-cover"
          />
          <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark opacity-25"></div>
          <div className="position-absolute top-0 end-0 p-5 text-white text-end">
            <h1 className="display-4 fw-bold" style={{fontFamily: 'Playfair Display'}}>Join the Club</h1>
            <p className="lead tracking-wide">Unlock exclusive rewards & early access.</p>
          </div>
        </Col>

        {/* Left Side: Form */}
        <Col lg={6} className="d-flex align-items-center justify-content-center bg-white overflow-auto">
          <div className="w-100 px-4 px-md-5 py-5" style={{maxWidth: '600px'}}>
            
            <div className="mb-4">
              <h2 className="display-6 fw-bold mb-2" style={{fontFamily: 'Playfair Display'}}>Create Account</h2>
              <p className="text-muted">Enter your details to get started.</p>
            </div>

            <Form onSubmit={handleSubmit}>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="small fw-bold text-uppercase text-secondary">First Name</Form.Label>
                    <Form.Control type="text" name="firstName" value={formData.firstName} onChange={handleChange} placeholder="John" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="small fw-bold text-uppercase text-secondary">Last Name</Form.Label>
                    <Form.Control type="text" name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Doe" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
                  </Form.Group>
                </Col>
              </Row>

              <Form.Group className="mb-4">
                <Form.Label className="small fw-bold text-uppercase text-secondary">Phone Number</Form.Label>
                <Form.Control type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label className="small fw-bold text-uppercase text-secondary">Email Address</Form.Label>
                <Form.Control type="email" name="email" value={formData.email} onChange={handleChange} placeholder="name@example.com" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
              </Form.Group>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-4 position-relative">
                    <Form.Label className="small fw-bold text-uppercase text-secondary">Password</Form.Label>
                    <Form.Control type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
                    <span className="position-absolute bottom-0 end-0 mb-2 cursor-pointer text-muted" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <FaEyeSlash /> : <FaEye />}</span>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-4">
                    <Form.Label className="small fw-bold text-uppercase text-secondary">Confirm Password</Form.Label>
                    <Form.Control type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none" required />
                  </Form.Group>
                </Col>
              </Row>

              <div className="mb-4 form-check">
                <input type="checkbox" className="form-check-input" id="terms" required />
                <label className="form-check-label small text-muted" htmlFor="terms">I agree to the <Link to="/terms" className="text-dark fw-bold">Terms & Conditions</Link></label>
              </div>

              <Button variant="dark" type="submit" className="w-100 py-3 text-uppercase fw-bold tracking-wide rounded-0 mb-3" disabled={loading}>
                {loading ? <Spinner size="sm" animation="border"/> : <><span className="me-2">Sign Up</span> <FaArrowRight/></>}
              </Button>

              <div className="text-center mt-4">
                <p className="text-muted small">Already have an account? <Link to="/login" className="text-dark fw-bold ms-1 text-decoration-underline">Sign In</Link></p>
              </div>
            </Form>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default Signup;