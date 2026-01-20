import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaHistory, FaAward, FaGlobe, FaStar } from 'react-icons/fa';
import { doc, getDoc } from 'firebase/firestore'; 
import { db } from '../firebase/config';

const History = () => {
  const [historyData, setHistoryData] = useState({
    title: 'Our Journey',
    text: 'Started as a small boutique in the heart of the city...'
  });
  
  // Default Cards agar DB khali ho
  const [cards, setCards] = useState([
    { year: '2015', title: 'The Beginning', desc: 'Started as a small boutique in the heart of the city.' },
    { year: '2018', title: 'Award Winning', desc: 'Recognized for "Best Ethnic Wear Collection".' },
    { year: '2023', title: 'Going Global', desc: 'Launched our online store serving customers worldwide.' }
  ]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const docRef = doc(db, 'settings', 'homePage');
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.history) setHistoryData(data.history);
          if (data.historyCards && data.historyCards.length > 0) setCards(data.historyCards);
        }
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return null;

  // Function to pick a random icon (just for visual variety)
  const getIcon = (index) => {
      const icons = [<FaHistory />, <FaAward />, <FaGlobe />, <FaStar />];
      return icons[index % icons.length];
  };

  return (
    <section id="history" className="py-5 bg-light">
      <Container>
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
            {historyData.title}
          </h2>
          <div className="bg-dark mx-auto mt-3 mb-4" style={{ width: '60px', height: '3px' }}></div>
          <p className="lead text-muted mx-auto" style={{ maxWidth: '700px' }}>
            {historyData.text}
          </p>
        </div>

        <Row className="g-4 justify-content-center">
          {cards.map((item, index) => (
            <Col md={4} key={index}>
              <Card className="text-center border-0 shadow-sm h-100 py-4 hover-shadow transition-all">
                <Card.Body>
                  <div className="mb-3 text-warning fs-2">
                    {getIcon(index)}
                  </div>
                  <h4 className="fw-bold">{item.year}</h4>
                  <h5 className="fw-bold my-2">{item.title}</h5>
                  <p className="text-muted">{item.desc}</p>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Container>
      
      <style>
        {`
            .hover-shadow:hover {
                transform: translateY(-5px);
                box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
            }
            .transition-all {
                transition: all 0.3s ease;
            }
        `}
      </style>
    </section>
  );
};

export default History;