import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';

const AdminFooter = () => {
  return (
    <footer className="mt-auto py-4 border-top bg-white text-muted small">
      <Container fluid>
        <Row className="align-items-center">
          <Col md={6} className="text-center text-md-start mb-2 mb-md-0">
            <span>&copy; {new Date().getFullYear()} <strong>Dream Boutique Admin</strong>. All rights reserved.</span>
          </Col>
          <Col md={6} className="text-center text-md-end">
            <span className="me-3">Version 2.0.1</span>
            <a href="#" className="text-muted text-decoration-none me-3">Support</a>
            <a href="#" className="text-muted text-decoration-none">Documentation</a>
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default AdminFooter;