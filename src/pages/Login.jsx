import React, { useState } from 'react';
import { Container, Row, Col, Form, Button, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FaEye, FaEyeSlash, FaArrowRight, FaGoogle } from 'react-icons/fa';

const Login = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(formData.email, formData.password);
      showToast('Welcome back!', 'success');
      navigate('/');
    } catch (error) {
      showToast('Failed to sign in. Check email/password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid className="vh-100 p-0 overflow-hidden bg-white">
      <Row className="h-100 g-0">
        
        {/* Left Side: Image (Visible on Desktop) */}
        <Col lg={6} className="d-none d-lg-block position-relative">
          <img 
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=80" 
            alt="Fashion Model" 
            className="w-100 h-100 object-fit-cover"
          />
          <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark opacity-25"></div>
          <div className="position-absolute bottom-0 start-0 p-5 text-white">
            <h1 className="display-4 fw-bold" style={{fontFamily: 'Playfair Display'}}>Dream Boutique</h1>
            <p className="lead tracking-wide">Elegance is the only beauty that never fades.</p>
          </div>
        </Col>

        {/* Right Side: Form */}
        <Col lg={6} className="d-flex align-items-center justify-content-center bg-white">
          <div className="w-100 px-4 px-md-5" style={{maxWidth: '550px'}}>
            
            <div className="mb-5">
              <h2 className="display-6 fw-bold mb-2" style={{fontFamily: 'Playfair Display'}}>Welcome Back</h2>
              <p className="text-muted">Please enter your details to sign in.</p>
            </div>

            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-4">
                <Form.Label className="small fw-bold text-uppercase text-secondary">Email Address</Form.Label>
                <Form.Control 
                  type="email" 
                  name="email" 
                  value={formData.email} 
                  onChange={handleChange} 
                  placeholder="name@example.com" 
                  className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none"
                  style={{backgroundColor: 'transparent'}}
                  required 
                />
              </Form.Group>

              <Form.Group className="mb-4 position-relative">
                <Form.Label className="small fw-bold text-uppercase text-secondary">Password</Form.Label>
                <Form.Control 
                  type={showPassword ? "text" : "password"} 
                  name="password" 
                  value={formData.password} 
                  onChange={handleChange} 
                  placeholder="••••••••" 
                  className="border-0 border-bottom rounded-0 px-0 py-2 shadow-none"
                  style={{backgroundColor: 'transparent'}}
                  required 
                />
                <span 
                  className="position-absolute bottom-0 end-0 mb-2 cursor-pointer text-muted"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </Form.Group>

              <div className="d-flex justify-content-between align-items-center mb-5">
                <Form.Check type="checkbox" label="Remember me" className="small text-muted" />
                <Link to="/forgot-password" className="small text-dark fw-bold text-decoration-none">Forgot Password?</Link>
              </div>

              <Button variant="dark" type="submit" className="w-100 py-3 text-uppercase fw-bold tracking-wide rounded-0 mb-3" disabled={loading}>
                {loading ? <Spinner size="sm" animation="border"/> : <><span className="me-2">Sign In</span> <FaArrowRight/></>}
              </Button>

              <div className="text-center mt-4">
                <p className="text-muted small">Don't have an account? <Link to="/signup" className="text-dark fw-bold ms-1 text-decoration-underline">Create Account</Link></p>
              </div>
            </Form>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;