import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, Table, Badge, Spinner, InputGroup, ProgressBar } from 'react-bootstrap';
import { collection, getDocs, doc, setDoc, writeBatch, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';
import { FaBolt, FaClock, FaCheckCircle, FaTimesCircle, FaMagic, FaSave, FaSync } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext';

const FlashSaleManagement = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [loading, setLoading] = useState(true);
    const { showToast } = useToast();

    // Sale State
    const [saleConfig, setSaleConfig] = useState({ isActive: false, name: '', endTime: '' });
    const [timeLeft, setTimeLeft] = useState('');
    
    // Products State
    const [products, setProducts] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState({}); // { id: flashPrice }
    const [bulkDiscount, setBulkDiscount] = useState(20); // Default 20%

    // 1. Fetch Data
    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch Settings
            const settingsSnap = await getDoc(doc(db, 'settings', 'flashSale'));
            if (settingsSnap.exists()) {
                setSaleConfig(settingsSnap.data());
            }

            // Fetch Products
            const querySnapshot = await getDocs(collection(db, 'products'));
            const productsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProducts(productsData);

            // Pre-fill selected if they are already in sale
            const preSelected = {};
            productsData.forEach(p => {
                if (p.inFlashSale) {
                    preSelected[p.id] = p.flashPrice || (p.price * 0.8);
                }
            });
            setSelectedProducts(preSelected);

        } catch (error) {
            console.error("Error fetching data:", error);
            showToast("Failed to load data", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    // 2. Timer Logic (Live Countdown)
    useEffect(() => {
        if (!saleConfig.isActive || !saleConfig.endTime) return;
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(saleConfig.endTime).getTime();
            const distance = end - now;

            if (distance < 0) {
                setTimeLeft("EXPIRED");
            } else {
                const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((distance % (1000 * 60)) / 1000);
                setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [saleConfig]);

    // 3. Handlers
    const handleProductSelect = (id, price) => {
        setSelectedProducts(prev => {
            const newSelected = { ...prev };
            if (newSelected[id]) {
                delete newSelected[id]; // Uncheck
            } else {
                newSelected[id] = Math.floor(price * (1 - bulkDiscount / 100)); // Default Bulk Apply
            }
            return newSelected;
        });
    };

    const handlePriceChange = (id, newPrice) => {
        setSelectedProducts(prev => ({ ...prev, [id]: Number(newPrice) }));
    };

    const applyBulkDiscount = () => {
        if (!window.confirm(`Apply ${bulkDiscount}% OFF to all selected products?`)) return;
        const newSelected = {};
        Object.keys(selectedProducts).forEach(id => {
            const product = products.find(p => p.id === id);
            if (product) {
                newSelected[id] = Math.floor(product.price * (1 - bulkDiscount / 100));
            }
        });
        setSelectedProducts(newSelected);
        showToast(`Applied ${bulkDiscount}% discount to selected items!`, "success");
    };

    const handleSaveSale = async () => {
        if (saleConfig.isActive && !saleConfig.endTime) {
            return showToast("Please set an End Time for the sale!", "error");
        }
        
        setLoading(true);
        try {
            const batch = writeBatch(db);

            // 1. Save Settings
            const settingsRef = doc(db, 'settings', 'flashSale');
            batch.set(settingsRef, {
                isActive: saleConfig.isActive,
                name: saleConfig.name,
                endTime: saleConfig.endTime
            });

            // 2. Update Products
            products.forEach(p => {
                const productRef = doc(db, 'products', p.id);
                if (selectedProducts[p.id]) {
                    // Add to Sale
                    batch.update(productRef, {
                        inFlashSale: saleConfig.isActive, // Only active if sale is active
                        flashPrice: selectedProducts[p.id]
                    });
                } else {
                    // Remove from Sale
                    batch.update(productRef, {
                        inFlashSale: false,
                        flashPrice: null
                    });
                }
            });

            await batch.commit();
            showToast(saleConfig.isActive ? "Flash Sale STARTED! ⚡" : "Flash Sale Stopped.", "success");
            fetchData(); // Refresh

        } catch (error) {
            console.error(error);
            showToast("Failed to save sale settings", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
            <AdminSidebar open={sidebarOpen} />
            <div className="flex-grow-1 d-flex flex-column transition-all" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}>
                <Container fluid className="p-4">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h3 className="fw-bold m-0" style={{ fontFamily: 'Playfair Display' }}>
                             <FaBolt className="text-warning me-2"/> Flash Sale Manager
                        </h3>
                        {saleConfig.isActive && (
                            <Badge bg="danger" className="fs-5 px-3 py-2 animate__animated animate__pulse animate__infinite">
                                Live: {timeLeft}
                            </Badge>
                        )}
                    </div>

                    <Row className="g-4">
                        {/* 1. Configuration Panel */}
                        <Col lg={4}>
                            <Card className="border-0 shadow-sm mb-4">
                                <Card.Header className="bg-white fw-bold py-3">Sale Settings</Card.Header>
                                <Card.Body>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="small fw-bold">Status</Form.Label>
                                        <Form.Check 
                                            type="switch" 
                                            id="sale-switch"
                                            label={saleConfig.isActive ? "ACTIVE" : "INACTIVE"}
                                            checked={saleConfig.isActive}
                                            onChange={(e) => setSaleConfig({...saleConfig, isActive: e.target.checked})}
                                            className="fs-5 fw-bold text-success"
                                        />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="small fw-bold">Sale Name</Form.Label>
                                        <Form.Control type="text" placeholder="e.g. Midnight Madness" value={saleConfig.name} onChange={(e) => setSaleConfig({...saleConfig, name: e.target.value})} />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="small fw-bold">End Time</Form.Label>
                                        <Form.Control type="datetime-local" value={saleConfig.endTime} onChange={(e) => setSaleConfig({...saleConfig, endTime: e.target.value})} />
                                    </Form.Group>
                                    <div className="d-grid">
                                        <Button variant={saleConfig.isActive ? "success" : "dark"} size="lg" onClick={handleSaveSale} disabled={loading}>
                                            {loading ? <Spinner size="sm"/> : (saleConfig.isActive ? "Update Live Sale" : "Save Changes")}
                                        </Button>
                                    </div>
                                </Card.Body>
                            </Card>

                            <Card className="border-0 shadow-sm bg-primary text-white">
                                <Card.Body>
                                    <h6 className="fw-bold mb-3"><FaMagic className="me-2"/> Bulk Discount Tool</h6>
                                    <InputGroup className="mb-3">
                                        <Form.Control type="number" value={bulkDiscount} onChange={(e) => setBulkDiscount(e.target.value)} className="border-0" />
                                        <InputGroup.Text className="bg-white border-0 fw-bold">% OFF</InputGroup.Text>
                                        <Button variant="dark" onClick={applyBulkDiscount}>Apply</Button>
                                    </InputGroup>
                                    <small className="opacity-75">Applies to all currently selected products.</small>
                                </Card.Body>
                            </Card>
                        </Col>

                        {/* 2. Product Selector */}
                        <Col lg={8}>
                            <Card className="border-0 shadow-sm h-100">
                                <Card.Header className="bg-white fw-bold py-3 d-flex justify-content-between align-items-center">
                                    <span>Select Products ({Object.keys(selectedProducts).length})</span>
                                    <Button size="sm" variant="light" onClick={fetchData}><FaSync/></Button>
                                </Card.Header>
                                <Card.Body className="p-0">
                                    <div className="table-responsive" style={{ maxHeight: '600px' }}>
                                        <Table hover className="align-middle mb-0">
                                            <thead className="bg-light sticky-top">
                                                <tr>
                                                    <th className="ps-4" style={{width: '50px'}}>#</th>
                                                    <th>Product</th>
                                                    <th>Original Price</th>
                                                    <th>Flash Price</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {products.map(p => {
                                                    const isSelected = !!selectedProducts[p.id];
                                                    return (
                                                        <tr key={p.id} className={isSelected ? "bg-success bg-opacity-10" : ""}>
                                                            <td className="ps-4">
                                                                <Form.Check 
                                                                    checked={isSelected}
                                                                    onChange={() => handleProductSelect(p.id, p.price)}
                                                                />
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <img src={p.image} width="40" className="rounded" alt=""/>
                                                                    <span className="fw-medium">{p.name}</span>
                                                                </div>
                                                            </td>
                                                            <td className="text-muted text-decoration-line-through">₹{p.price}</td>
                                                            <td>
                                                                {isSelected ? (
                                                                    <InputGroup size="sm" style={{width: '120px'}}>
                                                                        <InputGroup.Text className="bg-white border-end-0">₹</InputGroup.Text>
                                                                        <Form.Control 
                                                                            type="number" 
                                                                            value={selectedProducts[p.id]} 
                                                                            onChange={(e) => handlePriceChange(p.id, e.target.value)}
                                                                            className="border-start-0 fw-bold text-success"
                                                                        />
                                                                    </InputGroup>
                                                                ) : (
                                                                    <span className="text-muted small">-</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )
                                                })}
                                            </tbody>
                                        </Table>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
                <AdminFooter />
            </div>
        </div>
    );
};

export default FlashSaleManagement;