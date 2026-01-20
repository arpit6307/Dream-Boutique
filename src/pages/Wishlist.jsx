import React from 'react';
import { Container, Row, Col, Card, Button, Spinner, Badge } from 'react-bootstrap';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { FaTrash, FaShoppingCart, FaHeartBroken, FaArrowLeft } from 'react-icons/fa';

const Wishlist = () => {
  // ✅ FIX: Default values set kiye hain taaki undefined error na aaye
  const { wishlist = [], removeFromWishlist, loading = false } = useWishlist() || {};
  const { addToCart } = useCart();

  // 1. Loading State Handling
  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <Spinner animation="border" variant="warning" />
        <span className="ms-3 fw-bold text-muted">Loading your wishlist...</span>
      </Container>
    );
  }

  // 2. Empty State Handling (Safe Length Check)
  if (!wishlist || wishlist.length === 0) {
    return (
      <Container className="py-5 text-center" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div className="mb-4">
          <FaHeartBroken className="text-muted opacity-25" size={80} />
        </div>
        <h3 className="fw-bold mb-3" style={{ fontFamily: 'Playfair Display' }}>Your Wishlist is Empty</h3>
        <p className="text-muted mb-4">Seems like you haven't found your dream outfit yet.</p>
        <div>
          <Button as={Link} to="/shop" variant="dark" className="px-4 py-2 rounded-pill text-uppercase fw-bold shadow-sm hover-scale">
            <FaArrowLeft className="me-2" /> Start Shopping
          </Button>
        </div>
      </Container>
    );
  }

  // 3. Main Wishlist View
  return (
    <Container className="py-5">
      <div className="d-flex align-items-center justify-content-between mb-4 border-bottom pb-3">
        <h2 className="fw-bold m-0" style={{ fontFamily: 'Playfair Display' }}>My Wishlist</h2>
        <Badge bg="warning" text="dark" className="fs-6 px-3 rounded-pill">
          {wishlist.length} Items
        </Badge>
      </div>

      <Row className="g-4">
        {wishlist.map((product) => (
          <Col key={product.id} xs={6} md={4} lg={3}>
            <Card className="h-100 border-0 shadow-sm product-card position-relative overflow-hidden">
              
              {/* Image Section */}
              <div className="position-relative overflow-hidden" style={{ height: '280px' }}>
                <Link to={`/product/${product.id}`}>
                  <Card.Img 
                    variant="top" 
                    src={product.image} 
                    className="h-100 w-100 object-fit-cover product-img" 
                    alt={product.name}
                  />
                </Link>
                
                {/* Remove Button (Top Right) */}
                <Button 
                  variant="light" 
                  className="position-absolute top-0 end-0 m-2 rounded-circle shadow-sm p-0 d-flex align-items-center justify-content-center text-danger hover-scale"
                  style={{ width: '35px', height: '35px', zIndex: 10 }}
                  onClick={(e) => {
                    e.preventDefault();
                    removeFromWishlist(product.id);
                  }}
                  title="Remove"
                >
                  <FaTrash size={14} />
                </Button>
              </div>

              {/* Body Section */}
              <Card.Body className="d-flex flex-column p-3">
                <Card.Title className="fw-bold text-dark text-truncate mb-1" style={{ fontSize: '1rem' }}>
                  {product.name}
                </Card.Title>
                <Card.Text className="text-warning fw-bold mb-3">
                  ₹{product.price}
                </Card.Text>
                
                <div className="mt-auto d-grid">
                  <Button 
                    variant="dark" 
                    size="sm" 
                    className="text-uppercase fw-bold d-flex align-items-center justify-content-center gap-2"
                    onClick={() => {
                        addToCart(product);
                        removeFromWishlist(product.id); // Optional: Remove after adding to cart
                    }}
                  >
                    <FaShoppingCart size={14} /> Move to Cart
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </Container>
  );
};

export default Wishlist;