import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

// --- Global Components ---
import AppNavbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';

// --- User Pages ---
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders'; 
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';

// --- Admin Pages ---
import AdminDashboard from './pages/admin/AdminDashboard';
import AddProduct from './pages/admin/AddProduct'; 
import AllProducts from './pages/admin/AllProducts'; 
import ManageOrders from './pages/admin/ManageOrders'; 
import LiveActivity from './pages/admin/LiveActivity'; 
import OfflineEntry from './pages/admin/OfflineEntry'; 
import CouponManagement from './pages/admin/CouponManagement'; 
import FlashSaleManagement from './pages/admin/FlashSaleManagement'; 
import ExclusiveRewardsControl from './pages/admin/ExclusiveRewardsControl'; 
import WebsiteSettings from './pages/admin/WebsiteSettings'; 
import Messages from './pages/admin/Messages'; 
import AdminReviews from './pages/admin/AdminReviews'; 

function App() {
  const location = useLocation();
  
  // ✅ Logic: Admin pages par Navbar/Footer hide karo
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
      <div className="App d-flex flex-column min-vh-100">
        
        {/* 1. Navbar: Show ONLY if NOT on Admin Page */}
        {!isAdminRoute && <AppNavbar />}

        {/* 2. Main Content Area */}
        <div className="flex-grow-1">
          <Routes>
            {/* --- Public Routes --- */}
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            
            {/* --- Auth Routes --- */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            {/* --- User Protected Routes --- */}
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/profile" element={<Profile />} />

            {/* --- Admin Panel Routes --- */}
            
            {/* Dashboard */}
            <Route path="/admin" element={<AdminDashboard />} />
            
            {/* Inventory */}
            <Route path="/admin/products" element={<AllProducts />} />
            <Route path="/admin/add-product" element={<AddProduct />} />
            
            {/* Sales & Operations */}
            <Route path="/admin/orders" element={<ManageOrders />} />
            <Route path="/admin/offline-sales" element={<OfflineEntry />} />
            
            {/* Marketing */}
            <Route path="/admin/coupons" element={<CouponManagement />} />
            <Route path="/admin/flash-sale" element={<FlashSaleManagement />} />
            <Route path="/admin/exclusive-rewards" element={<ExclusiveRewardsControl />} />
            
            {/* Configuration */}
            <Route path="/admin/website-settings" element={<WebsiteSettings />} />

            {/* Support & Reviews */}
            <Route path="/admin/messages" element={<Messages />} /> 
            <Route path="/admin/reviews" element={<AdminReviews />} />

            {/* Analytics */}
            <Route path="/admin/live-feed" element={<LiveActivity />} />

          </Routes>
        </div>

        {/* Scroll To Top Button (Global) */}
        <ScrollToTop />

        {/* 3. Footer: Show ONLY if NOT on Admin Page */}
        {!isAdminRoute && <Footer />}
        
      </div>
  );
}

export default App;