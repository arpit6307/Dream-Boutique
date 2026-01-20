import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Form, InputGroup, Badge, Row, Col, Card, Spinner } from 'react-bootstrap';
import { collection, onSnapshot, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';
import ConfirmationModal from '../../components/ConfirmationModal';
import { useToast } from '../../context/ToastContext';
import { FaSearch, FaEdit, FaTrash, FaBars, FaBoxOpen, FaFilter } from 'react-icons/fa';

const AllProducts = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  // Categories for Filter
  const categories = ['All', 'Sarees', 'Suits', 'Lehengas', 'Gowns', 'Kurtis', 'Men'];

  // 1. Fetch Products Real-time
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'products'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort by newest first
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setProducts(list);
      setFilteredProducts(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // 2. Filter Logic
  useEffect(() => {
    let result = products;

    if (categoryFilter !== 'All') {
      result = result.filter(p => p.category === categoryFilter || (categoryFilter === 'Men' && p.gender === 'Men'));
    }

    if (searchTerm) {
      result = result.filter(p => 
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.category?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProducts(result);
  }, [products, searchTerm, categoryFilter]);

  // 3. Toggle Stock Status (Quick Action)
  const toggleStock = async (product) => {
    try {
      const productRef = doc(db, 'products', product.id);
      await updateDoc(productRef, {
        inStock: !product.inStock
      });
      showToast(`Updated stock for ${product.name}`, 'success');
    } catch (error) {
      showToast('Failed to update stock', 'error');
    }
  };

  // 4. Handle Delete
  const handleDeleteClick = (id) => {
    setProductToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteDoc(doc(db, 'products', productToDelete));
      showToast('Product deleted successfully!', 'success');
      setShowDeleteModal(false);
    } catch (error) {
      showToast('Failed to delete product.', 'error');
    }
  };

  // 5. Handle Edit (Redirect to AddProduct page with Data)
  const handleEditClick = (product) => {
    navigate('/admin/add-product', { state: { editProduct: product } });
  };

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      <AdminSidebar open={sidebarOpen} />

      <div 
        className="flex-grow-1 d-flex flex-column transition-all"
        style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s ease', minHeight: '100vh' }}
      >
        <div className="p-4 flex-grow-1">
          
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-4">
             <div className="d-flex align-items-center gap-3">
                <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                  <FaBars />
                </Button>
                <div>
                  <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Inventory</h3>
                  <small className="text-muted">Manage {products.length} products</small>
                </div>
             </div>
             <Button variant="dark" onClick={() => navigate('/admin/add-product')}>+ Add New Product</Button>
          </div>

          {/* Filters */}
          <Card className="border-0 shadow-sm mb-4">
            <Card.Body className="p-3">
              <Row className="g-3">
                <Col md={4}>
                  <InputGroup>
                    <InputGroup.Text className="bg-white border-end-0"><FaSearch className="text-muted"/></InputGroup.Text>
                    <Form.Control 
                      placeholder="Search products..." 
                      className="border-start-0 ps-0 shadow-none"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </InputGroup>
                </Col>
                <Col md={3}>
                   <Form.Select 
                      className="border-secondary custom-select-style"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                   >
                      {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                   </Form.Select>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* Product Table */}
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-0">
               {loading ? (
                  <div className="text-center py-5"><Spinner animation="border" variant="warning"/></div>
               ) : (
                 <div className="table-responsive">
                   <Table hover className="align-middle mb-0">
                     <thead className="bg-light text-muted small text-uppercase">
                       <tr>
                         <th className="ps-4 py-3">Product</th>
                         <th>Details</th>
                         <th>Price</th>
                         <th>Stock</th>
                         <th className="text-end pe-4">Actions</th>
                       </tr>
                     </thead>
                     <tbody>
                       {filteredProducts.map((product) => (
                         <tr key={product.id}>
                           <td className="ps-4">
                             <div className="d-flex align-items-center gap-3">
                               <img 
                                 src={product.image} 
                                 alt={product.name} 
                                 className="rounded border" 
                                 style={{width: '60px', height: '70px', objectFit: 'cover'}} 
                               />
                             </div>
                           </td>
                           <td>
                             <div className="fw-bold text-dark">{product.name}</div>
                             <div className="small text-muted">
                                <Badge bg="light" text="dark" className="border me-1">{product.gender}</Badge>
                                {product.category}
                             </div>
                           </td>
                           <td className="fw-bold">₹{product.price}</td>
                           <td>
                             <Form.Check 
                                type="switch"
                                id={`stock-${product.id}`}
                                checked={product.inStock}
                                onChange={() => toggleStock(product)}
                                label={product.inStock ? <span className="text-success small fw-bold">In Stock</span> : <span className="text-danger small fw-bold">Out of Stock</span>}
                             />
                           </td>
                           <td className="text-end pe-4">
                             <Button variant="light" size="sm" className="me-2 text-primary shadow-sm" onClick={() => handleEditClick(product)}>
                               <FaEdit />
                             </Button>
                             <Button variant="light" size="sm" className="text-danger shadow-sm" onClick={() => handleDeleteClick(product.id)}>
                               <FaTrash />
                             </Button>
                           </td>
                         </tr>
                       ))}
                       {filteredProducts.length === 0 && (
                          <tr><td colSpan="5" className="text-center py-5 text-muted">No products found.</td></tr>
                       )}
                     </tbody>
                   </Table>
                 </div>
               )}
            </Card.Body>
          </Card>
        </div>

        <AdminFooter />
      </div>

      <ConfirmationModal 
        show={showDeleteModal} 
        onHide={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title="Delete Product?"
        message="Are you sure you want to delete this product? It will be removed from the shop."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default AllProducts;