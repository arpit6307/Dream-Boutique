import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Offcanvas, Spinner, InputGroup, Card, Badge } from 'react-bootstrap';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import { FaFilter, FaSearch, FaHeart, FaShoppingCart, FaSortAmountDown, FaTimes } from 'react-icons/fa';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { Link, useLocation } from 'react-router-dom'; // ✅ Import useLocation

const Shop = () => {
  const location = useLocation(); // ✅ Get Location Data
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Contexts
  const { addToCart } = useCart();
  const { addToWishlist, wishlist } = useWishlist();
  const { showToast } = useToast();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Price States
  const [priceRange, setPriceRange] = useState(100000); 
  const [minPriceInput, setMinPriceInput] = useState(0); 
  const [maxPriceInput, setMaxPriceInput] = useState(50000); 

  const [sortOption, setSortOption] = useState('newest');
  const [showFilters, setShowFilters] = useState(false); 

  const categoriesMap = {
    Men: ['All', 'Kurtas', 'Sherwanis', 'Suits', 'Jackets', 'Accessories'],
    Women: ['All', 'Sarees', 'Lehengas', 'Suits', 'Gowns', 'Kurtis', 'Accessories']
  };

  const isInWishlist = (id) => wishlist.some(item => item.id === id);

  // 1. Fetch Products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const productsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setProducts(productsData);
        setFilteredProducts(productsData);
      } catch (error) {
        console.error("Error fetching products:", error);
        if (error.message.includes("index")) {
            const fallbackSnapshot = await getDocs(collection(db, 'products'));
            const fallbackData = fallbackSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProducts(fallbackData);
            setFilteredProducts(fallbackData);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // ✅ 2. LISTEN TO FOOTER CLICK (New Logic)
  useEffect(() => {
    // Agar footer se koi data aaya hai
    if (location.state && location.state.selectedCategory) {
        const category = location.state.selectedCategory;
        
        // Special Handling for "Men" and "Women" (Gender Filter)
        if (category === 'Men' || category === 'Women') {
            setSelectedGender(category);
            setSelectedCategory('All');
        } 
        // Handling for Specific Categories like "Sarees"
        else {
            // Find which gender this category belongs to
            if (categoriesMap.Women.includes(category)) setSelectedGender('Women');
            else if (categoriesMap.Men.includes(category)) setSelectedGender('Men');
            else setSelectedGender('All');

            setSelectedCategory(category);
        }
    }
  }, [location.state]); // Runs when location state changes

  // 3. Filter & Sort Logic
  useEffect(() => {
    let result = [...products];

    if (searchQuery) {
      result = result.filter(p => p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    if (selectedGender !== 'All') {
      result = result.filter(p => p.gender && p.gender.toLowerCase() === selectedGender.toLowerCase());
    }
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category && p.category === selectedCategory);
    }
    
    // Price Logic
    result = result.filter(p => {
        const price = Number(p.price) || 0; 
        const min = Number(minPriceInput);
        const max = Number(maxPriceInput);
        return price >= min && price <= max;
    });

    // Sorting
    if (sortOption === 'lowToHigh') {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortOption === 'highToLow') {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      result.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    }

    setFilteredProducts(result);
  }, [products, searchQuery, selectedGender, selectedCategory, minPriceInput, maxPriceInput, sortOption]);

  const handleGenderChange = (gender) => {
    setSelectedGender(gender);
    setSelectedCategory('All');
  };

  const handleSliderChange = (e) => {
      const value = Number(e.target.value);
      setPriceRange(value);
      setMaxPriceInput(value); 
  };

  const setQuickPrice = (min, max) => {
      setMinPriceInput(min);
      setMaxPriceInput(max);
      setPriceRange(max); 
  };

  // --- FILTER SIDEBAR COMPONENT ---
  const FilterContent = () => (
    <div className="filter-section">
      <div className="d-none d-lg-block mb-4">
        <h6 className="fw-bold mb-3 text-uppercase small tracking-wide">Search</h6>
        <InputGroup>
          <InputGroup.Text className="bg-white border-end-0"><FaSearch className="text-muted"/></InputGroup.Text>
          <Form.Control 
            placeholder="Search..." 
            className="border-start-0 ps-0 shadow-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </InputGroup>
      </div>

      <div className="mb-4">
        <h6 className="fw-bold mb-3 text-uppercase small tracking-wide">Collection</h6>
        <div className="d-flex gap-2">
            {['All', 'Women', 'Men'].map(gender => (
                <Button 
                    key={gender}
                    variant={selectedGender === gender ? "dark" : "outline-secondary"}
                    size="sm"
                    className="flex-grow-1 rounded-0 fw-bold"
                    onClick={() => handleGenderChange(gender)}
                >
                    {gender}
                </Button>
            ))}
        </div>
      </div>

      <div className="mb-4">
        <h6 className="fw-bold mb-3 text-uppercase small tracking-wide">Category</h6>
        <div className="d-flex flex-wrap gap-2">
          {(selectedGender === 'All' ? [...new Set([...categoriesMap.Men, ...categoriesMap.Women])] : categoriesMap[selectedGender]).map(cat => (
             cat !== 'All' && (
                <Button 
                   key={cat}
                   variant={selectedCategory === cat ? "secondary" : "outline-light"}
                   className={`text-dark border ${selectedCategory === cat ? 'bg-secondary text-white border-secondary' : 'bg-white'}`}
                   size="sm"
                   onClick={() => setSelectedCategory(cat)}
                   style={{borderRadius: '20px'}}
                >
                   {cat}
                </Button>
             )
          ))}
          <Button 
              variant={selectedCategory === 'All' ? "secondary" : "outline-light"}
              className={`text-dark border ${selectedCategory === 'All' ? 'bg-secondary text-white border-secondary' : 'bg-white'}`}
              size="sm"
              onClick={() => setSelectedCategory('All')}
              style={{borderRadius: '20px'}}
          >
              All
          </Button>
        </div>
      </div>

      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold m-0 text-uppercase small tracking-wide">Price Range</h6>
            <Button variant="link" size="sm" className="p-0 text-decoration-none small text-muted" onClick={() => setQuickPrice(0, 100000)}>Reset</Button>
        </div>
        <input 
          type="range" 
          className="premium-range mb-3" 
          min="0" max="100000" step="500"
          value={priceRange}
          onChange={handleSliderChange}
        />
        <div className="d-flex align-items-center gap-2 mb-3">
            <input 
                type="number" 
                className="form-control price-input" 
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(Number(e.target.value))}
                placeholder="Min"
            />
            <span className="text-muted">-</span>
            <input 
                type="number" 
                className="form-control price-input" 
                value={maxPriceInput}
                onChange={(e) => {
                    setMaxPriceInput(Number(e.target.value));
                    setPriceRange(Number(e.target.value));
                }}
                placeholder="Max"
            />
        </div>
        <div className="d-flex flex-wrap gap-2">
            <span className="badge rounded-pill bg-light text-dark border cursor-pointer hover-scale" onClick={() => setQuickPrice(0, 999)}>Under ₹999</span>
            <span className="badge rounded-pill bg-light text-dark border cursor-pointer hover-scale" onClick={() => setQuickPrice(1000, 2999)}>₹1k - ₹3k</span>
            <span className="badge rounded-pill bg-light text-dark border cursor-pointer hover-scale" onClick={() => setQuickPrice(3000, 5999)}>₹3k - ₹6k</span>
            <span className="badge rounded-pill bg-light text-dark border cursor-pointer hover-scale" onClick={() => setQuickPrice(6000, 100000)}>Premium</span>
        </div>
      </div>

      <Button variant="outline-dark" className="w-100 rounded-0 text-uppercase fw-bold mt-2" onClick={() => {
        setSearchQuery(''); setSelectedGender('All'); setSelectedCategory('All'); setQuickPrice(0, 100000); setSortOption('newest');
      }}>
        Clear All Filters
      </Button>
    </div>
  );

  return (
    <div className="bg-light min-vh-100 pb-5">

      {/* Mobile Sticky Header */}
      <div className="bg-white shadow-sm sticky-top py-2 d-lg-none" style={{zIndex: 1020}}>
        <Container>
            <div className="d-flex gap-2">
                <InputGroup className="shadow-sm">
                    <InputGroup.Text className="bg-white border-end-0"><FaSearch className="text-muted"/></InputGroup.Text>
                    <Form.Control 
                        placeholder="Search for Kurtas, Sarees..." 
                        className="border-start-0 shadow-none"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </InputGroup>
                <Button variant="dark" onClick={() => setShowFilters(true)}>
                    <FaFilter />
                </Button>
            </div>
        </Container>
      </div>

      <Container className="py-4">
        {/* Desktop Header */}
        <div className="d-none d-lg-flex justify-content-between align-items-center mb-4 pb-3 border-bottom">
           <div>
              <h2 className="fw-bold display-6 mb-0" style={{fontFamily: 'Playfair Display'}}>
                 {selectedGender === 'All' ? 'Curated Collection' : `${selectedGender}'s Collection`}
              </h2>
              <small className="text-muted">{filteredProducts.length} Items Found</small>
           </div>
           <Form.Select 
             className="w-auto custom-select-style shadow-sm border-0" 
             value={sortOption} 
             onChange={(e) => setSortOption(e.target.value)}
           >
             <option value="newest">Sort: Newest First</option>
             <option value="lowToHigh">Price: Low to High</option>
             <option value="highToLow">Price: High to Low</option>
           </Form.Select>
        </div>

        <Row>
          {/* Desktop Sidebar */}
          <Col lg={3} className="d-none d-lg-block">
             <div className="sticky-top bg-white p-4 rounded shadow-sm" style={{top: '100px', zIndex: 1}}>
                <FilterContent />
             </div>
          </Col>

          {/* Product Grid */}
          <Col lg={9}>
            {loading ? (
               <div className="text-center py-5">
                  <Spinner animation="border" variant="warning" />
                  <p className="mt-2 text-muted">Loading Collection...</p>
               </div>
            ) : filteredProducts.length > 0 ? (
               <Row className="g-2 g-md-4">
                 {filteredProducts.map(product => (
                   <Col xs={6} md={4} key={product.id}>
                     <Card className="h-100 border-0 shadow-sm product-card position-relative overflow-hidden">
                        
                        <Button 
                            variant="link" 
                            className="position-absolute top-0 end-0 p-2 text-decoration-none z-1"
                            onClick={(e) => { e.preventDefault(); addToWishlist(product); }}
                        >
                            <FaHeart className={isInWishlist(product.id) ? "text-danger" : "text-secondary"} size={18} />
                        </Button>

                        {/* Link Wrapper for Image */}
                        <div className="position-relative overflow-hidden bg-light" style={{paddingTop: '133%'}}>
                            <Link to={`/product/${product.id}`}>
                                <Card.Img 
                                    src={product.image || "https://placehold.co/400x600?text=No+Image"} 
                                    alt={product.name}
                                    className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                                />
                            </Link>
                            <Badge bg="dark" className="position-absolute top-0 start-0 m-2 rounded-0 small">NEW</Badge>
                        </div>

                        <Card.Body className="p-2 p-md-3 d-flex flex-column">
                            <div className="mb-1">
                                <span className="text-muted small text-uppercase" style={{fontSize: '0.65rem', letterSpacing: '0.5px'}}>
                                    {product.category || 'Fashion'}
                                </span>
                            </div>
                            
                            <Card.Title className="fs-6 fw-bold text-truncate mb-1" title={product.name}>
                                <Link to={`/product/${product.id}`} className="text-dark text-decoration-none">
                                    {product.name}
                                </Link>
                            </Card.Title>
                            
                            <div className="d-flex align-items-center gap-2 mb-2">
                                <span className="fw-bold text-dark">₹{product.price}</span>
                                {product.originalPrice && (
                                    <span className="text-muted text-decoration-line-through small" style={{fontSize: '0.8rem'}}>
                                        ₹{product.originalPrice}
                                    </span>
                                )}
                                {product.originalPrice && (
                                    <span className="text-success small fw-bold">
                                        {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% off
                                    </span>
                                )}
                            </div>

                            <Button 
                                variant="outline-dark" 
                                className="mt-auto w-100 rounded-1 d-flex align-items-center justify-content-center gap-1"
                                size="sm"
                                onClick={() => addToCart(product, 1, product.sizes ? product.sizes[0] : 'Free')}
                            >
                                <FaShoppingCart size={12} /> 
                                <span className="d-none d-md-inline">Add to Cart</span>
                                <span className="d-md-none" style={{fontSize: '0.75rem'}}>Add</span>
                            </Button>
                        </Card.Body>
                     </Card>
                   </Col>
                 ))}
               </Row>
            ) : (
               <div className="text-center py-5 bg-white rounded shadow-sm">
                  <h4 className="text-muted">No items found.</h4>
                  <Button variant="link" onClick={() => { setSearchQuery(''); setSelectedGender('All'); setSelectedCategory('All'); setQuickPrice(0, 100000); }}>
                      Clear All Filters
                  </Button>
               </div>
            )}
          </Col>
        </Row>

        {/* Mobile Left Drawer */}
        <Offcanvas show={showFilters} onHide={() => setShowFilters(false)} placement="start" style={{maxWidth: '85%'}}>
          <Offcanvas.Header className="border-bottom justify-content-between">
              <h5 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Filter & Sort</h5>
              <Button variant="link" onClick={() => setShowFilters(false)} className="text-dark p-0"><FaTimes size={24}/></Button>
          </Offcanvas.Header>
          <Offcanvas.Body className="pb-5">
              <div className="mb-4">
                  <h6 className="fw-bold mb-2 small text-uppercase">Sort By</h6>
                  <div className="d-flex gap-2">
                     <Button variant={sortOption === 'newest' ? "dark" : "outline-secondary"} size="sm" onClick={() => setSortOption('newest')} className="rounded-pill">Newest</Button>
                     <Button variant={sortOption === 'lowToHigh' ? "dark" : "outline-secondary"} size="sm" onClick={() => setSortOption('lowToHigh')} className="rounded-pill">Low to High</Button>
                     <Button variant={sortOption === 'highToLow' ? "dark" : "outline-secondary"} size="sm" onClick={() => setSortOption('highToLow')} className="rounded-pill">High to Low</Button>
                  </div>
              </div>
              <FilterContent />
          </Offcanvas.Body>
          <div className="p-3 border-top bg-white sticky-bottom">
              <Button variant="dark" className="w-100 py-2 fw-bold" onClick={() => setShowFilters(false)}>
                  Show Results ({filteredProducts.length})
              </Button>
          </div>
        </Offcanvas>

      </Container>
    </div>
  );
};

export default Shop;