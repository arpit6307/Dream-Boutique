import React, { useState, useEffect, useMemo } from 'react';
import { Container, Button, Form, Alert, Row, Col, Card, Badge, InputGroup, Spinner, Tabs, Tab, ProgressBar, OverlayTrigger, Tooltip, ListGroup } from 'react-bootstrap';
import { collection, getDocs, setDoc, deleteDoc, doc, writeBatch, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase/config'; 
import { FaTag, FaCheckCircle, FaClock, FaTrash, FaPlus, FaMagic, FaCopy, FaSync } from 'react-icons/fa'; 
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';

const StatCard = ({ icon, title, value, variant }) => (
    <Card className={`h-100 bg-light-${variant} border-${variant} shadow-sm`}>
        <Card.Body className="d-flex align-items-center">
            <div className={`me-3 text-${variant} fs-1`}>{icon}</div>
            <div>
                <h5 className="mb-0 text-muted small text-uppercase fw-bold">{title}</h5>
                <p className={`fs-2 fw-bold mb-0 text-${variant}`}>{value}</p>
            </div>
        </Card.Body>
    </Card>
);

const generateCouponCode = (prefix = '') => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    return prefix ? `${prefix.toUpperCase()}-${code}` : code;
};

const CouponManagement = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('create');
    const [copiedCode, setCopiedCode] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    const initialCouponState = { code: '', type: 'percentage', value: 10, minSpend: 0, expiryDate: '', usageLimit: 100, isActive: true };
    const [newCoupon, setNewCoupon] = useState(initialCouponState);
    const [bulkPrefix, setBulkPrefix] = useState('SALE');
    const [bulkCount, setBulkCount] = useState(5);

    const fetchCoupons = async (isRefresh = false) => {
        if (isRefresh) setIsRefreshing(true);
        else setLoading(true);
        try {
            const couponsQuery = query(collection(db, 'coupons'), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(couponsQuery);
            const couponsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCoupons(couponsList);
        } catch (err) { setError('Could not load coupons.'); } 
        finally { 
            if (isRefresh) setIsRefreshing(false);
            else setLoading(false);
        }
    };

    useEffect(() => { fetchCoupons(); }, []);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setNewCoupon(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    // ✅ FIXED: Handle Add Coupon Logic
    const handleAddCoupon = async (e) => {
        e.preventDefault();
        if (!newCoupon.code || !newCoupon.value) { 
            alert('Please fill code and value.'); 
            return; 
        }
        
        setIsSubmitting(true);
        try {
            const couponRef = doc(db, 'coupons', newCoupon.code.toUpperCase());
            
            // ✅ Date Fix: Check if date is empty string, convert to null
            const expiry = newCoupon.expiryDate ? newCoupon.expiryDate : null;

            await setDoc(couponRef, {
                ...newCoupon, 
                code: newCoupon.code.toUpperCase(), 
                value: Number(newCoupon.value),
                minSpend: Number(newCoupon.minSpend), 
                usageLimit: Number(newCoupon.usageLimit),
                expiryDate: expiry, // ✅ Use safe expiry
                usageCount: 0, 
                createdAt: new Date(),
            });

            setNewCoupon(initialCouponState);
            await fetchCoupons(true);
            alert("Coupon Created Successfully! 🎉");
        } catch (e) { 
            console.error(e); 
            if (e.code === 'permission-denied') {
                setError("Permission Denied: You need Admin access to create coupons.");
            } else {
                setError("Failed to create coupon: " + e.message);
            }
        }
        setIsSubmitting(false);
    };
    
    const handleBulkGenerate = async () => {
        if (!bulkPrefix || bulkCount < 1) { alert("Please provide a prefix and a valid count."); return; }
        if (!window.confirm(`Generate ${bulkCount} coupons with prefix "${bulkPrefix}"?`)) return;
        setIsSubmitting(true);
        try {
            const batch = writeBatch(db);
            for (let i = 0; i < bulkCount; i++) {
                const code = generateCouponCode(bulkPrefix);
                const couponRef = doc(db, "coupons", code);
                
                // ✅ Date Fix for Bulk too
                const expiry = newCoupon.expiryDate ? newCoupon.expiryDate : null;

                batch.set(couponRef, { 
                    ...newCoupon, 
                    code, 
                    expiryDate: expiry, // ✅ Use safe expiry
                    usageCount: 0, 
                    createdAt: new Date() 
                });
            }
            await batch.commit();
            await fetchCoupons(true);
            alert(`Generated ${bulkCount} coupons successfully!`);
        } catch (e) {
            console.error(e);
            setError("Failed to generate bulk coupons.");
        }
        setIsSubmitting(false);
    };

    const handleDeleteCoupon = async (code) => {
        if (window.confirm(`Are you sure you want to delete "${code}"?`)) {
            try {
                await deleteDoc(doc(db, 'coupons', code));
                await fetchCoupons(true);
            } catch (e) {
                console.error(e);
                alert("Failed to delete. Check permissions.");
            }
        }
    };

    const handleToggleStatus = async (coupon) => {
        try {
            const couponRef = doc(db, 'coupons', coupon.id);
            await setDoc(couponRef, { isActive: !coupon.isActive }, { merge: true });
            await fetchCoupons(true);
        } catch (e) {
            console.error(e);
            alert("Failed to update status.");
        }
    };
    
    const handleCopy = (code) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const getStatus = (coupon) => {
        if (!coupon.isActive) return { text: 'Inactive', variant: 'secondary' };
        if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) return { text: 'Expired', variant: 'danger' };
        if (coupon.usageCount >= coupon.usageLimit) return { text: 'Used Up', variant: 'warning' };
        return { text: 'Active', variant: 'success' };
    };
    
    const filteredCoupons = useMemo(() => {
        return coupons
            .filter(c => statusFilter === 'All' || getStatus(c).text === statusFilter)
            .filter(c => c.code.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [coupons, searchTerm, statusFilter]);
    
    const couponStats = useMemo(() => {
        const now = new Date();
        const activeCoupons = coupons.filter(c => c.isActive && (!c.expiryDate || new Date(c.expiryDate) > now) && c.usageCount < c.usageLimit);
        return { total: coupons.length, active: activeCoupons.length, expired: coupons.length - activeCoupons.length };
    }, [coupons]);

    return (
        <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
            <AdminSidebar open={sidebarOpen} />
            <div className="flex-grow-1 d-flex flex-column transition-all" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}>
                <Container fluid className="p-4">
                    <h3 className="fw-bold mb-4" style={{ fontFamily: 'Playfair Display' }}>Coupon Management</h3>
                    
                    <Row className="mb-4 g-3">
                        <Col md={4}><StatCard icon={<FaTag />} title="Total Coupons" value={couponStats.total} variant="primary" /></Col>
                        <Col md={4}><StatCard icon={<FaCheckCircle />} title="Active Now" value={couponStats.active} variant="success" /></Col>
                        <Col md={4}><StatCard icon={<FaClock />} title="Expired/Used" value={couponStats.expired} variant="danger" /></Col>
                    </Row>

                    {error && <Alert variant="danger">{error}</Alert>}

                    <Row>
                        <Col lg={8} className="mb-3 mb-lg-0">
                            <Card className="border-0 shadow-sm">
                                <Card.Header className="d-flex justify-content-between align-items-center bg-white py-3">
                                    <h5 className="m-0 fw-bold">Active Coupons</h5>
                                    <div className="d-flex align-items-center gap-2">
                                        <Form.Control size="sm" type="text" placeholder="Search code..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{width: '200px'}} />
                                        <Button variant="light" size="sm" onClick={() => fetchCoupons(true)} disabled={isRefreshing}>
                                            {isRefreshing ? <Spinner animation="border" size="sm" /> : <FaSync />}
                                        </Button>
                                    </div>
                                </Card.Header>
                                <Card.Body>
                                    <div className="mb-3">
                                        {['All', 'Active', 'Inactive', 'Expired', 'Used Up'].map(status => (
                                            <Button key={status} size="sm" variant={statusFilter === status ? 'dark' : 'outline-secondary'} onClick={() => setStatusFilter(status)} className="me-2 rounded-pill fw-bold mb-2">{status}</Button>
                                        ))}
                                    </div>

                                    <ListGroup variant="flush">
                                        {loading ? <div className="text-center p-4"><Spinner animation="border" /></div> : filteredCoupons.length > 0 ? filteredCoupons.map(coupon => {
                                            const status = getStatus(coupon);
                                            const usagePercent = Math.min((coupon.usageCount / coupon.usageLimit) * 100, 100);
                                            return (
                                                <ListGroup.Item key={coupon.id} className="p-3 border-bottom">
                                                    <Row className="align-items-center">
                                                        <Col md={4}>
                                                            <div className="d-flex align-items-center">
                                                                <Badge bg={status.variant} className="me-2">{status.text}</Badge>
                                                                <code className="fs-5 fw-bold text-dark">{coupon.code}</code>
                                                                <Button variant="link" size="sm" className="p-0 ms-2 text-muted" onClick={() => handleCopy(coupon.code)}>
                                                                    {copiedCode === coupon.code ? <FaCheckCircle className="text-success"/> : <FaCopy />}
                                                                </Button>
                                                            </div>
                                                            <div className="mt-2">
                                                                <ProgressBar now={usagePercent} style={{height: '6px'}} variant="info"/>
                                                                <small className="text-muted" style={{fontSize: '0.75rem'}}>{coupon.usageCount || 0} / {coupon.usageLimit} uses</small>
                                                            </div>
                                                        </Col>
                                                        <Col md={5}>
                                                            <p className="mb-1 fw-bold">
                                                                {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} FLAT OFF`}
                                                            </p>
                                                            <p className="mb-0 small text-muted">Min Spend: ₹{coupon.minSpend || 0} • Expires: {coupon.expiryDate ? new Date(coupon.expiryDate).toLocaleDateString() : 'Never'}</p>
                                                        </Col>
                                                        <Col md={3} className="text-end">
                                                            <Form.Check type="switch" inline checked={coupon.isActive} onChange={() => handleToggleStatus(coupon)} className="me-3" title="Toggle Status"/>
                                                            <Button variant="light" size="sm" className="text-danger hover-scale" onClick={() => handleDeleteCoupon(coupon.id)}><FaTrash /></Button>
                                                        </Col>
                                                    </Row>
                                                </ListGroup.Item>
                                            );
                                        }) : <p className="text-center text-muted mt-3">No coupons found.</p>}
                                    </ListGroup>
                                </Card.Body>
                            </Card>
                        </Col>
                        
                        <Col lg={4}>
                            <Card className="border-0 shadow-sm">
                                <Card.Header className="bg-white py-3 fw-bold">Create Coupon</Card.Header>
                                <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3 px-3 pt-2" fill>
                                    <Tab eventKey="create" title="Single">
                                        <Card.Body>
                                          <Form onSubmit={handleAddCoupon}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="small fw-bold">Coupon Code</Form.Label>
                                                    <InputGroup>
                                                        <Form.Control type="text" name="code" value={newCoupon.code} onChange={handleInputChange} placeholder="Ex: SAVE20" required className="text-uppercase"/>
                                                        <Button variant="outline-secondary" onClick={() => setNewCoupon(prev => ({ ...prev, code: generateCouponCode() }))}><FaMagic/></Button>
                                                    </InputGroup>
                                                </Form.Group>
                                                <Row>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label className="small fw-bold">Type</Form.Label>
                                                            <Form.Select name="type" value={newCoupon.type} onChange={handleInputChange}>
                                                                <option value="percentage">Percentage (%)</option>
                                                                <option value="flat">Flat Amount (₹)</option>
                                                            </Form.Select>
                                                        </Form.Group>
                                                    </Col>
                                                    <Col md={6}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label className="small fw-bold">Value</Form.Label>
                                                            <Form.Control type="number" name="value" value={newCoupon.value} onChange={handleInputChange} required min="0" />
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                                <Row>
                                                    <Col md={6}><Form.Group className="mb-3"><Form.Label className="small fw-bold">Min. Spend (₹)</Form.Label><Form.Control type="number" name="minSpend" value={newCoupon.minSpend} onChange={handleInputChange} min="0" /></Form.Group></Col>
                                                    <Col md={6}><Form.Group className="mb-3"><Form.Label className="small fw-bold">Usage Limit</Form.Label><Form.Control type="number" name="usageLimit" value={newCoupon.usageLimit} onChange={handleInputChange} min="1" /></Form.Group></Col>
                                                </Row>
                                                <Form.Group className="mb-3"><Form.Label className="small fw-bold">Expiry Date</Form.Label><Form.Control type="date" name="expiryDate" value={newCoupon.expiryDate} onChange={handleInputChange} /></Form.Group>
                                                <Form.Group className="mb-3"><Form.Check type="switch" label="Active Immediately" checked={newCoupon.isActive} onChange={(e) => setNewCoupon(prev => ({...prev, isActive: e.target.checked}))} /></Form.Group>
                                                <div className="d-grid"><Button type="submit" variant="dark" disabled={isSubmitting}>{isSubmitting ? <Spinner as="span" size="sm"/> : <><FaPlus className="me-2"/> Create Coupon</>}</Button></div>
                                            </Form>
                                        </Card.Body>
                                    </Tab>
                                    <Tab eventKey="bulk" title="Bulk">
                                        <Card.Body>
                                            <p className="small text-muted mb-3">Generates multiple codes with same settings.</p>
                                            <Row className="mb-3">
                                                <Col xs={7}><Form.Label className="small fw-bold">Prefix</Form.Label><Form.Control value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value.toUpperCase())} placeholder="SALE" /></Col>
                                                <Col xs={5}><Form.Label className="small fw-bold">Count</Form.Label><Form.Control type="number" value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} min="1" max="100" /></Col>
                                            </Row>
                                            <div className="d-grid"><Button variant="info" className="text-white fw-bold" onClick={handleBulkGenerate} disabled={isSubmitting}>{isSubmitting ? <Spinner as="span" size="sm"/> : `Generate ${bulkCount} Codes`}</Button></div>
                                        </Card.Body>
                                    </Tab>
                                </Tabs>
                            </Card>
                        </Col>
                    </Row>
                </Container>
                <AdminFooter />
            </div>
        </div>
    );
};

export default CouponManagement;