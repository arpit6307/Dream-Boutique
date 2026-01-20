import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Image } from 'react-bootstrap';
import { doc, getDoc } from 'firebase/firestore'; 
import { db } from '../firebase/config';

const About = () => {
  const [aboutData, setAboutData] = useState({
    title: "Weaving Dreams into Reality",
    text: "At Dream Boutique, fashion is not just about clothing...",
    image: "" 
  });

  const defaultImage = "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80";

  useEffect(() => {
    const fetchAbout = async () => {
      try {
        const docRef = doc(db, 'settings', 'homePage');
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().about) {
          setAboutData(prev => ({
            ...prev,
            ...docSnap.data().about
          }));
        }
      } catch (error) {
        console.error("Error fetching About section:", error);
      }
    };
    fetchAbout();
  }, []);

  const displayImage = (aboutData.image && aboutData.image !== "") ? aboutData.image : defaultImage;

  return (
    <section id="about" className="py-5 bg-white">
      <Container>
        <Row className="align-items-center g-5">
          <Col lg={6}>
            <Image 
              src={displayImage} 
              alt="About Dream Boutique" 
              fluid 
              rounded 
              className="shadow w-100 object-fit-cover"
              style={{ maxHeight: '500px' }}
            />
          </Col>

          <Col lg={6}>
            <h6 className="text-uppercase text-muted tracking-wide mb-2">Our Story</h6>
            <h2 className="display-5 fw-bold mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
              {aboutData.title}
            </h2>
            <p className="lead text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>
              {aboutData.text}
            </p>
            <div className="mt-4">
               {/* ✅ FONT CHANGED TO 'Playfair Display' */}
               <span className="text-warning display-6 fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>Dream Boutique</span>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default About;