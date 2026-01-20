import React from 'react';
import { Card, Badge, Button } from 'react-bootstrap';
import { FaHeart, FaShoppingCart, FaRegHeart } from 'react-icons/fa'; // Icons
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext'; // ✅ Wishlist Context
import { useCart } from '../context/CartContext'; // ✅ Cart Context (Optional, for future)

const ProductCard = ({ product }) => {
  // Safety Check: Agar product undefined hai toh kuch mat dikhao (Crash hone se bachega)
  if (!product) return null;

  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  
  // Check if item is already in wishlist
  const isWishlisted = isInWishlist(product.id);

  const handleWishlistClick = (e) => {
    e.preventDefault(); // Parent Link click hone se rokne ke liye
    if (isWishlisted) {
        removeFromWishlist(product.id);
    } else {
        addToWishlist(product);
    }
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    // Yahan aap direct Add to Cart logic laga sakte hain agar chahein
    // Abhi ke liye ye button sirf details page par le jayega (Link ke through)
  };

  return (
    <Card className="h-100 border-0 shadow-sm product-card">
      <div className="position-relative overflow-hidden">
        {/* Product Image */}
        <Card.Img 
          variant="top" 
          src={product.image || "https://via.placeholder.com/300"} // Fallback image
          alt={product.name} 
          className="product-img"
          style={{ height: '350px', objectFit: 'cover' }} 
        />
        
        {/* Badges (New/Sale) */}
        {product.isNew && (
          <Badge bg="dark" className="position-absolute top-0 start-0 m-3 px-3 py-2 rounded-0 text-uppercase tracking-wide">
            New
          </Badge>
        )}
        
        {/* Hover Actions (Overlay) */}
        <div className="card-actions position-absolute top-50 start-50 translate-middle d-flex gap-2">
          {/* Wishlist Button */}
          <Button 
            variant="light" 
            className="rounded-circle shadow-sm action-btn"
            onClick={handleWishlistClick}
            aria-label="Toggle Wishlist"
          >
            {isWishlisted ? <FaHeart className="text-danger" /> : <FaRegHeart />}
          </Button>

          {/* Cart/View Button */}
          <Link to={`/product/${product.id}`}>
            <Button 
                variant="light" 
                className="rounded-circle shadow-sm action-btn"
                onClick={(e) => e.stopPropagation()} // Event bubbling rokne ke liye
            >
                <FaShoppingCart />
            </Button>
          </Link>
        </div>
      </div>

      <Card.Body className="text-center">
        <small className="text-muted text-uppercase tracking-wide">
            {product.category || 'Collection'}
        </small>
        
        <Card.Title as="h6" className="fw-bold my-2">
            <Link to={`/product/${product.id}`} className="text-dark text-decoration-none">
                {product.name || 'Product Name'}
            </Link>
        </Card.Title>
        
        <div className="d-flex justify-content-center align-items-center gap-2">
            {product.originalPrice && (
                <span className="text-muted text-decoration-line-through small">
                    ₹{product.originalPrice}
                </span>
            )}
            <span className="fw-bold text-dark">
                ₹{product.price || '0'}
            </span>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ProductCard;