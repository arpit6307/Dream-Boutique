import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, Badge, Tabs, Tab, InputGroup } from 'react-bootstrap';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore'; 
import { db } from '../../firebase/config';
import { uploadToCloudinary } from '../../utils/uploadToCloudinary'; 
import { FaGlobe, FaSave, FaBars, FaImage, FaHistory, FaInfoCircle, FaEnvelope, FaCloudUploadAlt, FaCheckCircle, FaPlus, FaTrash, FaFacebook, FaInstagram, FaTwitter, FaPinterest, FaQuestionCircle, FaShieldAlt } from 'react-icons/fa';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';

const WebsiteSettings = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [products, setProducts] = useState([]);

  // ✅ 1. BRAND, FOOTER & CONTACT SETTINGS (Unified)
  const [brandSettings, setBrandSettings] = useState({
    brandPart1: 'Dream',
    brandPart2: 'Boutique',
    footerDesc: 'Weaving traditions into modern elegance.',
    newsletterText: 'Subscribe to receive updates, access to exclusive deals, and more.',
    address: 'Hazratganj, Lucknow, India', // Default
    phone: '+91 98765 43210',             // Default
    email: 'support@dreamboutique.com',   // Default
    socials: { instagram: '', facebook: '', twitter: '', pinterest: '' },
    privacyPolicy: 'We collect personal information solely for processing orders...',
    faqs: [{ q: 'How can I track my order?', a: 'You can track your order via the Track Order link in the footer.' }]
  });

  // Existing States
  const [about, setAbout] = useState({ title: '', text: '', image: '' });
  const [aboutImageFile, setAboutImageFile] = useState(null);

  const [history, setHistory] = useState({ title: '', text: '' });
  const [historyCards, setHistoryCards] = useState([]);
  
  const [gallery, setGallery] = useState([
    { title: '', img: '', productId: '' }, 
    { title: '', img: '', productId: '' }, 
    { title: '', img: '', productId: '' }
  ]);

  // Fetch Data on Load
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // A. Fetch All General Settings (Brand, Contact, Footer) from ONE doc
        const brandSnap = await getDoc(doc(db, 'settings', 'website'));
        if (brandSnap.exists()) {
            setBrandSettings(prev => ({ ...prev, ...brandSnap.data() }));
        }

        // B. Fetch Home Page Settings (About, History, Gallery)
        const docRef = doc(db, 'settings', 'homePage');
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.about) setAbout({ ...data.about, image: data.about.image || '' });
          if (data.history) setHistory(data.history);
          if (data.historyCards) setHistoryCards(data.historyCards);
          if (data.gallery) setGallery(data.gallery);
        }

        // C. Fetch Products for Gallery Selection
        const productsSnap = await getDocs(collection(db, 'products'));
        const productsList = productsSnap.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name,
          image: doc.data().image
        }));
        setProducts(productsList);

      } catch (error) {
        console.error("Error loading data:", error);
        setMsg({ type: 'danger', text: 'Failed to load data.' });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Handlers
  const handleBrandChange = (e) => {
    setBrandSettings({ ...brandSettings, [e.target.name]: e.target.value });
  };

  const handleSocialChange = (e) => {
    const { name, value } = e.target;
    setBrandSettings(prev => ({ 
      ...prev, 
      socials: { ...prev.socials, [name]: value } 
    }));
  };

  const handleFaqChange = (index, field, value) => {
    const newFaqs = [...brandSettings.faqs];
    newFaqs[index][field] = value;
    setBrandSettings(prev => ({ ...prev, faqs: newFaqs }));
  };

  const addFaq = () => setBrandSettings(prev => ({ ...prev, faqs: [...prev.faqs, { q: '', a: '' }] }));
  
  const removeFaq = (index) => {
    const newFaqs = brandSettings.faqs.filter((_, i) => i !== index);
    setBrandSettings(prev => ({ ...prev, faqs: newFaqs }));
  };

  const handleProductSelect = (index, productId) => {
    const selectedProduct = products.find(p => p.id === productId);
    const newGallery = [...gallery];

    if (selectedProduct) {
      newGallery[index] = {
        title: selectedProduct.name,
        img: selectedProduct.image,
        productId: selectedProduct.id
      };
    } else {
      newGallery[index] = { title: '', img: '', productId: '' };
    }
    setGallery(newGallery);
  };

  const handleTitleChange = (index, value) => {
    const newGallery = [...gallery];
    newGallery[index].title = value;
    setGallery(newGallery);
  };

  const handleHistoryCardChange = (index, field, value) => {
    const newCards = [...historyCards];
    newCards[index][field] = value;
    setHistoryCards(newCards);
  };

  const addHistoryCard = () => {
    setHistoryCards([...historyCards, { year: '', title: '', desc: '' }]);
  };

  const removeHistoryCard = (index) => {
    const newCards = historyCards.filter((_, i) => i !== index);
    setHistoryCards(newCards);
  };

  const handleAboutImageChange = (e) => {
    if (e.target.files[0]) {
      setAboutImageFile(e.target.files[0]);
    }
  };

  // ✅ MAIN SAVE FUNCTION
  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      // 1. Upload Image if changed
      let aboutImageUrl = about.image || ""; 
      if (aboutImageFile) {
        const uploadedUrl = await uploadToCloudinary(aboutImageFile);
        if (uploadedUrl) aboutImageUrl = uploadedUrl;
      }
      if (aboutImageUrl === undefined) aboutImageUrl = "";

      // 2. Save ALL Website Settings (Brand, Contact, Footer, Policies)
      await setDoc(doc(db, 'settings', 'website'), brandSettings);

      // 3. Save Home Page Data
      await setDoc(doc(db, 'settings', 'homePage'), {
        about: { ...about, image: aboutImageUrl },
        history,
        historyCards, 
        gallery
      });

      // Update local state for image
      setAbout(prev => ({ ...prev, image: aboutImageUrl }));
      setAboutImageFile(null);

      setMsg({ type: 'success', text: 'All Settings Updated Successfully!' });
    } catch (error) {
      console.error("Save Error:", error);
      setMsg({ type: 'danger', text: 'Failed to update settings. Check console.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      <AdminSidebar open={sidebarOpen} />
      
      <div className="flex-grow-1 d-flex flex-column transition-all" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}>
        <div className="p-4 flex-grow-1">
            
            <div className="d-flex justify-content-between align-items-center mb-5">
                 <div className="d-flex align-items-center gap-3">
                    <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                      <FaBars />
                    </Button>
                    <div>
                      <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Website Settings</h3>
                      <small className="text-muted">Manage Brand, Contact, Content & Footer</small>
                    </div>
                 </div>
                 <Button variant="dark" className="shadow fw-bold text-uppercase px-4" onClick={handleSave} disabled={saving}>
                    {saving ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Changes</>}
                 </Button>
            </div>

            {msg && <Alert variant={msg.type} onClose={() => setMsg('')} dismissible className="fw-bold shadow-sm border-0">{msg.text}</Alert>}

            {loading ? <div className="text-center py-5"><Spinner animation="border" /></div> : (
                <Tabs defaultActiveKey="general" id="settings-tabs" className="mb-4 custom-tabs">
                    
                    {/* TAB 1: GENERAL (Brand & Contact) */}
                    <Tab eventKey="general" title="General & Contact">
                        <Row className="g-4">
                            {/* Brand Identity */}
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                   <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center gap-2">
                                      <FaGlobe className="text-primary"/> Site Identity (Brand Name)
                                   </Card.Header>
                                   <Card.Body>
                                      <Row className="g-3">
                                         <Col md={6}>
                                            <Form.Group>
                                               <Form.Label className="fw-bold small">Brand Part 1 (Black)</Form.Label>
                                               <Form.Control type="text" name="brandPart1" value={brandSettings.brandPart1} onChange={handleBrandChange} className="fw-bold"/>
                                            </Form.Group>
                                         </Col>
                                         <Col md={6}>
                                            <Form.Group>
                                               <Form.Label className="fw-bold small">Brand Part 2 (Gold)</Form.Label>
                                               <Form.Control type="text" name="brandPart2" value={brandSettings.brandPart2} onChange={handleBrandChange} className="fw-bold text-warning"/>
                                            </Form.Group>
                                         </Col>
                                         <Col md={12}>
                                              <div className="p-3 bg-light rounded border d-flex align-items-center gap-2">
                                                  <small className="text-muted text-uppercase fw-bold">Preview:</small>
                                                  <span className="fw-bold fs-4 text-uppercase" style={{ fontFamily: 'Playfair Display, serif' }}>
                                                     <span className="text-dark">{brandSettings.brandPart1}</span>
                                                     <span className="text-warning">{brandSettings.brandPart2}</span>
                                                  </span>
                                              </div>
                                         </Col>
                                      </Row>
                                   </Card.Body>
                                </Card>
                            </Col>

                            {/* Contact Information - NOW LINKED TO brandSettings */}
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center gap-2">
                                        <FaEnvelope className="text-danger"/> Contact Information (Footer)
                                    </Card.Header>
                                    <Card.Body>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="small fw-bold text-muted">Email Address</Form.Label>
                                                    <Form.Control type="email" name="email" value={brandSettings.email} onChange={handleBrandChange} />
                                                </Form.Group>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="small fw-bold text-muted">Phone Number</Form.Label>
                                                    <Form.Control type="text" name="phone" value={brandSettings.phone} onChange={handleBrandChange} />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="small fw-bold text-muted">Physical Address</Form.Label>
                                                    <Form.Control as="textarea" rows={4} name="address" value={brandSettings.address} onChange={handleBrandChange} />
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>
                        </Row>
                    </Tab>

                    {/* TAB 2: FOOTER & SOCIALS */}
                    <Tab eventKey="footer" title="Footer & Socials">
                        <Row className="g-4">
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold">Footer Content</Card.Header>
                                    <Card.Body>
                                        <Row className="g-3">
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label className="small fw-bold">Brand Description</Form.Label>
                                                    <Form.Control as="textarea" rows={2} name="footerDesc" value={brandSettings.footerDesc} onChange={handleBrandChange} />
                                                </Form.Group>
                                            </Col>
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label className="small fw-bold">"Stay in the Loop" Text</Form.Label>
                                                    <Form.Control as="textarea" rows={2} name="newsletterText" value={brandSettings.newsletterText} onChange={handleBrandChange} />
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>

                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold">Social Media Links</Card.Header>
                                    <Card.Body>
                                        <Row className="g-3">
                                            <Col md={6}><InputGroup><InputGroup.Text><FaInstagram/></InputGroup.Text><Form.Control placeholder="Instagram URL" name="instagram" value={brandSettings.socials?.instagram || ''} onChange={handleSocialChange} /></InputGroup></Col>
                                            <Col md={6}><InputGroup><InputGroup.Text><FaFacebook/></InputGroup.Text><Form.Control placeholder="Facebook URL" name="facebook" value={brandSettings.socials?.facebook || ''} onChange={handleSocialChange} /></InputGroup></Col>
                                            <Col md={6}><InputGroup><InputGroup.Text><FaTwitter/></InputGroup.Text><Form.Control placeholder="Twitter URL" name="twitter" value={brandSettings.socials?.twitter || ''} onChange={handleSocialChange} /></InputGroup></Col>
                                            <Col md={6}><InputGroup><InputGroup.Text><FaPinterest/></InputGroup.Text><Form.Control placeholder="Pinterest URL" name="pinterest" value={brandSettings.socials?.pinterest || ''} onChange={handleSocialChange} /></InputGroup></Col>
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>
                        </Row>
                    </Tab>

                    {/* TAB 3: POLICIES & FAQs */}
                    <Tab eventKey="support" title="Policies & FAQs">
                        <Row className="g-4">
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center gap-2"><FaShieldAlt/> Privacy Policy</Card.Header>
                                    <Card.Body>
                                        <Form.Control as="textarea" rows={10} name="privacyPolicy" value={brandSettings.privacyPolicy} onChange={handleBrandChange} placeholder="Enter full privacy policy text here..." />
                                    </Card.Body>
                                </Card>
                            </Col>

                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center gap-2"><FaQuestionCircle/> FAQs Manager</div>
                                        <Button size="sm" variant="dark" onClick={addFaq}><FaPlus/> Add FAQ</Button>
                                    </Card.Header>
                                    <Card.Body>
                                        {brandSettings.faqs?.map((faq, index) => (
                                            <div key={index} className="bg-light p-3 rounded mb-3 border relative">
                                                <div className="d-flex justify-content-between mb-2">
                                                    <small className="fw-bold text-muted">Question {index + 1}</small>
                                                    <Button variant="link" className="text-danger p-0" onClick={() => removeFaq(index)}><FaTrash/></Button>
                                                </div>
                                                <Form.Control className="mb-2 fw-bold" placeholder="Question" value={faq.q} onChange={(e) => handleFaqChange(index, 'q', e.target.value)} />
                                                <Form.Control as="textarea" rows={2} placeholder="Answer" value={faq.a} onChange={(e) => handleFaqChange(index, 'a', e.target.value)} />
                                            </div>
                                        ))}
                                    </Card.Body>
                                </Card>
                            </Col>
                        </Row>
                    </Tab>

                    {/* TAB 4: CONTENT (Home Page) */}
                    <Tab eventKey="content" title="Home Page Content">
                        <Row className="g-4">
                            {/* ABOUT SECTION */}
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center gap-2">
                                        <FaInfoCircle className="text-info"/> About Section
                                    </Card.Header>
                                    <Card.Body>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="small fw-bold text-muted">Title</Form.Label>
                                                    <Form.Control type="text" value={about.title} onChange={(e) => setAbout({...about, title: e.target.value})} />
                                                </Form.Group>
                                                <Form.Group>
                                                    <Form.Label className="small fw-bold text-muted">Description</Form.Label>
                                                    <Form.Control as="textarea" rows={6} value={about.text} onChange={(e) => setAbout({...about, text: e.target.value})} />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Label className="small fw-bold text-muted">About Image</Form.Label>
                                                <Form.Group className="text-center p-4 border border-dashed rounded bg-light" style={{ minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Form.Label htmlFor="about-img-upload" className="cursor-pointer w-100 mb-0">
                                                        {aboutImageFile ? <div className="text-success fw-bold"><FaCheckCircle className="mb-2 fs-3"/><br/>Selected: {aboutImageFile.name}</div> : about.image ? <div><img src={about.image} alt="About" className="img-fluid rounded mb-2 shadow-sm" style={{ maxHeight: '200px' }} /><div className="text-muted small">Click to Change</div></div> : <div className="text-muted"><FaCloudUploadAlt className="mb-2 fs-1 text-primary"/><br/><span className="fw-bold">Upload Image</span></div>}
                                                    </Form.Label>
                                                    <Form.Control id="about-img-upload" type="file" accept="image/*" onChange={handleAboutImageChange} className="d-none" />
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>

                            {/* HISTORY SECTION */}
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center gap-2"><FaHistory className="text-warning"/> History Section</div>
                                        <Button size="sm" variant="outline-dark" onClick={addHistoryCard}><FaPlus/> Add Card</Button>
                                    </Card.Header>
                                    <Card.Body>
                                        <Row className="mb-4">
                                            <Col md={6}><Form.Control type="text" value={history.title} onChange={(e) => setHistory({...history, title: e.target.value})} placeholder="Main Title"/></Col>
                                            <Col md={6}><Form.Control as="textarea" rows={2} value={history.text} onChange={(e) => setHistory({...history, text: e.target.value})} placeholder="Main Description"/></Col>
                                        </Row>
                                        <Row className="g-3">
                                            {historyCards.map((card, index) => (
                                                <Col md={4} key={index}>
                                                    <div className="p-3 border rounded bg-light position-relative">
                                                        <Button variant="danger" size="sm" className="position-absolute top-0 end-0 m-1 py-0 px-1" onClick={() => removeHistoryCard(index)}><FaTrash /></Button>
                                                        <Form.Control size="sm" className="mb-2" value={card.year} onChange={(e) => handleHistoryCardChange(index, 'year', e.target.value)} placeholder="Year" />
                                                        <Form.Control size="sm" className="mb-2" value={card.title} onChange={(e) => handleHistoryCardChange(index, 'title', e.target.value)} placeholder="Title" />
                                                        <Form.Control size="sm" as="textarea" rows={2} value={card.desc} onChange={(e) => handleHistoryCardChange(index, 'desc', e.target.value)} placeholder="Desc" />
                                                    </div>
                                                </Col>
                                            ))}
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>

                            {/* GALLERY */}
                            <Col lg={12}>
                                <Card className="border-0 shadow-sm">
                                    <Card.Header className="bg-white py-3 fw-bold d-flex align-items-center gap-2">
                                        <FaImage className="text-success"/> Gallery (Top 3 Products)
                                    </Card.Header>
                                    <Card.Body>
                                        <Row>
                                            {gallery.map((item, index) => (
                                                <Col md={4} key={index} className="mb-4 mb-md-0">
                                                    <div className="p-3 border rounded bg-light h-100">
                                                        <Badge bg="dark" className="mb-2">Card {index + 1}</Badge>
                                                        <div className="bg-white rounded border mb-3 d-flex align-items-center justify-content-center overflow-hidden" style={{height: '150px'}}>
                                                            {item.img ? <img src={item.img} alt="preview" className="w-100 h-100 object-fit-cover" /> : <div className="text-muted small">No Product</div>}
                                                        </div>
                                                        <Form.Select size="sm" value={item.productId} onChange={(e) => handleProductSelect(index, e.target.value)} className="mb-2">
                                                            <option value="">-- Choose Product --</option>
                                                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                                        </Form.Select>
                                                        <Form.Control size="sm" type="text" value={item.title} onChange={(e) => handleTitleChange(index, e.target.value)} placeholder="Display Title" />
                                                    </div>
                                                </Col>
                                            ))}
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </Col>
                        </Row>
                    </Tab>

                </Tabs>
            )}
        </div>
        <AdminFooter />
      </div>
    </div>
  );
};

export default WebsiteSettings;