import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap'; 
import { Link, useLocation } from 'react-router-dom'; // ✅ Added useLocation
import { FaGem, FaShippingFast, FaLock, FaArrowRight, FaHandPointRight } from 'react-icons/fa';
import { doc, getDoc } from 'firebase/firestore'; 
import { db } from '../firebase/config';

// Components
import Hero from '../components/Hero'; 
import AnnouncementBanner from '../components/AnnouncementBanner'; 
import ExclusiveRewards from '../components/ExclusiveRewards'; 
import About from '../components/About';
import History from '../components/History';
import Contact from '../components/Contact';

const Home = () => {
  const location = useLocation(); // ✅ Catch the Footer Signal
  
  // Defaults if DB fails
  const [categories, setCategories] = useState([
    { id: 1, title: "Sarees", img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80" },
    { id: 2, title: "Suits", img: "https://images.unsplash.com/photo-1605900533038-d64811a7f6f1?auto=format&fit=crop&w=800&q=80" },
    { id: 3, title: "Lehengas", img: "https://images.unsplash.com/photo-1594595288219-54877eb3f763?auto=format&fit=crop&w=800&q=80" },
  ]);

  const defaultCardImage = "https://placehold.co/400x600?text=No+Image";
  
  // Ref for Auto-Sliding (Mobile)
  const sliderRef = useRef(null);

  // ✅ 1. AUTOMATIC SCROLL LOGIC (From Footer Link)
  useEffect(() => {
    // Check if there is a 'scrollTo' state passed from navigation
    if (location.state && location.state.scrollTo) {
        const sectionId = location.state.scrollTo;
        
        // Thoda delay dete hain taaki page pura load ho jaye
        setTimeout(() => {
            const element = document.getElementById(sectionId);
            if (element) {
                // Header height offset (approx 80px) taaki content chhip na jaye
                const headerOffset = 80;
                const elementPosition = element.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            
                window.scrollTo({
                  top: offsetPosition,
                  behavior: "smooth"
                });
            }
        }, 300); // 300ms delay for safety
        
        // State clear kar dete hain taaki refresh par wapas scroll na ho
        window.history.replaceState({}, document.title);
    }
  }, [location]);

  // 2. Fetch Data from Firebase
  useEffect(() => {
    const fetchSettings = async () => {
        try {
            const snap = await getDoc(doc(db, 'settings', 'homePage'));
            if (snap.exists() && snap.data().gallery) {
                const dbGallery = snap.data().gallery.map((item, idx) => ({ 
                    ...item, 
                    id: idx + 1 
                }));
                if (dbGallery.length > 0) {
                    setCategories(dbGallery);
                }
            }
        } catch (e) {
            console.error("Gallery fetch error:", e);
        }
    };
    fetchSettings();
  }, []);

  // 3. AUTO SLIDE LOGIC (Mobile Only)
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return;

    const scrollStep = 320; // Card width + Gap approx
    const delay = 3000; // 3 Seconds speed

    const autoSlide = setInterval(() => {
        if (!slider) return;
        
        // Agar end mein pahunch gaye to wapas start par jao (Loop)
        if (slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 50) {
            slider.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
            // Nahi to aage badho
            slider.scrollBy({ left: scrollStep, behavior: 'smooth' });
        }
    }, delay);

    // Cleanup
    return () => clearInterval(autoSlide);
  }, [categories]); 

  return (
    <>
      <Hero />
      <AnnouncementBanner />
      <ExclusiveRewards />

      {/* Features Strip */}
      <div className="bg-light py-3 py-md-5 shadow-sm border-top">
        <Container>
          <Row className="text-center g-4">
            <Col md={4} className="d-flex flex-column align-items-center">
              <FaGem size={32} className="text-secondary mb-3" />
              <h6 className="fw-bold text-uppercase mb-1">Premium Quality</h6>
              <small className="text-muted">Handpicked fabrics & authentic designs</small>
            </Col>
            <Col md={4} className="d-flex flex-column align-items-center">
              <FaShippingFast size={32} className="text-secondary mb-3" />
              <h6 className="fw-bold text-uppercase mb-1">Free Shipping</h6>
              <small className="text-muted">On all orders above ₹1999</small>
            </Col>
            <Col md={4} className="d-flex flex-column align-items-center">
              <FaLock size={32} className="text-secondary mb-3" />
              <h6 className="fw-bold text-uppercase mb-1">Secure Payment</h6>
              <small className="text-muted">100% safe & encrypted transactions</small>
            </Col>
          </Row>
        </Container>
      </div>

      {/* ✅ ABOUT SECTION (Target for scroll) */}
      <section id="about" className="py-3 py-md-5">
         <About />
      </section>

      {/* ✅ HISTORY SECTION */}
      <section id="history" className="py-3 py-md-5">
         <History />
      </section>

      {/* Gallery Section */}
      <section id="gallery" className="py-3 py-md-5 bg-white">
        <Container>
          <div className="text-center mb-4 mb-md-5">
            <h2 className="fw-bold display-6" style={{ fontFamily: 'Playfair Display' }}>Shop by Category</h2>
            <div className="bg-dark mx-auto mt-3" style={{ width: '60px', height: '3px' }}></div>
            <p className="text-muted mt-3">Explore our wide range of exclusive ethnic wear.</p>
          </div>
          
          {/* 1. DESKTOP VIEW */}
          <Row className="g-4 d-none d-md-flex">
            {categories.map((cat) => {
              const safeImg = (cat.img && cat.img !== "") ? cat.img : defaultCardImage;
              return (
                <Col md={4} key={cat.id}>
                  <Card className="border-0 shadow-sm h-100 category-card overflow-hidden text-white position-relative">
                    <div className="position-relative h-100">
                      <Card.Img 
                          src={safeImg} 
                          className="h-100 w-100 object-fit-cover" 
                          style={{ minHeight: '450px', transition: 'transform 0.5s ease' }} 
                      />
                      <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark opacity-25"></div>
                    </div>
                    <div className="card-img-overlay d-flex flex-column justify-content-end align-items-center pb-5">
                      <h3 className="fw-bold mb-3 text-white text-uppercase tracking-wider">{cat.title || "Collection"}</h3>
                      <Button as={Link} to="/shop" variant="light" className="rounded-0 px-4 py-2 text-uppercase fw-bold">Explore</Button>
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>

          {/* 2. MOBILE VIEW (Auto-Slide) */}
          <div 
              ref={sliderRef}
              className="d-flex d-md-none gap-3 overflow-auto pb-4 hide-scrollbar snap-x px-2" 
              style={{scrollSnapType: 'x mandatory', scrollBehavior: 'smooth'}}
          >
            {categories.map((cat) => {
               const safeImg = (cat.img && cat.img !== "") ? cat.img : defaultCardImage;
               return (
                  <div 
                    key={cat.id} 
                    className="flex-shrink-0 snap-center position-relative shadow-sm rounded overflow-hidden mx-auto" 
                    style={{width: '85vw', maxWidth: '320px', scrollSnapAlign: 'center'}}
                  >
                      <div style={{height: '450px'}}>
                          <img src={safeImg} alt={cat.title} className="w-100 h-100 object-fit-cover"/>
                          <div className="position-absolute top-0 start-0 w-100 h-100 bg-gradient-to-t from-black to-transparent" style={{background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)'}}></div>
                      </div>
                      <div className="position-absolute bottom-0 start-0 w-100 p-4 text-center text-white">
                          <h3 className="fw-bold text-uppercase mb-3" style={{fontFamily: 'Playfair Display'}}>{cat.title || "Collection"}</h3>
                          <Button as={Link} to="/shop" variant="light" size="sm" className="rounded-pill px-4 fw-bold">
                              Shop Now
                          </Button>
                      </div>
                  </div>
               );
            })}
          </div>
          
          <div className="d-md-none text-center mt-2 text-muted small">
              <FaHandPointRight className="me-1"/> Swipe or wait for auto-slide
          </div>

          <div className="text-center mt-5 d-none d-md-block">
            <Button as={Link} to="/shop" variant="dark" size="lg" className="px-5 py-3 text-uppercase fw-bold rounded-0 shadow-lg">
                View All Collections <FaArrowRight className="ms-2" />
            </Button>
          </div>
        </Container>
      </section>

      {/* ✅ CONTACT SECTION (Target ID: 'contact') */}
      <section id="contact" className="py-3 py-md-5">
         <Contact />
      </section>
    </>
  );
};

export default Home;