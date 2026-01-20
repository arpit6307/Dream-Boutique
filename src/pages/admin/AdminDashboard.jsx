import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Badge, Spinner, Modal, Form, Tabs, Tab, InputGroup } from 'react-bootstrap';
import { 
    FaBars, FaChartLine, FaBoxOpen, FaClipboardList, FaShoppingCart, FaRupeeSign, FaArrowUp, FaCog, 
    FaBullhorn, FaTruck, FaCalendarAlt, FaLink, FaHeading, FaClock, FaAlignLeft, FaPlus, FaTrash 
} from 'react-icons/fa'; 
import { collection, onSnapshot, query, orderBy, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useToast } from '../../context/ToastContext';

// Components
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';

const AdminDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const [showSettings, setShowSettings] = useState(false);

  // ✅ 1. SHIPPING STATE
  const [shippingConfig, setShippingConfig] = useState({ 
      freeShippingThreshold: 1999, 
      shippingCost: 99 
  });

  // ✅ 2. SALE STATE (Lucknowi Style Structure)
  const [saleConfig, setSaleConfig] = useState({
    isActive: true,
    saleName: 'Mega Festive Sale', // Title
    startDate: '',
    endDate: '',
    discountTiers: [{ minSpend: 2000, discountPercent: 10 }] // Dynamic Tiers
  });

  const [stats, setStats] = useState({ revenue: 0, ordersCount: 0, productsCount: 0, lowStockCount: 0 });
  const [recentOrders, setRecentOrders] = useState([]);

  // ✅ EFFECT: Fetch Data
  useEffect(() => {
    setLoading(true);

    const fetchData = async () => {
        try {
            // A. Fetch Shipping Settings
            const shipRef = doc(db, 'settings', 'shipping');
            const shipSnap = await getDoc(shipRef);
            if (shipSnap.exists()) setShippingConfig(shipSnap.data());

            // B. Fetch Sale Settings
            const saleRef = doc(db, 'sales', 'currentSale');
            const saleSnap = await getDoc(saleRef);
            if (saleSnap.exists()) setSaleConfig(saleSnap.data());

        } catch (error) {
            console.error("Error fetching settings:", error);
        }
    };
    fetchData();

    // Listen to PRODUCTS
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const allProducts = snapshot.docs.map(doc => doc.data());
      setStats(prev => ({ ...prev, productsCount: snapshot.size, lowStockCount: allProducts.filter(p => !p.inStock).length }));
    });

    // Listen to ORDERS
    const unsubOrders = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), (snapshot) => {
      let totalRevenue = 0;
      const ordersList = [];
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        totalRevenue += Number(data.totalAmount || data.amount || 0); // Handle different field names
        ordersList.push({ id: doc.id, ...data });
      });
      setStats(prev => ({ ...prev, revenue: totalRevenue, ordersCount: snapshot.size }));
      setRecentOrders(ordersList.slice(0, 5)); 
      setLoading(false);
    });

    return () => { unsubProducts(); unsubOrders(); };
  }, []);

  // --- Handlers for Sale Config ---
  const handleSaleChange = (e) => {
      const { name, value, type, checked } = e.target;
      setSaleConfig(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleTierChange = (index, field, value) => {
      const newTiers = [...saleConfig.discountTiers];
      newTiers[index][field] = Number(value);
      setSaleConfig(prev => ({ ...prev, discountTiers: newTiers }));
  };

  const addTier = () => {
      setSaleConfig(prev => ({ ...prev, discountTiers: [...prev.discountTiers, { minSpend: 0, discountPercent: 0 }] }));
  };
  
  const removeTier = (index) => {
      const newTiers = saleConfig.discountTiers.filter((_, i) => i !== index);
      setSaleConfig(prev => ({ ...prev, discountTiers: newTiers }));
  };

  // ✅ SAVE FUNCTION
  const handleSaveSettings = async () => {
      try {
          // Save Shipping
          await setDoc(doc(db, 'settings', 'shipping'), shippingConfig);
          
          // Save Sale (Lucknowi Format)
          await setDoc(doc(db, 'sales', 'currentSale'), saleConfig);

          showToast('Store configuration updated successfully!', 'success');
          setShowSettings(false);
      } catch (error) {
          console.error(error);
          showToast('Failed to save settings.', 'error');
      }
  };

  const StatCard = ({ title, value, icon, color }) => (
    <Card className="border-0 shadow-sm h-100 overflow-hidden position-relative hover-scale">
      <div className={`position-absolute top-0 end-0 p-3 opacity-25 text-${color}`} style={{fontSize: '4rem', transform: 'rotate(15deg)'}}>{icon}</div>
      <Card.Body className="p-4">
        <h2 className="fw-bold mb-1 display-6">{value}</h2>
        <p className="text-muted text-uppercase fw-bold small mb-2">{title}</p>
      </Card.Body>
    </Card>
  );

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      
      {/* Sidebar with Slide Logic */}
      <AdminSidebar open={sidebarOpen} />
      
      {/* Main Content Area - Adjusts Margin based on Sidebar */}
      <div className="flex-grow-1 d-flex flex-column" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)', minHeight: '100vh', width: '100%' }}>
        
        <div className="p-4 flex-grow-1">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-5">
               <div className="d-flex align-items-center gap-3">
                   <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                       <FaBars />
                   </Button>
                   <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Dashboard</h3>
               </div>
               <Button variant="dark" onClick={() => setShowSettings(true)} className="d-flex align-items-center gap-2 shadow-sm rounded-pill px-4">
                   <FaCog /> Store Settings
               </Button>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="dark" />
                    <p className="mt-2 text-muted">Loading Dashboard...</p>
                </div>
            ) : (
              <>
                {/* Stats Grid */}
                <Row className="g-4 mb-5">
                  <Col lg={3} md={6}><StatCard title="Total Revenue" value={`₹${stats.revenue.toLocaleString()}`} icon={<FaRupeeSign />} color="success" /></Col>
                  <Col lg={3} md={6}><StatCard title="Total Orders" value={stats.ordersCount} icon={<FaClipboardList />} color="primary" /></Col>
                  <Col lg={3} md={6}><StatCard title="Total Products" value={stats.productsCount} icon={<FaBoxOpen />} color="warning" /></Col>
                  <Col lg={3} md={6}><StatCard title="Stock Alerts" value={stats.lowStockCount} icon={<FaShoppingCart />} color="danger" /></Col>
                </Row>

                {/* Recent Orders Table */}
                <Card className="border-0 shadow-sm">
                   <Card.Header className="bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
                       <h5 className="mb-0 fw-bold">Recent Orders</h5>
                       <Button variant="link" className="text-dark p-0 fw-bold text-decoration-none small" href="/admin/orders">View All</Button>
                   </Card.Header>
                   <Table responsive hover className="align-middle mb-0">
                       <thead className="bg-light text-secondary text-uppercase small">
                           <tr>
                               <th className="ps-4">Order ID</th>
                               <th>Amount</th>
                               <th>Status</th>
                               <th>Date</th>
                           </tr>
                       </thead>
                       <tbody>
                           {recentOrders.length > 0 ? recentOrders.map(o => (
                               <tr key={o.id}>
                                   <td className="ps-4 fw-bold">#{o.id.slice(0,6).toUpperCase()}</td>
                                   <td>₹{o.totalAmount || o.amount}</td>
                                   <td>
                                       <Badge bg={
                                           o.status === 'Delivered' ? 'success' : 
                                           o.status === 'Cancelled' ? 'danger' : 
                                           o.status === 'Shipped' ? 'info' : 'warning'
                                       } className="px-3 py-2 rounded-pill fw-normal">
                                           {o.status || 'Pending'}
                                       </Badge>
                                   </td>
                                   <td className="text-muted small">
                                       {o.createdAt?.toDate ? new Date(o.createdAt.toDate()).toLocaleDateString() : 'N/A'}
                                   </td>
                               </tr>
                           )) : (
                               <tr>
                                   <td colSpan="4" className="text-center py-4 text-muted">No orders found.</td>
                               </tr>
                           )}
                       </tbody>
                   </Table>
                </Card>
              </>
            )}
        </div>
        
        <AdminFooter />

        {/* ✅ STORE CONFIGURATION MODAL */}
        <Modal show={showSettings} onHide={() => setShowSettings(false)} size="lg" centered contentClassName="border-0 shadow-lg">
            <Modal.Header closeButton className="border-bottom">
                <Modal.Title className="fw-bold d-flex align-items-center gap-2" style={{fontFamily: 'Playfair Display'}}>
                    <FaCog /> Store Configuration
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="p-4 bg-light">
                <Tabs defaultActiveKey="sale" className="mb-4 custom-tabs nav-justified bg-white rounded shadow-sm p-1" fill variant="pills">
                    
                    {/* Tab 1: Sale & Banner */}
                    <Tab eventKey="sale" title={<span className="d-flex align-items-center justify-content-center gap-2 fw-bold"><FaBullhorn/> Sale & Banner</span>}>
                        <div className="p-2 pt-4">
                            <Card className="border-0 shadow-sm mb-4">
                                <Card.Body className="d-flex align-items-center justify-content-between">
                                    <div>
                                        <h6 className="fw-bold mb-1">Enable Sale Mode</h6>
                                        <small className="text-muted">Shows banner on home page</small>
                                    </div>
                                    <Form.Check 
                                        type="switch" 
                                        name="isActive"
                                        checked={saleConfig.isActive} 
                                        onChange={handleSaleChange}
                                        className="fs-4"
                                    />
                                </Card.Body>
                            </Card>

                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Label className="small fw-bold text-muted">Sale Name (Banner Title)</Form.Label>
                                    <Form.Control type="text" name="saleName" value={saleConfig.saleName} onChange={handleSaleChange} className="border-0 shadow-sm" placeholder="e.g. Diwali Dhamaka" />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Start Date</Form.Label>
                                    <Form.Control type="date" name="startDate" value={saleConfig.startDate} onChange={handleSaleChange} className="border-0 shadow-sm"/>
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">End Date</Form.Label>
                                    <Form.Control type="date" name="endDate" value={saleConfig.endDate} onChange={handleSaleChange} className="border-0 shadow-sm"/>
                                </Col>
                            </Row>

                            <div className="mt-4">
                                <h6 className="fw-bold small text-muted mb-3 d-flex align-items-center"><FaLink className="me-2"/> DISCOUNT RULES</h6>
                                {saleConfig.discountTiers.map((tier, idx) => (
                                    <div key={idx} className="d-flex gap-2 mb-2 align-items-center">
                                        <InputGroup className="shadow-sm">
                                            <InputGroup.Text className="bg-white border-0">Min ₹</InputGroup.Text>
                                            <Form.Control type="number" className="border-0" value={tier.minSpend} onChange={(e) => handleTierChange(idx, 'minSpend', e.target.value)} />
                                        </InputGroup>
                                        <InputGroup className="shadow-sm">
                                            <InputGroup.Text className="bg-white border-0">% OFF</InputGroup.Text>
                                            <Form.Control type="number" className="border-0" value={tier.discountPercent} onChange={(e) => handleTierChange(idx, 'discountPercent', e.target.value)} />
                                        </InputGroup>
                                        <Button variant="outline-danger" className="border-0 shadow-sm" onClick={() => removeTier(idx)}><FaTrash/></Button>
                                    </div>
                                ))}
                                <Button size="sm" variant="outline-dark" className="mt-2 w-100 border-dashed" onClick={addTier}>
                                    <FaPlus className="me-1"/> Add Another Tier
                                </Button>
                            </div>
                        </div>
                    </Tab>

                    {/* Tab 2: Shipping */}
                    <Tab eventKey="shipping" title={<span className="d-flex align-items-center justify-content-center gap-2 fw-bold"><FaTruck/> Shipping Rules</span>}>
                        <div className="p-3 pt-4">
                            <Form.Group className="mb-4">
                                <Form.Label className="small fw-bold text-muted">Free Shipping Threshold (₹)</Form.Label>
                                <InputGroup className="shadow-sm">
                                    <InputGroup.Text className="bg-white border-0"><FaRupeeSign/></InputGroup.Text>
                                    <Form.Control type="number" className="border-0" value={shippingConfig.freeShippingThreshold} onChange={(e) => setShippingConfig({...shippingConfig, freeShippingThreshold: e.target.value})} />
                                </InputGroup>
                                <Form.Text className="text-muted">Orders above this amount get free shipping.</Form.Text>
                            </Form.Group>

                            <Form.Group>
                                <Form.Label className="small fw-bold text-muted">Standard Shipping Cost (₹)</Form.Label>
                                <InputGroup className="shadow-sm">
                                    <InputGroup.Text className="bg-white border-0"><FaRupeeSign/></InputGroup.Text>
                                    <Form.Control type="number" className="border-0" value={shippingConfig.shippingCost} onChange={(e) => setShippingConfig({...shippingConfig, shippingCost: e.target.value})} />
                                </InputGroup>
                            </Form.Group>
                        </div>
                    </Tab>
                </Tabs>
            </Modal.Body>
            <Modal.Footer className="border-top-0 bg-light">
                <Button variant="link" className="text-muted text-decoration-none" onClick={() => setShowSettings(false)}>Cancel</Button>
                <Button variant="dark" className="px-4 rounded-pill shadow-sm" onClick={handleSaveSettings}>Save Configuration</Button>
            </Modal.Footer>
        </Modal>

      </div>
    </div>
  );
};

export default AdminDashboard;