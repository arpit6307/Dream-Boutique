import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Badge, Form, Accordion, Toast, ToastContainer, Spinner } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FaStar, FaHeart, FaTruck, FaRulerHorizontal, FaMinus, FaPlus, FaCheckCircle, FaPalette, FaShieldAlt, FaUndo, FaUserCircle, FaCamera } from 'react-icons/fa';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext'; // ✅ Added Auth
import { db } from '../firebase/config';
import { doc, getDoc, collection, addDoc, query, where, getDocs, orderBy, serverTimestamp } from 'firebase/firestore'; 
import { uploadToCloudinary } from '../utils/uploadToCloudinary'; // ✅ Added Image Upload Helper

const ProductDetails = () => {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToWishlist, wishlist } = useWishlist() || {};
  const { currentUser } = useAuth(); // ✅ Get Current User

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Selection States
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('M'); 
  const [selectedColor, setSelectedColor] = useState('');
  const [showToast, setShowToast] = useState(false);

  // ✅ REVIEW STATES
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewImage, setReviewImage] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState({ type: '', text: '' });

  // 1. Fetch Product Data & Reviews
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // A. Product Fetch
        const docRef = doc(db, "products", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setProduct({ id: docSnap.id, ...data });
          if (data.colors && data.colors.length > 0) setSelectedColor(data.colors[0]);
          if (data.sizes && data.sizes.length > 0) setSelectedSize(data.sizes[0]);
        } else {
          console.log("No such product!");
        }

        // ✅ B. Fetch Approved Reviews
        const q = query(
            collection(db, "reviews"),
            where("productId", "==", id),
            where("status", "==", "approved"),
            orderBy("createdAt", "desc")
        );
        const reviewSnap = await getDocs(q);
        setReviews(reviewSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    window.scrollTo(0, 0); 
  }, [id]);

  // ✅ 2. SUBMIT REVIEW LOGIC
  const handleSubmitReview = async (e) => {
      e.preventDefault();
      if (!currentUser) {
          alert("Please login to write a review.");
          navigate('/login');
          return;
      }
      setSubmittingReview(true);
      setReviewMsg({ type: '', text: '' });

      try {
          let imageUrl = "";
          if (reviewImage) {
              imageUrl = await uploadToCloudinary(reviewImage);
          }

          await addDoc(collection(db, "reviews"), {
              productId: id,
              productName: product.name,
              userId: currentUser.uid,
              userName: currentUser.displayName || "Valued Customer",
              userImage: currentUser.photoURL || "",
              rating: Number(rating),
              comment: comment,
              image: imageUrl,
              status: "pending", // 🛑 Pending Approval
              createdAt: serverTimestamp()
          });

          setReviewMsg({ type: 'success', text: 'Review submitted! Awaiting admin approval.' });
          setComment("");
          setReviewImage(null);
          setRating(5);
      } catch (error) {
          console.error("Review Error:", error);
          setReviewMsg({ type: 'danger', text: 'Failed to submit review.' });
      } finally {
          setSubmittingReview(false);
      }
  };

  // Standard Handlers
  const handleQuantity = (type) => {
    const currentStock = Number(product?.stock || 0);
    if (type === 'inc' && quantity < currentStock) setQuantity(quantity + 1);
    if (type === 'dec' && quantity > 1) setQuantity(quantity - 1);
  };

  const handleAddToCart = () => {
    if (!product) return;
    addToCart({ ...product, selectedColor }, quantity, selectedSize);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  if (!product) return <Container className="py-5 text-center"><h3>Product not found</h3></Container>;

  const currentStock = Number(product.stock || 0);
  const isOutOfStock = currentStock === 0;
  const isInWishlist = wishlist && wishlist.some(item => item.id === product.id);

  return (
    <Container className="py-5 position-relative">
      
      {/* Toast Notification */}
      <ToastContainer position="top-end" className="p-3" style={{zIndex: 1000}}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={3000} autohide bg="success">
          <Toast.Body className="text-white fw-bold"><FaCheckCircle className="me-2"/> Added to Cart!</Toast.Body>
        </Toast>
      </ToastContainer>

      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb small text-uppercase">
          <li className="breadcrumb-item"><Link to="/" className="text-decoration-none text-muted">Home</Link></li>
          <li className="breadcrumb-item"><Link to="/shop" className="text-decoration-none text-muted">Shop</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <Row className="gy-5">
        {/* Left: Image */}
        <Col md={6}>
          <div className="position-relative overflow-hidden rounded shadow-sm border bg-light d-flex align-items-center justify-content-center" style={{ minHeight: '500px', paddingTop: '125%' }}>
              <img src={product.image} alt={product.name} className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"/>
              {product.isNew && <Badge bg="dark" className="position-absolute top-0 start-0 m-3 px-3 py-2">NEW ARRIVAL</Badge>}
              {isOutOfStock && (
                 <div className="position-absolute top-0 start-0 w-100 h-100 bg-white bg-opacity-75 d-flex align-items-center justify-content-center">
                    <h2 className="text-danger fw-bold border border-danger px-4 py-2 border-2 text-uppercase" style={{transform: 'rotate(-10deg)'}}>Sold Out</h2>
                 </div>
              )}
          </div>
        </Col>

        {/* Right: Details */}
        <Col md={6}>
          <div className="ps-lg-4">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                 <Badge bg="secondary" className="mb-2 text-uppercase">{product.category}</Badge>
                 <h1 className="fw-bold mb-2 display-6" style={{ fontFamily: 'Playfair Display, serif' }}>{product.name}</h1>
              </div>
              <Button variant="outline-danger" className={`rounded-circle border-0 ${isInWishlist ? 'bg-danger text-white' : ''}`} onClick={() => addToWishlist && addToWishlist(product)}>
                <FaHeart />
              </Button>
            </div>
            
            <div className="d-flex align-items-center gap-2 mb-3">
              <div className="text-warning"><FaStar /><FaStar /><FaStar /><FaStar /><FaStar className="text-muted opacity-25" /></div>
              <small className="text-muted">({reviews.length} reviews)</small>
            </div>

            <div className="mb-3">
              {product.originalPrice && <span className="text-muted text-decoration-line-through fs-5 me-2">₹{product.originalPrice}</span>}
              <span className="fw-bold fs-2 text-dark">₹{product.price}</span>
            </div>

            <div className="mb-4">
               {isOutOfStock ? <span className="text-danger fw-bold">Out of Stock</span> : <span className="text-success fw-bold">In Stock {currentStock < 10 && `(Only ${currentStock} left!)`}</span>}
            </div>

            <p className="text-secondary mb-4" style={{ lineHeight: '1.8' }}>{product.description}</p>

            {/* Color & Size Selectors */}
            {product.colors && product.colors.length > 0 && (
                <div className="mb-4">
                    <h6 className="fw-bold small text-uppercase mb-2">Color: <span className="text-muted">{selectedColor}</span></h6>
                    <div className="d-flex flex-wrap gap-2">
                        {product.colors.map((color, index) => (
                            <Button key={index} variant={selectedColor === color ? "dark" : "outline-secondary"} size="sm" className="rounded-pill px-3 d-flex align-items-center gap-2" onClick={() => setSelectedColor(color)}>
                                <FaPalette size={12}/> {color}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {product.sizes && (
                <div className="mb-4">
                  <div className="d-flex justify-content-between mb-2">
                     <span className="fw-bold small text-uppercase">Size</span>
                     <span className="text-muted small cursor-pointer"><FaRulerHorizontal /> Guide</span>
                  </div>
                  <div className="d-flex gap-2">
                    {product.sizes.map((size) => (
                      <Button key={size} variant={selectedSize === size ? "dark" : "outline-secondary"} className="rounded-0 px-3 py-2" onClick={() => setSelectedSize(size)}>{size}</Button>
                    ))}
                  </div>
                </div>
            )}

            {/* Cart Actions */}
            <div className="d-flex gap-3 mb-4 flex-wrap">
              <div className="input-group" style={{ width: '130px' }}>
                <Button variant="outline-secondary" onClick={() => handleQuantity('dec')} disabled={isOutOfStock || quantity <= 1}><FaMinus size={12}/></Button>
                <Form.Control className="text-center border-secondary shadow-none bg-white" value={quantity} readOnly />
                <Button variant="outline-secondary" onClick={() => handleQuantity('inc')} disabled={isOutOfStock || quantity >= currentStock}><FaPlus size={12}/></Button>
              </div>
              <Button onClick={handleAddToCart} variant="dark" className="flex-grow-1 text-uppercase fw-bold rounded-0 px-4" disabled={isOutOfStock}>
                {isOutOfStock ? "Sold Out" : "Add to Cart"}
              </Button>
            </div>

            <Accordion flush>
              <Accordion.Item eventKey="0">
                <Accordion.Header>Product Details</Accordion.Header>
                <Accordion.Body className="small text-secondary">
                  <strong>Material:</strong> {product.material || "Premium Quality"} <br />
                  <strong>Care:</strong> {product.care || "Dry Clean / Gentle Wash"}
                </Accordion.Body>
              </Accordion.Item>
              <Accordion.Item eventKey="1">
                <Accordion.Header>Returns & Exchange</Accordion.Header>
                <Accordion.Body className="small text-secondary">
                  {product.returnPolicy || "Easy 7-day return policy on unused items."}
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>

          </div>
        </Col>
      </Row>

      <hr className="my-5 border-secondary opacity-25"/>

      {/* ✅ NEW SECTION: CUSTOMER REVIEWS */}
      <Row>
          {/* Left: Review List */}
          <Col lg={7} className="mb-5 mb-lg-0">
              <h3 className="fw-bold mb-4" style={{fontFamily: 'Playfair Display'}}>Customer Reviews</h3>
              {reviews.length === 0 ? (
                  <div className="text-muted fst-italic">No reviews yet. Be the first to share your thoughts!</div>
              ) : (
                  <div className="d-flex flex-column gap-4">
                      {reviews.map((rev) => (
                          <div key={rev.id} className="border-bottom pb-4">
                              <div className="d-flex align-items-center gap-3 mb-2">
                                  {rev.userImage ? (
                                      <img src={rev.userImage} alt={rev.userName} className="rounded-circle object-fit-cover" style={{width:'45px', height:'45px'}}/>
                                  ) : (
                                      <div className="bg-light rounded-circle d-flex align-items-center justify-content-center" style={{width:'45px', height:'45px'}}>
                                          <FaUserCircle size={24} className="text-muted"/>
                                      </div>
                                  )}
                                  <div>
                                      <h6 className="fw-bold m-0">{rev.userName}</h6>
                                      <div className="text-warning small d-flex">
                                          {[...Array(5)].map((_, i) => (
                                              <FaStar key={i} className={i < rev.rating ? "text-warning" : "text-muted opacity-25"}/>
                                          ))}
                                      </div>
                                  </div>
                                  <small className="text-muted ms-auto">{rev.createdAt ? new Date(rev.createdAt.seconds * 1000).toLocaleDateString() : ''}</small>
                              </div>
                              <p className="text-secondary mb-2">{rev.comment}</p>
                              {rev.image && (
                                  <img src={rev.image} alt="Review" className="rounded border mt-2" style={{width:'80px', height:'80px', objectFit:'cover', cursor:'pointer'}} onClick={()=>window.open(rev.image)}/>
                              )}
                          </div>
                      ))}
                  </div>
              )}
          </Col>

          {/* Right: Write Review Form */}
          <Col lg={5}>
              <div className="bg-light p-4 rounded shadow-sm sticky-top" style={{top: '100px'}}>
                  <h5 className="fw-bold mb-3">Write a Review</h5>
                  {reviewMsg.text && (
                      <div className={`alert ${reviewMsg.type === 'success' ? 'alert-success' : 'alert-danger'} py-2 small fw-bold`}>
                          {reviewMsg.text}
                      </div>
                  )}
                  
                  <Form onSubmit={handleSubmitReview}>
                      <Form.Group className="mb-3">
                          <Form.Label className="fw-bold small text-muted text-uppercase">Your Rating</Form.Label>
                          <div className="d-flex gap-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                  <FaStar 
                                      key={star} 
                                      size={24} 
                                      className={`cursor-pointer transition-all ${star <= rating ? "text-warning" : "text-secondary opacity-25"}`}
                                      onClick={() => setRating(star)}
                                      onMouseEnter={(e) => e.target.style.transform = 'scale(1.2)'}
                                      onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                                  />
                              ))}
                          </div>
                      </Form.Group>

                      <Form.Group className="mb-3">
                          <Form.Label className="fw-bold small text-muted text-uppercase">Your Feedback</Form.Label>
                          <Form.Control as="textarea" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} required placeholder="Share your experience..." className="border-0 shadow-sm"/>
                      </Form.Group>

                      <Form.Group className="mb-4">
                          <Form.Label className="fw-bold small text-muted text-uppercase">Add Photo (Optional)</Form.Label>
                          <Form.Label className="w-100 border border-dashed bg-white p-3 text-center rounded cursor-pointer text-muted small">
                              <FaCamera size={20} className="mb-2"/><br/>
                              {reviewImage ? <span className="text-success fw-bold">{reviewImage.name}</span> : "Click to upload image"}
                              <Form.Control type="file" accept="image/*" onChange={(e) => setReviewImage(e.target.files[0])} className="d-none" />
                          </Form.Label>
                      </Form.Group>

                      <Button variant="dark" type="submit" className="w-100 fw-bold text-uppercase py-2" disabled={submittingReview}>
                          {submittingReview ? <Spinner size="sm" animation="border"/> : "Submit Review"}
                      </Button>
                  </Form>
              </div>
          </Col>
      </Row>

    </Container>
  );
};

export default ProductDetails;