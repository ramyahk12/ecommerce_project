
import React, { useEffect, useState } from "react";
import { Products as API, Cart } from "../api";

export default function Products({ onAddSuccess }) {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    API.list()
      .then(setItems)
      .catch(() => setErr("Failed to fetch"));
  }, []);

  async function addToCart(id) {
    try {
      await Cart.add(id, 1);
      if (onAddSuccess) onAddSuccess();
      alert("Added to cart");
    } catch (e) {
      alert("Add to cart failed: " + e.message);
    }
  }

  return (
    <div>
      <h2 style={{marginBottom:12}}>Products</h2>
      {err && <div className="alert">{err}</div>}
      <div className="product-grid">
        {items.map((p) => (
          <div className="product-card" key={p.id}>
            <img src={p.image_url} alt={p.name} />
            <div className="product-name">{p.name}</div>
            <div className="product-price">₹{Number(p.price).toFixed(2)}</div>
            <button onClick={() => addToCart(p.id)}>Add to Cart</button>
          </div>
        ))}
      </div>
    </div>
  );
}
