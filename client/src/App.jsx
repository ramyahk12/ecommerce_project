import React, { useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { Auth } from "./api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Admin from "./pages/Admin";

export default function App() {
  const [user, setUser] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    Auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const onLogout = async () => {
    await Auth.logout();
    setUser(null);
    nav("/login");
  };

  return (
    <div style={{maxWidth: 900, margin: "0 auto", padding: 16}}>
      <header style={{display:"flex", gap:12, alignItems:"center", justifyContent:"space-between"}}>
        <nav style={{display:"flex", gap:12}}>
          <Link to="/">Products</Link>
          <Link to="/cart">Cart</Link>
          <Link to="/checkout">Checkout</Link>
          {user?.is_admin ? <Link to="/admin">Admin</Link> : null}
        </nav>
        <div>
          {user ? (
            <>
              <span style={{marginRight: 8}}>{user.email}</span>
              <button onClick={onLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>{" | "}
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </header>
      <hr/>
      <Routes>
        <Route path="/" element={<Products user={user} />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Login onAuthed={setUser} />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </div>
  );
}
