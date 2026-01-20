import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Card, Row, Col, Badge } from 'react-bootstrap';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { uploadToCloudinary } from '../../utils/uploadToCloudinary';
import { FaCloudUploadAlt, FaCheckCircle, FaPlus, FaSave, FaBars, FaArrowLeft, FaPalette, FaTimes } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext';
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminFooter from '../../components/admin/AdminFooter';
import { useLocation, useNavigate } from 'react-router-dom';

const AddProduct = () => {
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Hooks for Edit Mode
  const location = useLocation();
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    gender: 'Women',
    category: 'Sarees',
    inStock: true,
    isNew: true,
    stock: '' // ✅ NEW STOCK FIELD
  });
  
  // ✅ NEW COLOR STATE
  const [colors, setColors] = useState([]);
  const [colorInput, setColorInput] = useState('');

  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Edit Specific State
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  // Dynamic Categories Map
  const categoriesMap = {
    Men: ['Kurtas', 'Sherwanis', 'Suits', 'Jackets', 'Accessories'],
    Women: ['Sarees', 'Lehengas', 'Suits', 'Gowns', 'Kurtis', 'Accessories']
  };

  // ✅ EFFECT: Check if we are here to EDIT a product
  useEffect(() => {
    if (location.state && location.state.editProduct) {
      const p = location.state.editProduct;
      setFormData({
        name: p.name,
        description: p.description,
        price: p.price,
        originalPrice: p.originalPrice || '',
        gender: p.gender || 'Women',
        category: p.category || 'Sarees',
        inStock: p.inStock,
        isNew: p.isNew,
        stock: p.stock || '' // Load stock if exists
      });
      setColors(p.colors || []); // Load colors if exists
      setExistingImageUrl(p.image);
      setEditId(p.id);
      setIsEditing(true);
      
      // Clear history state
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      // Auto-update category if gender changes
      if (name === 'gender') {
        return { ...prev, gender: value, category: categoriesMap[value][0] };
      }
      return { ...prev, [name]: type === 'checkbox' ? checked : value };
    });
  };

  // ✅ Handle Adding Color
  const handleAddColor = () => {
    if (colorInput.trim()) {
        setColors([...colors, colorInput.trim()]);
        setColorInput('');
    }
  };

  // ✅ Handle Removing Color
  const handleRemoveColor = (indexToRemove) => {
    setColors(colors.filter((_, index) => index !== indexToRemove));
  };

  const handleImageChange = (e) => {
    if (e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // ✅ Validation for Stock
    if (!formData.stock || Number(formData.stock) < 0) {
        showToast("Please enter valid stock quantity!", "error");
        setLoading(false);
        return;
    }

    try {
      let imageUrl = existingImageUrl;

      // 1. Image Upload Logic
      if (image) {
        imageUrl = await uploadToCloudinary(image);
      } else if (!isEditing) {
        showToast('Please select an image!', 'error');
        setLoading(false);
        return;
      }

      // 2. Prepare Data
      const productData = {
        ...formData,
        price: Number(formData.price),
        originalPrice: formData.originalPrice ? Number(formData.originalPrice) : null,
        stock: Number(formData.stock), // ✅ Save Stock
        colors: colors,                // ✅ Save Colors Array
        image: imageUrl,
        updatedAt: serverTimestamp()
      };

      // 3. Update or Create
      if (isEditing) {
        await updateDoc(doc(db, 'products', editId), productData);
        showToast('Product updated successfully!', 'success');
        navigate('/admin/products'); 
      } else {
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
        showToast('Product added successfully!', 'success');
        
        // Reset Form
        setFormData({ name: '', description: '', price: '', originalPrice: '', gender: 'Women', category: 'Sarees', inStock: true, isNew: true, stock: '' });
        setColors([]);
        setImage(null);
      }

    } catch (error) {
      console.error(error);
      showToast('Operation failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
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
          <div className="d-flex justify-content-between align-items-center mb-5">
              <div className="d-flex align-items-center gap-3">
                 <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}>
                   <FaBars />
                 </Button>
                 <div>
                   <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>
                     {isEditing ? 'Edit Product' : 'Add New Product'}
                   </h3>
                   <small className="text-muted">
                     {isEditing ? `Editing ID: ${editId.slice(0,6)}` : 'Create a new listing for your store'}
                   </small>
                 </div>
              </div>
              {isEditing && (
                <Button variant="outline-dark" onClick={() => navigate('/admin/products')}>
                  <FaArrowLeft className="me-2"/> Back to Inventory
                </Button>
              )}
          </div>

          {/* Form */}
          <Form onSubmit={handleSubmit}>
            <Row className="g-4">
              
              {/* Left Column: Product Details */}
              <Col lg={8}>
                <Card className="border-0 shadow-sm h-100">
                  <Card.Body className="p-4">
                    <h5 className="fw-bold mb-4 text-uppercase text-muted small">Basic Information</h5>
                    <Row className="g-3">
                      <Col md={12}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Product Name</Form.Label>
                            <Form.Control type="text" name="name" value={formData.name} onChange={handleChange} required className="py-2 bg-light border-0" placeholder="e.g. Royal Banarasi Saree" />
                          </Form.Group>
                       </Col>
                       <Col md={12}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Description</Form.Label>
                            <Form.Control as="textarea" rows={4} name="description" value={formData.description} onChange={handleChange} required className="py-2 bg-light border-0" placeholder="Describe the fabric, design, etc." />
                          </Form.Group>
                       </Col>
                       <Col md={6}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Gender</Form.Label>
                            <Form.Select name="gender" value={formData.gender} onChange={handleChange} className="py-2 bg-light border-0 custom-select-style">
                              <option value="Women">Women</option>
                              <option value="Men">Men</option>
                            </Form.Select>
                          </Form.Group>
                       </Col>
                       <Col md={6}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Category</Form.Label>
                            <Form.Select name="category" value={formData.category} onChange={handleChange} className="py-2 bg-light border-0 custom-select-style">
                              {categoriesMap[formData.gender].map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </Form.Select>
                          </Form.Group>
                       </Col>
                       <Col md={6}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Price (₹)</Form.Label>
                            <Form.Control type="number" name="price" value={formData.price} onChange={handleChange} required className="py-2 bg-light border-0" />
                          </Form.Group>
                       </Col>
                       <Col md={6}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Original Price (Optional)</Form.Label>
                            <Form.Control type="number" name="originalPrice" value={formData.originalPrice} onChange={handleChange} className="py-2 bg-light border-0" />
                          </Form.Group>
                       </Col>
                       
                       {/* ✅ STOCK INPUT */}
                       <Col md={6}>
                          <Form.Group>
                            <Form.Label className="fw-bold small">Stock Quantity</Form.Label>
                            <Form.Control type="number" name="stock" value={formData.stock} onChange={handleChange} required placeholder="e.g. 50" className="py-2 bg-light border-0"/>
                          </Form.Group>
                       </Col>

                       {/* ✅ COLOR PICKER */}
                       <Col md={12}>
                          <Form.Label className="fw-bold small">Available Colors</Form.Label>
                          <div className="d-flex gap-2 mb-2">
                              <Form.Control 
                                  type="text" 
                                  placeholder="Type color (e.g. Red, Navy Blue)" 
                                  value={colorInput} 
                                  onChange={(e) => setColorInput(e.target.value)}
                                  className="py-2 bg-light border-0"
                              />
                              <Button variant="dark" onClick={handleAddColor}><FaPlus/></Button>
                          </div>
                          <div className="d-flex flex-wrap gap-2">
                              {colors.map((color, index) => (
                                  <Badge key={index} bg="secondary" className="px-3 py-2 d-flex align-items-center gap-2" style={{fontSize: '0.9rem'}}>
                                      <FaPalette /> {color}
                                      <FaTimes className="cursor-pointer text-white" onClick={() => handleRemoveColor(index)}/>
                                  </Badge>
                              ))}
                          </div>
                       </Col>

                    </Row>
                  </Card.Body>
                </Card>
              </Col>

              {/* Right Column: Media & Actions */}
              <Col lg={4}>
                {/* Image Upload Card */}
                <Card className="border-0 shadow-sm mb-4">
                  <Card.Body className="p-4">
                    <h5 className="fw-bold mb-4 text-uppercase text-muted small">Product Image</h5>
                    <Form.Group className="text-center p-4 border border-dashed rounded bg-light hover-scale position-relative">
                      <Form.Label htmlFor="file-upload" className="cursor-pointer w-100 mb-0">
                        {image ? (
                           <div className="text-success fw-bold animate__animated animate__fadeIn">
                             <FaCheckCircle className="mb-2 fs-3"/><br/>
                             Selected: {image.name}
                           </div>
                        ) : existingImageUrl && !image ? (
                           <div className="animate__animated animate__fadeIn">
                             <img src={existingImageUrl} alt="Preview" className="img-fluid rounded mb-2 shadow-sm" style={{maxHeight:'150px'}}/>
                             <div className="text-muted small">Click to Change Image</div>
                           </div>
                        ) : (
                           <div className="text-muted">
                             <FaCloudUploadAlt className="mb-2 fs-1 text-primary"/><br/>
                             <span className="fw-bold">Click to Upload</span>
                           </div>
                        )}
                      </Form.Label>
                      <Form.Control id="file-upload" type="file" accept="image/*" onChange={handleImageChange} className="d-none" />
                    </Form.Group>
                  </Card.Body>
                </Card>

                {/* Status Card */}
                <Card className="border-0 shadow-sm mb-4">
                  <Card.Body className="p-4">
                    <h5 className="fw-bold mb-4 text-uppercase text-muted small">Availability</h5>
                    <Form.Check 
                       type="switch"
                       id="stock-switch"
                       label="In Stock"
                       name="inStock"
                       checked={formData.inStock}
                       onChange={handleChange}
                       className="mb-3 fw-bold custom-switch"
                    />
                    <Form.Check 
                       type="switch"
                       id="new-switch"
                       label="Mark as New Arrival"
                       name="isNew"
                       checked={formData.isNew}
                       onChange={handleChange}
                       className="fw-bold custom-switch"
                    />
                  </Card.Body>
                </Card>

                {/* Submit Action */}
                <div className="d-grid gap-2">
                  <Button type="submit" variant="dark" size="lg" className="fw-bold shadow text-uppercase" disabled={loading}>
                    {loading ? 'Processing...' : (isEditing ? <><FaSave className="me-2"/> Update Product</> : <><FaPlus className="me-2"/> Add Product</>)}
                  </Button>
                </div>
              </Col>
            </Row>
          </Form>

        </div>
        
        {/* Admin Footer */}
        <AdminFooter />
      </div>
    </div>
  );
};

export default AddProduct;