import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext'; 
import { db } from '../firebase/config'; 
import { collection, doc, getDocs, setDoc, deleteDoc, updateDoc, writeBatch, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';

// ✅ NEW IMPORTS (Popup aur Notification ke liye)
import { useAuthModal } from './AuthModalContext';
import { useToast } from './ToastContext';

const CartContext = createContext();

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  const { currentUser } = useAuth(); 
  const { showAuthModal } = useAuthModal(); // ✅ Popup Trigger Hook
  const { showToast } = useToast();         // ✅ Toast Notification Hook
  
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // ✅ 1. FETCH CART (Login hone par data laao)
  useEffect(() => {
    let isMounted = true; 

    const fetchCart = async () => {
      if (currentUser) {
        setLoading(true);
        try {
          const querySnapshot = await getDocs(collection(db, 'users', currentUser.uid, 'cart'));
          const items = querySnapshot.docs.map(doc => ({ ...doc.data() })); 
          
          if (isMounted) {
            setCartItems(items);
            console.log("Cart loaded:", items.length, "items");
          }
        } catch (error) {
          console.error("Error loading cart:", error);
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        // Logout hone par sirf UI clear karo
        if (isMounted) setCartItems([]);
      }
    };

    fetchCart();

    return () => { isMounted = false; };
  }, [currentUser]); 

  // ✅ 2. ADD TO CART (With Gatekeeper & Toast)
  const addToCart = async (product, quantity, size) => {
    // 🛑 GATEKEEPER CHECK: Agar login nahi hai, to Popup dikhao
    if (!currentUser) {
      showAuthModal(); 
      return;
    }

    // Check Stock locally before adding
    if (product.stock && quantity > product.stock) {
        showToast(`Only ${product.stock} items left in stock!`, 'error');
        return;
    }

    const cartItemId = `${product.id}_${size}`;
    const cartItemRef = doc(db, 'users', currentUser.uid, 'cart', cartItemId);

    // Optimistic UI Update (Turant dikhao)
    let updatedCart = [...cartItems];
    const existingItemIndex = updatedCart.findIndex(item => item.id === product.id && item.selectedSize === size);

    if (existingItemIndex > -1) {
      updatedCart[existingItemIndex].quantity += quantity;
    } else {
      updatedCart.push({ ...product, quantity, selectedSize: size, cartItemId });
    }

    setCartItems(updatedCart);

    // Database Save
    try {
      if (existingItemIndex > -1) {
        await updateDoc(cartItemRef, { quantity: updatedCart[existingItemIndex].quantity });
      } else {
        await setDoc(cartItemRef, { ...product, quantity, selectedSize: size, cartItemId });
      }
      
      // ✅ SUCCESS TOAST
      showToast(`${product.name} added to cart!`, 'success');

    } catch (error) {
      console.error("Error adding to cart DB:", error);
      showToast("Failed to add item to cart.", 'error');
    }
  };

  // ✅ 3. REMOVE FROM CART
  const removeFromCart = async (id, size) => {
    if (!currentUser) return;

    const cartItemId = `${id}_${size}`;
    const updatedCart = cartItems.filter(item => item.cartItemId !== cartItemId);
    setCartItems(updatedCart); 

    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'cart', cartItemId));
      showToast("Item removed from cart.", 'info');
    } catch (error) {
      console.error("Error removing item:", error);
    }
  };

  // ✅ 4. UPDATE QUANTITY
  const updateQuantity = async (id, size, newQuantity) => {
    if (!currentUser || newQuantity < 1) return;

    // Check stock limit
    const item = cartItems.find(item => item.id === id && item.selectedSize === size);
    if (item && item.stock && newQuantity > item.stock) {
        showToast(`Cannot exceed available stock (${item.stock})`, 'error');
        return;
    }

    const cartItemId = `${id}_${size}`;
    const updatedCart = cartItems.map(item => 
      item.cartItemId === cartItemId ? { ...item, quantity: newQuantity } : item
    );
    setCartItems(updatedCart);

    try {
      await updateDoc(doc(db, 'users', currentUser.uid, 'cart', cartItemId), { quantity: newQuantity });
    } catch (error) {
      console.error("Error updating quantity:", error);
    }
  };

  // ✅ 5. CLEAR CART DATABASE (Checkout ke liye Zaroori Function)
  const clearCartDB = async () => {
    if (!currentUser) return;
    
    setCartItems([]); // UI Clear

    try {
      const cartRef = collection(db, 'users', currentUser.uid, 'cart');
      const snapshot = await getDocs(cartRef);
      
      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log("Cart DB Cleared Successfully");
    } catch (error) {
      console.error("Error clearing cart DB:", error);
    }
  };

  // ✅ 6. PLACE ORDER & MANAGE STOCK (New Function)
  const placeOrder = async (shippingDetails, paymentMethod) => {
    if (!currentUser || cartItems.length === 0) return;

    try {
      const batch = writeBatch(db);
      const totalAmount = getCartTotal();

      // A. Create Order Object
      const orderData = {
        userId: currentUser.uid,
        userEmail: currentUser.email,
        items: cartItems,
        totalAmount,
        shippingDetails,
        paymentMethod,
        status: 'Pending',
        createdAt: serverTimestamp()
      };

      // B. Save Order
      await addDoc(collection(db, 'orders'), orderData);

      // C. DECREASE STOCK for each product
      for (const item of cartItems) {
        const productRef = doc(db, 'products', item.id);
        const productSnap = await getDoc(productRef);

        if (productSnap.exists()) {
          const currentStock = Number(productSnap.data().stock || 0);
          const newStock = currentStock - item.quantity;

          // Update Stock & Status
          batch.update(productRef, { 
            stock: newStock >= 0 ? newStock : 0,
            inStock: newStock > 0 // Agar stock 0 hua to Out of Stock
          });
        }
      }

      // D. Commit all updates (Stock changes)
      await batch.commit();

      // E. Clear Cart
      await clearCartDB();
      
      showToast("Order Placed Successfully!", "success");
      return true; // Return true to indicate success

    } catch (error) {
      console.error("Order Placement Error:", error);
      showToast("Failed to place order. Try again.", "error");
      return false; // Return false to indicate failure
    }
  };

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => total + (Number(item.price) * item.quantity), 0);
  };

  const getCartCount = () => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  };

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCartDB,
    placeOrder, // ✅ Exposed Place Order Function
    getCartTotal,
    getCartCount,
    loading 
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}