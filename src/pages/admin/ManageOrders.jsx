import React, { useState, useEffect } from 'react';
import { Container, Table, Badge, Button, Form, InputGroup, Card, Modal, Row, Col, Spinner } from 'react-bootstrap';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { FaSearch, FaEye, FaBars, FaTruck, FaPrint, FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext';

const ManageOrders = () => {
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showShipModal, setShowShipModal] = useState(false);
  const [shipOrderId, setShipOrderId] = useState(null);
  const [trackingData, setTrackingData] = useState({ courier: 'BlueDart', trackingId: '' });

  // 1. Fetch Orders
  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(ordersData);
      setFilteredOrders(ordersData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Search & Filter
  useEffect(() => {
    let result = orders;
    if (statusFilter !== 'All') result = result.filter(o => o.status === statusFilter);
    if (searchTerm) {
      result = result.filter(o => 
        o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (o.shippingDetails?.fullName || o.shippingAddress?.fullName || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredOrders(result);
  }, [orders, statusFilter, searchTerm]);

  // 3. Status Change
  const handleStatusChange = async (orderId, newStatus) => {
    const currentOrder = orders.find(o => o.id === orderId);
    if (currentOrder.status === 'Delivered' || currentOrder.status === 'Cancelled') {
        showToast("Cannot change status of a completed order!", "error");
        return;
    }
    if (newStatus === 'Shipped') {
        setShipOrderId(orderId);
        setTrackingData({ courier: 'BlueDart', trackingId: '' }); 
        setShowShipModal(true);
        return; 
    }
    updateOrderStatus(orderId, newStatus);
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: serverTimestamp() });
      showToast(`Order updated to ${status}`, 'success');
    } catch (error) {
      showToast('Update failed', 'error');
    }
  };

  // 4. Confirm Shipment
  const handleConfirmShipment = async () => {
    if (!trackingData.trackingId) { showToast("Enter Tracking ID", "error"); return; }
    try {
        await updateDoc(doc(db, 'orders', shipOrderId), {
            status: 'Shipped',
            courier: trackingData.courier,
            trackingId: trackingData.trackingId,
            updatedAt: serverTimestamp()
        });
        showToast("Order Shipped!", "success");
        setShowShipModal(false);
    } catch (e) { showToast("Error shipping", "error"); }
  };

  // Helper for Address (✅ FIXED: Checks both keys)
  const getAddress = (order) => order.shippingDetails || order.shippingAddress || {};

  const openOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Pending': return 'warning';
      case 'Processing': return 'info';
      case 'Shipped': return 'primary';
      case 'Delivered': return 'success';
      case 'Cancelled': return 'danger';
      default: return 'secondary';
    }
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      
      <AdminSidebar open={sidebarOpen} />

      <div className="flex-grow-1 p-4 transition-all" style={{ marginLeft: sidebarOpen ? '280px' : '0px' }}>
        <div className="d-flex justify-content-between mb-4">
           <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}><FaBars /></Button>
           <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Order Management</h3>
        </div>

        {/* Filters */}
        <Row className="g-3 mb-4">
           {['All', 'Pending', 'Shipped', 'Delivered', 'Cancelled'].map((status) => (
             <Col key={status}>
                <Card className={`border-0 shadow-sm cursor-pointer ${statusFilter === status ? 'bg-dark text-white' : 'bg-white'}`} onClick={() => setStatusFilter(status)}>
                  <Card.Body className="p-2 text-center">
                    <small className="fw-bold text-uppercase">{status}</small>
                    <div className="fs-5 fw-bold">{status === 'All' ? orders.length : orders.filter(o => o.status === status).length}</div>
                  </Card.Body>
                </Card>
             </Col>
           ))}
        </Row>

        {/* Search */}
        <InputGroup className="mb-4 shadow-sm">
            <InputGroup.Text className="bg-white border-0"><FaSearch/></InputGroup.Text>
            <Form.Control placeholder="Search Order ID or Name..." className="border-0" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </InputGroup>

        {/* Table */}
        <Card className="border-0 shadow-sm">
          <Card.Body className="p-0 table-responsive">
             <Table hover className="align-middle mb-0">
               <thead className="bg-light text-muted small text-uppercase">
                 <tr>
                   <th className="ps-4">ID</th>
                   <th>Customer</th>
                   <th>Total</th>
                   <th>Status</th>
                   <th>Tracking</th>
                   <th>Action</th>
                   <th className="text-end pe-4">View</th>
                 </tr>
               </thead>
               <tbody>
                 {filteredOrders.map((order) => {
                   const addr = getAddress(order);
                   return (
                     <tr key={order.id}>
                       <td className="ps-4 fw-bold">#{order.id.slice(0, 6).toUpperCase()}</td>
                       <td>
                         <div className="fw-bold">{addr.fullName || 'Guest'}</div>
                         <small className="text-muted">{order.userEmail}</small>
                       </td>
                       <td className="fw-bold">₹{order.totalAmount}</td>
                       <td>
                         <Form.Select size="sm" className="border-0 bg-light fw-bold" style={{width: '130px'}}
                            value={order.status} onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            disabled={order.status === 'Delivered' || order.status === 'Cancelled'}
                         >
                           <option value="Pending">Pending</option>
                           <option value="Processing">Processing</option>
                           <option value="Shipped">Shipped</option>
                           <option value="Delivered">Delivered</option>
                           <option value="Cancelled">Cancelled</option>
                         </Form.Select>
                       </td>
                       <td>{order.trackingId ? <small>{order.courier}<br/>{order.trackingId}</small> : '-'}</td>
                       <td><Badge bg={getStatusBadge(order.status)}>{order.status}</Badge></td>
                       <td className="text-end pe-4">
                         <Button variant="light" size="sm" onClick={() => openOrderDetails(order)}><FaEye /></Button>
                       </td>
                     </tr>
                   );
                 })}
               </tbody>
             </Table>
          </Card.Body>
        </Card>
      </div>

      {/* ✅ SHIP MODAL */}
      <Modal show={showShipModal} onHide={() => setShowShipModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Ship Order</Modal.Title></Modal.Header>
        <Modal.Body>
           <Form.Select className="mb-3" value={trackingData.courier} onChange={(e) => setTrackingData({...trackingData, courier: e.target.value})}>
              <option value="BlueDart">BlueDart</option>
              <option value="Ekart">Ekart</option>
              <option value="Delhivery">Delhivery</option>
           </Form.Select>
           <Form.Control placeholder="Tracking ID" value={trackingData.trackingId} onChange={(e) => setTrackingData({...trackingData, trackingId: e.target.value})} />
        </Modal.Body>
        <Modal.Footer>
           <Button variant="dark" onClick={handleConfirmShipment}>Confirm Shipment</Button>
        </Modal.Footer>
      </Modal>

      {/* ✅ DETAILS MODAL (Admin View) */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
        {selectedOrder && (
          <>
            <Modal.Header closeButton><Modal.Title>Order Details</Modal.Title></Modal.Header>
            <Modal.Body>
               {/* Use helper to get address safely */}
               {(() => {
                  const addr = getAddress(selectedOrder);
                  return (
                    <Row className="g-3">
                       <Col md={6}>
                          <div className="p-3 border rounded">
                             <h6 className="fw-bold mb-2">Shipping To</h6>
                             <p className="mb-1">{addr.fullName}</p>
                             <p className="mb-1 text-muted small">{addr.address}, {addr.city}, {addr.state} - {addr.pincode}</p>
                             <p className="mb-0 small"><FaPhone className="me-1"/> {addr.phone}</p>
                          </div>
                       </Col>
                       <Col md={6}>
                          <div className="p-3 border rounded">
                             <h6 className="fw-bold mb-2">Payment</h6>
                             <p className="mb-1 text-success fw-bold">₹{selectedOrder.totalAmount}</p>
                             <p className="mb-0 small text-muted">{selectedOrder.paymentMethod || 'COD'}</p>
                          </div>
                       </Col>
                    </Row>
                  );
               })()}
               
               <h6 className="fw-bold mt-4 mb-2">Items</h6>
               <Table size="sm">
                  <tbody>
                     {selectedOrder.items?.map((item, idx) => (
                        <tr key={idx}>
                           <td><img src={item.image} style={{width:'40px'}} alt=""/></td>
                           <td>{item.name} <br/><small className="text-muted">{item.selectedSize} | {item.selectedColor}</small></td>
                           <td>x{item.quantity}</td>
                           <td className="text-end">₹{item.price * item.quantity}</td>
                        </tr>
                     ))}
                  </tbody>
               </Table>
            </Modal.Body>
            <Modal.Footer>
               <Button variant="dark" onClick={handlePrint}><FaPrint className="me-2"/> Print Invoice</Button>
            </Modal.Footer>
          </>
        )}
      </Modal>

      {/* ==============================================================
          ✅ HIDDEN PROFESSIONAL INVOICE (Only Visible on Print)
         ============================================================== */}
      {selectedOrder && (
        <div id="printable-invoice" className="d-none">
           {(() => {
              const addr = getAddress(selectedOrder);
              return (
                <div className="p-4 border border-dark">
                   {/* Invoice Header */}
                   <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                      <div>
                         <h1 className="fw-bold display-6" style={{fontFamily: 'Playfair Display'}}>DreamBoutique</h1>
                         <p className="small text-muted mb-0">Premium Ethnic Wear</p>
                      </div>
                      <div className="text-end">
                         <h4 className="fw-bold text-uppercase">Invoice</h4>
                         <p className="mb-0"><strong>Order #:</strong> {selectedOrder.id.slice(0,8).toUpperCase()}</p>
                         <p className="mb-0"><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
                      </div>
                   </div>

                   {/* Bill To / Ship To */}
                   <Row className="mb-4">
                      <Col xs={6}>
                         <h6 className="fw-bold text-uppercase small text-muted">Billed To:</h6>
                         <h5 className="fw-bold">{addr.fullName}</h5>
                         <p className="mb-0">{addr.address}</p>
                         <p className="mb-0">{addr.city}, {addr.state} - {addr.pincode}</p>
                         <p className="mb-0">Phone: {addr.phone}</p>
                         <p className="mb-0">Email: {selectedOrder.userEmail}</p>
                      </Col>
                      <Col xs={6} className="text-end">
                         <h6 className="fw-bold text-uppercase small text-muted">Payment Method:</h6>
                         <p className="fw-bold">{selectedOrder.paymentMethod || 'Cash on Delivery'}</p>
                         <h6 className="fw-bold text-uppercase small text-muted mt-3">Status:</h6>
                         <p className="badge bg-dark text-white fs-6">{selectedOrder.status}</p>
                      </Col>
                   </Row>

                   {/* Items Table */}
                   <Table bordered className="mb-4">
                      <thead className="bg-light">
                         <tr>
                            <th>#</th>
                            <th>Item Description</th>
                            <th className="text-center">Size</th>
                            <th className="text-center">Qty</th>
                            <th className="text-end">Price</th>
                            <th className="text-end">Total</th>
                         </tr>
                      </thead>
                      <tbody>
                         {selectedOrder.items?.map((item, index) => (
                            <tr key={index}>
                               <td>{index + 1}</td>
                               <td>
                                  <strong>{item.name}</strong><br/>
                                  <small className="text-muted">Color: {item.selectedColor || 'N/A'}</small>
                               </td>
                               <td className="text-center">{item.selectedSize}</td>
                               <td className="text-center">{item.quantity}</td>
                               <td className="text-end">₹{item.price}</td>
                               <td className="text-end">₹{item.price * item.quantity}</td>
                            </tr>
                         ))}
                      </tbody>
                   </Table>

                   {/* Total Calculation */}
                   <Row>
                      <Col xs={6}>
                         <p className="small text-muted">Thank you for shopping with DreamBoutique.<br/>For support, contact: support@dreamboutique.com</p>
                      </Col>
                      <Col xs={6}>
                         <Table size="sm" className="text-end">
                            <tbody>
                               <tr>
                                  <td><strong>Subtotal:</strong></td>
                                  <td>₹{selectedOrder.totalAmount}</td>
                               </tr>
                               <tr>
                                  <td><strong>Shipping:</strong></td>
                                  <td>₹0.00 (Free)</td>
                               </tr>
                               <tr className="border-top border-dark">
                                  <td className="fs-5"><strong>Grand Total:</strong></td>
                                  <td className="fs-5 fw-bold">₹{selectedOrder.totalAmount}</td>
                               </tr>
                            </tbody>
                         </Table>
                      </Col>
                   </Row>

                   {/* Footer */}
                   <div className="text-center mt-5 pt-3 border-top small text-muted">
                      <p>This is a computer-generated invoice.</p>
                   </div>
                </div>
              );
           })()}
        </div>
      )}

    </div>
  );
};

export default ManageOrders;