import React from 'react';
import { Container, Button, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const Hero = () => {
  return (
    <div className="hero-section d-flex align-items-center text-white position-relative">
      {/* Dark Overlay for better text visibility */}
      <div className="hero-overlay position-absolute top-0 start-0 w-100 h-100"></div>

      <Container className="position-relative z-2 text-center text-lg-start">
        <Row className="align-items-center">
          <Col lg={8}>
            <h5 className="text-uppercase text-warning fw-bold mb-3 tracking-wide">
              New Collection 2026
            </h5>
            <h1 className="display-3 fw-bold mb-4 hero-title">
              Elegance in Every <br /> <span className="text-outline">Thread</span>
            </h1>
            <p className="lead mb-5 hero-subtitle" style={{ maxWidth: '600px' }}>
              Discover the finest Lucknowi Chikan and modern ethnic wear designed for the woman of today. Timeless style, unmatched comfort.
            </p>
            <Button 
              as={Link} 
              to="/shop" 
              variant="light" 
              size="lg" 
              className="px-5 py-3 rounded-0 fw-bold text-uppercase shadow-lg hover-scale"
            >
              Shop Now
            </Button>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Hero;