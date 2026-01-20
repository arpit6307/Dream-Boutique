import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Button, Form, Spinner, Badge, Alert } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { db } from '../firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { updateProfile, updatePassword } from 'firebase/auth'; // ✅ Auth Updates
import { uploadToCloudinary } from '../utils/uploadToCloudinary'; // ✅ Image Upload
import { FaUser, FaMapMarkerAlt, FaBoxOpen, FaSignOutAlt, FaSave, FaEdit, FaCamera, FaHeart, FaLock, FaCheckCircle, FaWallet } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

const Profile = () => {
  const { currentUser, logout } = useAuth();
  const { wishlist = [] } = useWishlist() || {};
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null); // Reference for hidden file input

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false); // Image upload loading
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // User Data State
  const [userData, setUserData] = useState({
    displayName: '',
    phone: '',
    address: '',
    city: '',
    zip: '',
    photoURL: '' // ✅ Store Photo URL
  });

  // Password State
  const [passwords, setPasswords] = useState({ newPass: '', confirmPass: '' });

  // 1. Fetch User Data
  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            setUserData(prev => ({ ...prev, ...docSnap.data() }));
          } else {
            setUserData(prev => ({ 
                ...prev, 
                displayName: currentUser.displayName || '',
                photoURL: currentUser.photoURL || '' 
            }));
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchUserData();
  }, [currentUser]);

  // 2. Handle Image Upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPhotoLoading(true);
    try {
        // Upload to Cloudinary
        const uploadedUrl = await uploadToCloudinary(file);
        
        if (uploadedUrl) {
            // 1. Update Firebase Auth Profile (Immediate Navbar Sync)
            await updateProfile(currentUser, { photoURL: uploadedUrl });
            
            // 2. Update Firestore Database
            const userRef = doc(db, 'users', currentUser.uid);
            await setDoc(userRef, { photoURL: uploadedUrl }, { merge: true });

            // 3. Update Local State
            setUserData(prev => ({ ...prev, photoURL: uploadedUrl }));
            
            showToast('Profile Picture Updated!', 'success');
        }
    } catch (error) {
        console.error(error);
        showToast('Failed to upload image.', 'error');
    } finally {
        setPhotoLoading(false);
    }
  };

  // 3. Handle Text Change
  const handleChange = (e) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  // 4. Save Profile Details
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Update Auth Display Name
      if(userData.displayName !== currentUser.displayName) {
          await updateProfile(currentUser, { displayName: userData.displayName });
      }

      // Update Firestore
      const userRef = doc(db, 'users', currentUser.uid);
      await setDoc(userRef, userData, { merge: true });
      
      showToast('Profile Updated Successfully!', 'success');
    } catch (error) {
      console.error(error);
      showToast('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // 5. Change Password Logic
  const handleChangePassword = async (e) => {
      e.preventDefault();
      if(passwords.newPass !== passwords.confirmPass) {
          showToast("Passwords do not match!", "error");
          return;
      }
      if(passwords.newPass.length < 6) {
          showToast("Password must be at least 6 characters.", "error");
          return;
      }

      setSaving(true);
      try {
          await updatePassword(currentUser, passwords.newPass);
          showToast("Password changed successfully!", "success");
          setPasswords({ newPass: '', confirmPass: '' });
      } catch (error) {
          showToast("Failed to update password. Re-login required.", "error");
      } finally {
          setSaving(false);
      }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error(error);
    }
  };

  // Helper for Active Tab Class
  const getTabClass = (tabName) => 
    `list-group-item list-group-item-action border-0 rounded p-3 mb-2 d-flex align-items-center gap-3 ${activeTab === tabName ? 'bg-warning text-dark fw-bold shadow-sm' : 'bg-light text-dark'}`;

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="warning"/></div>;

  return (
    <Container className="py-5">
      <div className="mb-5 border-bottom pb-3 d-flex justify-content-between align-items-end">
        <div>
            <h2 className="fw-bold m-0" style={{ fontFamily: 'Playfair Display' }}>My Account</h2>
            <p className="text-muted m-0">Manage your profile and preferences.</p>
        </div>
        <div className="text-end d-none d-md-block">
            <small className="text-muted">Member since {new Date(currentUser?.metadata?.creationTime).getFullYear()}</small>
        </div>
      </div>

      <Row className="g-4">
        {/* === LEFT SIDEBAR === */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="bg-dark text-white p-4 text-center position-relative">
               <div className="position-relative d-inline-block">
                  <div className="rounded-circle d-flex align-items-center justify-content-center mx-auto shadow-lg overflow-hidden border border-4 border-white" style={{width: '110px', height: '110px', backgroundColor: '#333'}}>
                    {photoLoading ? (
                        <Spinner animation="border" variant="light" size="sm" />
                    ) : userData.photoURL ? (
                        <img src={userData.photoURL} alt="Profile" className="w-100 h-100 object-fit-cover" />
                    ) : (
                        <span className="display-4 fw-bold text-warning">{currentUser?.email?.[0]?.toUpperCase()}</span>
                    )}
                  </div>
                  
                  {/* Camera Icon Trigger */}
                  <div 
                    className="position-absolute bottom-0 end-0 bg-white text-dark rounded-circle p-2 shadow hover-scale cursor-pointer"
                    style={{width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}
                    onClick={() => fileInputRef.current.click()}
                  >
                     <FaCamera size={14}/>
                  </div>
                  {/* Hidden File Input */}
                  <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="d-none" accept="image/*" />
               </div>

               <h5 className="mt-3 fw-bold mb-0">{userData.displayName || "Valued Customer"}</h5>
               <p className="text-white-50 small mb-0">{currentUser?.email}</p>
            </div>
            
            <div className="list-group list-group-flush p-3">
              <button onClick={() => setActiveTab('dashboard')} className={getTabClass('dashboard')}><FaUser /> Dashboard</button>
              <button onClick={() => setActiveTab('profile')} className={getTabClass('profile')}><FaEdit /> Edit Profile</button>
              <button onClick={() => setActiveTab('address')} className={getTabClass('address')}><FaMapMarkerAlt /> Shipping Address</button>
              <button onClick={() => setActiveTab('security')} className={getTabClass('security')}><FaLock /> Security</button>
              <Link to="/orders" className="list-group-item list-group-item-action border-0 rounded p-3 mb-2 d-flex align-items-center gap-3 bg-light text-dark"><FaBoxOpen /> My Orders</Link>
              <Link to="/wishlist" className="list-group-item list-group-item-action border-0 rounded p-3 mb-2 d-flex align-items-center gap-3 bg-light text-dark"><FaHeart /> My Wishlist <Badge bg="danger" className="ms-auto">{wishlist?.length || 0}</Badge></Link>
              <button onClick={handleLogout} className="list-group-item list-group-item-action border-0 rounded p-3 mt-4 d-flex align-items-center gap-3 text-danger bg-light-danger hover-scale"><FaSignOutAlt /> Log Out</button>
            </div>
          </Card>
        </Col>

        {/* === RIGHT CONTENT AREA === */}
        <Col lg={8}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body className="p-4 p-md-5">
              
              {/* TAB 1: DASHBOARD (STATS) */}
              {activeTab === 'dashboard' && (
                <div className="animation-fade-in">
                  <h4 className="fw-bold mb-4" style={{ fontFamily: 'Playfair Display' }}>Dashboard Overview</h4>
                  
                  {/* Stats Cards */}
                  <Row className="g-3 mb-4">
                      <Col md={4}>
                          <div className="p-3 bg-light rounded border text-center h-100">
                              <FaBoxOpen className="text-primary mb-2" size={24} />
                              <h5 className="fw-bold m-0">0</h5> {/* TODO: Connect to Real Orders */}
                              <small className="text-muted">Total Orders</small>
                          </div>
                      </Col>
                      <Col md={4}>
                          <div className="p-3 bg-light rounded border text-center h-100">
                              <FaHeart className="text-danger mb-2" size={24} />
                              <h5 className="fw-bold m-0">{wishlist.length}</h5>
                              <small className="text-muted">In Wishlist</small>
                          </div>
                      </Col>
                      <Col md={4}>
                          <div className="p-3 bg-light rounded border text-center h-100">
                              <FaWallet className="text-success mb-2" size={24} />
                              <h5 className="fw-bold m-0">Member</h5>
                              <small className="text-muted">Account Status</small>
                          </div>
                      </Col>
                  </Row>

                  <Alert variant="light" className="border-start border-4 border-warning">
                      <h6 className="fw-bold"><FaCheckCircle className="text-success me-2"/> Welcome Back!</h6>
                      <p className="mb-0 small text-muted">Manage your shipping address and profile details to speed up your checkout process.</p>
                  </Alert>
                </div>
              )}

              {/* TAB 2: EDIT PROFILE */}
              {activeTab === 'profile' && (
                <Form onSubmit={handleSave} className="animation-fade-in">
                  <h4 className="fw-bold mb-4 border-bottom pb-3">Personal Information</h4>
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">Full Name</Form.Label>
                        <Form.Control type="text" name="displayName" value={userData.displayName} onChange={handleChange} className="bg-light border-0 py-2"/>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">Phone Number</Form.Label>
                        <Form.Control type="text" name="phone" value={userData.phone} onChange={handleChange} placeholder="+91..." className="bg-light border-0 py-2"/>
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">Email Address (Locked)</Form.Label>
                        <Form.Control type="email" value={currentUser.email} disabled className="bg-light border-0 py-2"/>
                      </Form.Group>
                    </Col>
                    <Col md={12} className="mt-4">
                      <Button type="submit" variant="dark" disabled={saving} className="px-4 py-2 text-uppercase fw-bold rounded-0 shadow-sm">
                        {saving ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Changes</>}
                      </Button>
                    </Col>
                  </Row>
                </Form>
              )}

              {/* TAB 3: ADDRESS BOOK */}
              {activeTab === 'address' && (
                <Form onSubmit={handleSave} className="animation-fade-in">
                  <h4 className="fw-bold mb-4 border-bottom pb-3">Shipping Address</h4>
                  <Row className="g-3">
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">Street Address</Form.Label>
                        <Form.Control as="textarea" rows={3} name="address" value={userData.address} onChange={handleChange} placeholder="House no, Area, Street..." className="bg-light border-0"/>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">City</Form.Label>
                        <Form.Control type="text" name="city" value={userData.city} onChange={handleChange} className="bg-light border-0 py-2"/>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold text-muted">Zip / Pincode</Form.Label>
                        <Form.Control type="text" name="zip" value={userData.zip} onChange={handleChange} className="bg-light border-0 py-2"/>
                      </Form.Group>
                    </Col>
                    <Col md={12} className="mt-4">
                      <Button type="submit" variant="dark" disabled={saving} className="px-4 py-2 text-uppercase fw-bold rounded-0 shadow-sm">
                        {saving ? <Spinner size="sm" animation="border"/> : <><FaSave className="me-2"/> Save Address</>}
                      </Button>
                    </Col>
                  </Row>
                </Form>
              )}

              {/* TAB 4: SECURITY (New) */}
              {activeTab === 'security' && (
                  <Form onSubmit={handleChangePassword} className="animation-fade-in">
                      <h4 className="fw-bold mb-4 border-bottom pb-3">Security Settings</h4>
                      <Row className="g-3">
                          <Col md={12}>
                              <Form.Group>
                                  <Form.Label className="small fw-bold text-muted">New Password</Form.Label>
                                  <Form.Control type="password" value={passwords.newPass} onChange={(e) => setPasswords({...passwords, newPass: e.target.value})} className="bg-light border-0 py-2"/>
                              </Form.Group>
                          </Col>
                          <Col md={12}>
                              <Form.Group>
                                  <Form.Label className="small fw-bold text-muted">Confirm Password</Form.Label>
                                  <Form.Control type="password" value={passwords.confirmPass} onChange={(e) => setPasswords({...passwords, confirmPass: e.target.value})} className="bg-light border-0 py-2"/>
                              </Form.Group>
                          </Col>
                          <Col md={12} className="mt-4">
                              <Button type="submit" variant="danger" disabled={saving} className="px-4 py-2 text-uppercase fw-bold rounded-0 shadow-sm">
                                  {saving ? <Spinner size="sm" animation="border"/> : "Change Password"}
                              </Button>
                          </Col>
                      </Row>
                  </Form>
              )}

            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Profile;