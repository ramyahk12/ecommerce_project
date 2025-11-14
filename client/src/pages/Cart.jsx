
import React, { useEffect, useState } from "react";
import { Cart } from "../api";

export default function CartPage({ onCartChange }) {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [err, setErr] = useState("");

  async function load() {
    try {
      const res = await Cart.get();
      setCart(res);
    } catch {
      setErr("Failed to fetch");
    }
  }

  useEffect(() => { load(); }, []);

  async function changeQty(pid, qty) {
    try {
      await Cart.update(pid, qty);
      await load();
      if (onCartChange) onCartChange();
    } catch (e) {
      alert("Update failed: " + e.message);
    }
  }

  async function remove(pid) {
    try {
      await Cart.remove(pid);
      await load();
      if (onCartChange) onCartChange();
    } catch (e) {
      alert("Remove failed: " + e.message);
    }
  }

  return (
    <div>
      <h2>Cart</h2>
      {err && <div className="alert">{err}</div>}
      {cart.items.length === 0 ? <p>Your cart is empty.</p> : (
        <div>
          {cart.items.map(it => (
            <div key={it.product_id} style={{display:"flex",alignItems:"center",gap:16,marginBottom:12, background:"#fff", padding:12, borderRadius:8}}>
              <img src={it.image_url} style={{width:100,height:70,objectFit:"cover",borderRadius:6}} alt=""/>
              <div style={{flex:1}}>
                <div style={{fontWeight:700}}>{it.name}</div>
                <div>₹{Number(it.price).toFixed(2)}</div>
              </div>
              <div>
                <button onClick={()=>changeQty(it.product_id, it.quantity - 1)} disabled={it.quantity<=1}>-</button>
                <span style={{padding:"0 10px"}}>{it.quantity}</span>
                <button onClick={()=>changeQty(it.product_id, it.quantity + 1)}>+</button>
              </div>
              <div>
                <button onClick={()=>remove(it.product_id)}>Remove</button>
              </div>
            </div>
          ))}
          <div style={{marginTop:12,fontWeight:700}}>Total: ₹{cart.total}</div>
        </div>
      )}
    </div>
  );
}
