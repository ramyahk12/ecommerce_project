import React, { useEffect, useState } from "react";
import { Products as PAPI, Cart } from "../api";

export default function Products({ user }) {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");

  const load = async () => {
    try { setItems(await PAPI.list()); }
    catch (e) { setErr(e.message); }
  };
  useEffect(()=>{ load(); }, []);

  const add = async (id) => {
    try { await Cart.add(id, 1); alert("Added to cart"); }
    catch (e) { alert(e.message); }
  };

  return (
    <div>
      <h2>Products</h2>
      {err && <div style={{color:"crimson"}}>{err}</div>}
      <div style={{display:"grid", gap:12}}>
        {items.map(p => (
          <div key={p.id} style={{display:"grid", gridTemplateColumns:"160px 1fr auto", gap:12, alignItems:"center", border:"1px solid #ddd", padding:12, borderRadius:8}}>
            <img src={p.image_url} alt={p.name} width="160" height="120" style={{objectFit:"cover"}} />
            <div>
              <div style={{fontWeight:600}}>{p.name}</div>
              <div>₹{Number(p.price).toFixed(2)}</div>
              <div style={{color:"#555"}}>{p.description}</div>
            </div>
            <button onClick={()=>add(p.id)}>Add to cart</button>
          </div>
        ))}
      </div>
    </div>
  );
}
