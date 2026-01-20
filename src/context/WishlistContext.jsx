import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { db } from '../firebase/config';
import { doc, onSnapshot, updateDoc, setDoc } from 'firebase/firestore';
import { useToast } from './ToastContext'; 
// ✅ NEW IMPORT: Gatekeeper Popup ke liye
import { useAuthModal } from './AuthModalContext'; 

const WishlistContext = createContext();

export const useWishlist = () => {
  return useContext(WishlistContext);
};

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState([]);
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const { showAuthModal } = useAuthModal(); // ✅ Popup Hook
  const [loading, setLoading] = useState(true);

  // 1. ✅ FETCH WISHLIST FROM FIREBASE (Jab User Login Ho)
  useEffect(() => {
    let unsubscribe;

    if (currentUser) {
      setLoading(true);
      const userRef = doc(db, 'users', currentUser.uid);

      unsubscribe = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Agar database mein wishlist hai to set karo, nahi to empty array
          setWishlist(data.wishlist || []);
        } else {
          // Agar user doc nahi hai (new user), to empty wishlist rakho
          setWishlist([]);
        }
        setLoading(false);
      }, (error) => {
        console.error("Wishlist fetch error:", error);
        setLoading(false);
      });
    } else {
      // Agar User Logout hai, to Wishlist khali kar do (Security)
      setWishlist([]);
      setLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentUser]);

  // 2. ✅ ADD TO WISHLIST (With Gatekeeper Check)
  const addToWishlist = async (product) => {
    // 🛑 GATEKEEPER CHECK: Agar login nahi hai, to Popup dikhao
    if (!currentUser) {
      showAuthModal(); // ✅ Open Login Modal
      return;
    }

    // Check agar item pehle se hai
    const exists = wishlist.find((item) => item.id === product.id);
    if (exists) {
      showToast('Item already in wishlist', 'info');
      return;
    }

    try {
      const newWishlist = [...wishlist, product];
      const userRef = doc(db, 'users', currentUser.uid);

      // setDoc with merge:true use kar rahe hain taaki agar user doc na ho to ban jaye
      await setDoc(userRef, { wishlist: newWishlist }, { merge: true });
      
      showToast('Added to Wishlist', 'success');
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      showToast('Failed to add item', 'error');
    }
  };

  // 3. ✅ REMOVE FROM WISHLIST (Update Database)
  const removeFromWishlist = async (productId) => {
    if (!currentUser) {
      // Agar user login nahi hai, bas local state se hata do
      setWishlist(prev => prev.filter(item => item.id !== productId));
      return;
    }

    try {
      const newWishlist = wishlist.filter((item) => item.id !== productId);
      const userRef = doc(db, 'users', currentUser.uid);

      await updateDoc(userRef, { wishlist: newWishlist });
      
      showToast('Removed from Wishlist', 'info');
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      showToast('Failed to remove item', 'error');
    }
  };

  // 4. ✅ CHECK IF ITEM IS IN WISHLIST
  const isInWishlist = (productId) => {
    return wishlist.some((item) => item.id === productId);
  };

  const value = {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    loading
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};