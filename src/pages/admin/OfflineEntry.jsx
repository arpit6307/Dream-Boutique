import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, InputGroup } from 'react-bootstrap';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';
import { FaBars, FaPlus, FaTrash, FaRupeeSign, FaPrint, FaSave, FaUser } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext';

const OfflineEntry = () => {
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);

  // Customer Details
  const [customer, setCustomer] = useState({ name: '', phone: '' });

  // Current Item Input
  const [currentItem, setCurrentItem] = useState({ name: '', price: '', qty: 1 });

  // Bill Items List
  const [billItems, setBillItems] = useState([]);

  // Bill Meta Data
  const billDate = new Date().toLocaleDateString();
  const billTime = new Date().toLocaleTimeString();
  const billNo = `INV-${Math.floor(100000 + Math.random() * 900000)}`; // Random Invoice ID

  // 1. Add Item to List
  const handleAddItem = (e) => {
    e.preventDefault();
    if (!currentItem.name || !currentItem.price) {
        showToast('Please enter item name and price', 'error');
        return;
    }

    const newItem = {
        id: Date.now(),
        name: currentItem.name,
        price: parseFloat(currentItem.price),
        quantity: parseInt(currentItem.qty),
        total: parseFloat(currentItem.price) * parseInt(currentItem.qty)
    };

    setBillItems([...billItems, newItem]);
    setCurrentItem({ name: '', price: '', qty: 1 }); // Reset input
  };

  // 2. Remove Item
  const handleRemoveItem = (id) => {
    setBillItems(billItems.filter(item => item.id !== id));
  };

  // 3. Calculate Grand Total
  const grandTotal = billItems.reduce((sum, item) => sum + item.total, 0);

  // 4. Save Sale Logic
  const handleSaveSale = async () => {
    if (billItems.length === 0) {
        showToast('Bill is empty! Add items first.', 'error');
        return;
    }
    setLoading(true);
    try {
        const orderData = {
            source: 'offline',
            status: 'Delivered',
            items: billItems,
            totalAmount: grandTotal,
            invoiceId: billNo,
            shippingAddress: {
                fullName: customer.name || 'Walk-in Customer',
                phone: customer.phone || 'N/A',
                address: 'Store Counter Sale',
                city: 'Lucknow',
                paymentMethod: 'Cash/UPI'
            },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };
        await addDoc(collection(db, 'orders'), orderData);
        showToast('Sale Recorded Successfully!', 'success');
        setBillItems([]);
        setCustomer({ name: '', phone: '' });
    } catch (error) {
        console.error(error);
        showToast('Failed to record sale.', 'error');
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      
      {/* --- CSS FOR PRINTING --- */}
      <style>
        {`
          /* Default: Hide Invoice on Screen */
          .printable-invoice { display: none; }

          /* Print Mode: Hide UI, Show Invoice */
          @media print {
            body * { visibility: hidden; } /* Hide everything */
            .printable-invoice, .printable-invoice * { visibility: visible; } /* Show only invoice */
            
            .printable-invoice {
              display: block !important;
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              height: 100%;
              background: white;
              padding: 40px;
              z-index: 9999;
            }

            /* Hide Sidebar & Scrollbars */
            .admin-sidebar, .no-print { display: none !important; }
            
            @page { size: auto; margin: 0mm; }
          }
        `}
      </style>

      <AdminSidebar open={sidebarOpen} />

      <div 
        className="flex-grow-1 d-flex flex-column transition-all no-print"
        style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}
      >
        <div className="p-4 flex-grow-1">
          
          <div className="d-flex justify-content-between align-items-center mb-4">
             <div className="d-flex align-items-center gap-3">
                <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                  <FaBars />
                </Button>
                <div>
                  <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>POS System</h3>
                  <small className="text-muted">Generate Invoice & Save Record</small>
                </div>
             </div>
          </div>

          <Row className="g-4">
            {/* Left: Form */}
            <Col lg={7}>
               <Card className="border-0 shadow-sm mb-4">
                  <Card.Header className="bg-white fw-bold py-3">1. Customer Info</Card.Header>
                  <Card.Body>
                      <Row className="g-3">
                          <Col md={6}><Form.Control placeholder="Customer Name" value={customer.name} onChange={(e) => setCustomer({...customer, name: e.target.value})} /></Col>
                          <Col md={6}><Form.Control placeholder="Phone Number" value={customer.phone} onChange={(e) => setCustomer({...customer, phone: e.target.value})} /></Col>
                      </Row>
                  </Card.Body>
               </Card>

               <Card className="border-0 shadow-sm">
                  <Card.Header className="bg-dark text-white fw-bold py-3">2. Add Items</Card.Header>
                  <Card.Body className="p-4">
                      <Form onSubmit={handleAddItem}>
                          <Row className="g-3 align-items-end">
                              <Col md={5}>
                                  <Form.Label className="small fw-bold">Item Name</Form.Label>
                                  <Form.Control type="text" placeholder="e.g. Silk Saree" value={currentItem.name} onChange={(e) => setCurrentItem({...currentItem, name: e.target.value})} />
                              </Col>
                              <Col md={3}>
                                  <Form.Label className="small fw-bold">Price</Form.Label>
                                  <Form.Control type="number" placeholder="0" value={currentItem.price} onChange={(e) => setCurrentItem({...currentItem, price: e.target.value})} />
                              </Col>
                              <Col md={2}>
                                  <Form.Label className="small fw-bold">Qty</Form.Label>
                                  <Form.Control type="number" min="1" value={currentItem.qty} onChange={(e) => setCurrentItem({...currentItem, qty: e.target.value})} />
                              </Col>
                              <Col md={2}>
                                  <Button type="submit" variant="warning" className="w-100 fw-bold"><FaPlus /> Add</Button>
                              </Col>
                          </Row>
                      </Form>
                  </Card.Body>
               </Card>
            </Col>

            {/* Right: Summary */}
            <Col lg={5}>
               <Card className="border-0 shadow h-100">
                  <Card.Body className="d-flex flex-column">
                      <div className="text-center border-bottom pb-3 mb-3">
                          <h5 className="fw-bold">BILL PREVIEW</h5>
                      </div>
                      <div className="flex-grow-1 overflow-auto" style={{maxHeight: '400px'}}>
                          <Table borderless size="sm" className="align-middle">
                              <thead className="text-muted small border-bottom">
                                  <tr><th>Item</th><th className="text-center">Qty</th><th className="text-end">Price</th><th></th></tr>
                              </thead>
                              <tbody>
                                  {billItems.map((item) => (
                                      <tr key={item.id} className="border-bottom border-light">
                                          <td><div className="fw-bold">{item.name}</div></td>
                                          <td className="text-center">x{item.quantity}</td>
                                          <td className="text-end">₹{item.total}</td>
                                          <td className="text-end"><Button variant="link" size="sm" className="text-danger p-0" onClick={() => handleRemoveItem(item.id)}><FaTrash size={12}/></Button></td>
                                      </tr>
                                  ))}
                              </tbody>
                          </Table>
                      </div>
                      <div className="mt-auto bg-light p-3 rounded">
                          <div className="d-flex justify-content-between align-items-center mb-4">
                              <span className="fs-5 fw-bold">Grand Total</span>
                              <span className="fs-3 fw-bold text-success">₹{grandTotal}</span>
                          </div>
                          <div className="d-grid gap-2">
                              <Button variant="dark" size="lg" className="fw-bold shadow" onClick={handleSaveSale} disabled={loading}>
                                  {loading ? 'Saving...' : <><FaSave className="me-2"/> Save Record</>}
                              </Button>
                              <Button variant="outline-secondary" size="sm" onClick={() => window.print()}>
                                  <FaPrint className="me-2"/> Print Official Invoice
                              </Button>
                          </div>
                      </div>
                  </Card.Body>
               </Card>
            </Col>
          </Row>
        </div>
        <AdminFooter />
      </div>

      {/* ==================================================== */}
      {/* HIDDEN PRINTABLE INVOICE TEMPLATE (Only for Print)  */}
      {/* ==================================================== */}
      <div className="printable-invoice">
        {/* Header */}
        <div className="text-center mb-4 pb-3 border-bottom border-2 border-dark">
            <h1 style={{fontFamily: 'Playfair Display', fontWeight: 'bold', fontSize: '2.5rem'}}>Dream Boutique</h1>
            <p className="mb-0 text-muted">Hazratganj, Lucknow, Uttar Pradesh - 226001</p>
            <p className="mb-0 text-muted">Phone: +91 98765 43210 | Email: contact@dreamboutique.com</p>
        </div>

        {/* Invoice Meta */}
        <div className="d-flex justify-content-between mb-4">
            <div>
                <h5 className="fw-bold mb-1">INVOICE TO:</h5>
                <p className="mb-0 text-uppercase fw-bold">{customer.name || 'Walk-in Customer'}</p>
                <p className="mb-0">{customer.phone}</p>
            </div>
            <div className="text-end">
                <h5 className="fw-bold text-dark mb-1">INVOICE #{billNo}</h5>
                <p className="mb-0">Date: {billDate}</p>
                <p className="mb-0">Time: {billTime}</p>
            </div>
        </div>

        {/* Table */}
        <table className="table table-bordered border-dark mb-4">
            <thead className="bg-light text-center">
                <tr>
                    <th style={{width: '10%'}}>SN.</th>
                    <th style={{width: '50%'}} className="text-start">DESCRIPTION</th>
                    <th style={{width: '15%'}}>PRICE</th>
                    <th style={{width: '10%'}}>QTY</th>
                    <th style={{width: '15%'}}>TOTAL</th>
                </tr>
            </thead>
            <tbody>
                {billItems.map((item, index) => (
                    <tr key={index}>
                        <td className="text-center">{index + 1}</td>
                        <td className="fw-bold">{item.name}</td>
                        <td className="text-center">₹{item.price}</td>
                        <td className="text-center">{item.quantity}</td>
                        <td className="text-end fw-bold">₹{item.total}</td>
                    </tr>
                ))}
                {/* Empty rows filler for look */}
                {billItems.length < 5 && [...Array(5 - billItems.length)].map((_, i) => (
                   <tr key={`empty-${i}`} style={{height: '40px'}}><td></td><td></td><td></td><td></td><td></td></tr>
                ))}
            </tbody>
        </table>

        {/* Totals */}
        <div className="row justify-content-end mb-5">
            <div className="col-5">
                <div className="d-flex justify-content-between mb-2">
                    <span>Sub Total:</span>
                    <span className="fw-bold">₹{grandTotal}</span>
                </div>
                <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span>Tax (0%):</span>
                    <span>₹0.00</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                    <span className="fs-4 fw-bold">TOTAL:</span>
                    <span className="fs-3 fw-bold text-dark">₹{grandTotal}</span>
                </div>
            </div>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-5">
            <div className="row">
                <div className="col-6">
                    <p className="small text-muted mb-1">Terms & Conditions:</p>
                    <ul className="small text-muted ps-3">
                        <li>Goods once sold will not be taken back.</li>
                        <li>Dry clean only recommended for Silk items.</li>
                    </ul>
                </div>
                <div className="col-6 text-end d-flex flex-column justify-content-end">
                    <div className="border-bottom border-dark d-inline-block ms-auto" style={{width: '200px'}}></div>
                    <p className="fw-bold mt-2">Authorized Signatory</p>
                </div>
            </div>
            <div className="text-center mt-4 border-top pt-3">
                <p className="fw-bold mb-0">THANK YOU FOR SHOPPING WITH US!</p>
                <small className="text-muted">Visit again: www.dreamboutique.com</small>
            </div>
        </div>
      </div>

    </div>
  );
};

export default OfflineEntry;