
import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import { Auth, Cart } from "./api";

import Home from "./pages/Home";
import Products from "./pages/Products";
import CartPage from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Admin from "./pages/Admin";
import Login from "./pages/Login";
import Register from "./pages/Register";

export default function App() {
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);

  //LOAD USER
  async function loadUser() {
    try {
      const u = await Auth.me();

    
      if (u && u.id) {
        setUser(u); 
      } else {
        setUser(null); 
      }
    } catch {
      setUser(null);
    }
  }

  // LOAD CART COUNT
  async function refreshCartCount() {
    try {
      const res = await Cart.get();
      const total = res.items.reduce((t, i) => t + i.quantity, 0);
      setCartCount(total);
    } catch {
      setCartCount(0);
    }
  }

  useEffect(() => {
    loadUser();
    refreshCartCount();
  }, []);

  // LOGOUT
  async function handleLogout() {
    await Auth.logout();
    setUser(null);
    setCartCount(0);
  }

  return (
    <BrowserRouter>
      <nav className="navbar">
        <div className="brand">
          <Link to="/">E-Shop</Link>
        </div>

        <div className="nav-left">
          <Link to="/home">Home</Link>
          <Link to="/products">Products</Link>
          <Link to="/cart">
            Cart <span className="count-bubble">{cartCount}</span>
          </Link>
          <Link to="/checkout">Checkout</Link>

          {/* SHOW ONLY FOR ADMIN */}
          {user?.is_admin === 1 && <Link to="/admin">Admin</Link>}
        </div>

        <div className="nav-right">
          {user ? (
            <>
              <span className="user-email">{user.email}</span>
              <button className="logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </nav>

      {/* //ROUTES  */}
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/home" />} />
          <Route path="/home" element={<Home />} />
          <Route path="/products" element={<Products onAddSuccess={refreshCartCount} />} />
          <Route path="/cart" element={<CartPage onCartChange={refreshCartCount} />} />
          <Route path="/checkout" element={<Checkout />} />

          {/* ADMIN PROTECTED */}
          <Route
            path="/admin"
            element={user?.is_admin === 1 ? <Admin /> : <Navigate to="/login" />}
          />

          <Route
            path="/login"
            element={
              <Login
                onLogin={() => {
                  loadUser();
                  refreshCartCount();
                }}
              />
            }
          />
          <Route path="/register" element={<Register />} />

          <Route path="*" element={<h2 style={{ textAlign: "center" }}>404 Not Found</h2>} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
