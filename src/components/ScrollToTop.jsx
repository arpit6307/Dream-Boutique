import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom'; 
import { FaLongArrowAltUp } from 'react-icons/fa';

const ScrollToTop = () => {
  const { pathname, state } = useLocation(); // ✅ 'state' bhi nikala check karne ke liye
  const [isVisible, setIsVisible] = useState(false);

  // ✅ 1. AUTOMATIC SCROLL TO TOP (Smart Logic)
  useEffect(() => {
    // Logic: Agar 'scrollTo' command aayi hai (Footer Contact Click), to Top par mat jao.
    // Home.jsx usse handle karega. Agar normal page change hai, to Top par jao.
    if (!state?.scrollTo) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant"
      });
    }
  }, [pathname, state]);

  // ✅ 2. BUTTON VISIBILITY LOGIC (Same as before)
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  // ✅ 3. BUTTON CLICK SCROLL (Manual Click par Hamesha Top jayega)
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <>
      {isVisible && (
        <div 
          onClick={scrollToTop}
          className="scroll-top-btn d-flex align-items-center justify-content-center shadow-lg"
          style={{
            position: 'fixed',
            bottom: '40px',
            right: '40px',
            zIndex: 999,
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            backgroundColor: '#d4af37', // Gold color
            color: '#fff',
            cursor: 'pointer',
            transition: 'all 0.3s ease-in-out'
          }}
        >
          <FaLongArrowAltUp size={24} />
        </div>
      )}
    </>
  );
};

export default ScrollToTop;