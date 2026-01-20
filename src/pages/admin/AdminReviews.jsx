import React, { useEffect, useState } from 'react';
import { Table, Button, Badge, Spinner, Tab, Tabs, Modal } from 'react-bootstrap';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { FaCheck, FaTrash, FaBars, FaStar, FaImage } from 'react-icons/fa';
import { useToast } from '../../context/ToastContext';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { showToast } = useToast();
  
  // Modal for Image Preview
  const [showImgModal, setShowImgModal] = useState(false);
  const [previewImg, setPreviewImg] = useState('');

  // 1. Fetch All Reviews
  useEffect(() => {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // 2. Actions
  const approveReview = async (id) => {
      try {
          await updateDoc(doc(db, 'reviews', id), { status: 'approved' });
          showToast("Review Approved!", "success");
      } catch (e) { showToast("Error approving review", "error"); }
  };

  const deleteReview = async (id) => {
      if(!window.confirm("Delete this review?")) return;
      try {
          await deleteDoc(doc(db, 'reviews', id));
          showToast("Review Deleted", "info");
      } catch (e) { showToast("Error deleting review", "error"); }
  };

  // Helper
  const ReviewTable = ({ data }) => (
      <Table hover responsive className="align-middle bg-white shadow-sm rounded">
          <thead className="bg-light small text-muted text-uppercase">
              <tr>
                  <th>Product</th>
                  <th>User</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Image</th>
                  <th>Status</th>
                  <th>Action</th>
              </tr>
          </thead>
          <tbody>
              {data.map(rev => (
                  <tr key={rev.id}>
                      <td className="fw-bold text-dark">{rev.productName}</td>
                      <td>
                          <small className="fw-bold d-block">{rev.userName}</small>
                          <small className="text-muted" style={{fontSize:'0.7rem'}}>{new Date(rev.createdAt?.seconds * 1000).toLocaleDateString()}</small>
                      </td>
                      <td>
                          <div className="text-warning d-flex">
                              {[...Array(5)].map((_,i) => <FaStar key={i} size={12} className={i < rev.rating ? "" : "text-muted opacity-25"}/>)}
                          </div>
                      </td>
                      <td><p className="small text-secondary m-0 text-truncate" style={{maxWidth: '200px'}} title={rev.comment}>{rev.comment}</p></td>
                      <td>
                          {rev.image ? (
                              <Button variant="light" size="sm" onClick={() => {setPreviewImg(rev.image); setShowImgModal(true);}}>
                                  <FaImage/> View
                              </Button>
                          ) : <span className="text-muted">-</span>}
                      </td>
                      <td>
                          <Badge bg={rev.status === 'approved' ? 'success' : 'warning'}>{rev.status}</Badge>
                      </td>
                      <td>
                          {rev.status === 'pending' && (
                              <Button variant="success" size="sm" className="me-2" onClick={() => approveReview(rev.id)} title="Approve"><FaCheck/></Button>
                          )}
                          <Button variant="danger" size="sm" onClick={() => deleteReview(rev.id)} title="Delete"><FaTrash/></Button>
                      </td>
                  </tr>
              ))}
              {data.length === 0 && <tr><td colSpan="7" className="text-center py-4 text-muted">No reviews found.</td></tr>}
          </tbody>
      </Table>
  );

  return (
    <div className="d-flex bg-light" style={{ minHeight: '100vh' }}>
      <AdminSidebar open={sidebarOpen} />
      <div className="flex-grow-1 p-4" style={{ marginLeft: sidebarOpen ? '280px' : '0px', transition: 'margin 0.3s' }}>
          
          <div className="d-flex justify-content-between align-items-center mb-4">
             <div className="d-flex align-items-center gap-3">
                <Button variant="white" className="shadow-sm border" onClick={() => setSidebarOpen(!sidebarOpen)}><FaBars /></Button>
                <h3 className="fw-bold m-0" style={{fontFamily: 'Playfair Display'}}>Manage Reviews</h3>
             </div>
          </div>

          {loading ? <Spinner animation="border"/> : (
              <Tabs defaultActiveKey="pending" className="mb-4 custom-tabs">
                  <Tab eventKey="pending" title={`Pending Approval (${reviews.filter(r => r.status === 'pending').length})`}>
                      <ReviewTable data={reviews.filter(r => r.status === 'pending')} />
                  </Tab>
                  <Tab eventKey="approved" title="Approved Reviews">
                      <ReviewTable data={reviews.filter(r => r.status === 'approved')} />
                  </Tab>
              </Tabs>
          )}

          {/* Image Modal */}
          <Modal show={showImgModal} onHide={() => setShowImgModal(false)} centered>
              <Modal.Body className="p-0">
                  <img src={previewImg} className="w-100" alt="Review Evidence"/>
              </Modal.Body>
          </Modal>
      </div>
    </div>
  );
};

export default AdminReviews;