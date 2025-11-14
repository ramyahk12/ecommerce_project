import React, { useEffect, useState } from "react";
import { Products as PAPI, Orders } from "../api";

export default function Admin() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [desc, setDesc] = useState("");
  const [image, setImage] = useState("");
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      setItems(await PAPI.list());
      setOrders(await Orders.all());
    } catch (e) { setErr(e.message); }
  };
  useEffect(()=>{ load(); }, []);

  const addProduct = async (e) => {
    e.preventDefault();
    try {
      await PAPI.create({name, price: Number(price), description: desc, image_url: image});
      setName(""); setPrice(""); setDesc(""); setImage("");
      await load();
    } catch (e) { alert(e.message); }
  };

  const remove = async (id) => { await PAPI.remove(id); load(); };

  return (
    <div style={{display:"grid", gap:20}}>
      <h2>Admin</h2>
      {err && <div style={{color:"crimson"}}>{err}</div>}

      <section>
        <h3>Add product</h3>
        <form onSubmit={addProduct} style={{display:"grid", gap:8, maxWidth:420}}>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="Name" />
          <input value={price} onChange={e=>setPrice(e.target.value)} placeholder="Price" />
          <input value={image} onChange={e=>setImage(e.target.value)} placeholder="Image URL" />
          <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Description"></textarea>
          <button>Add</button>
        </form>
      </section>

      <section>
        <h3>Products</h3>
        <div style={{display:"grid", gap:8}}>
          {items.map(p=>(
            <div key={p.id} style={{display:"grid", gridTemplateColumns:"1fr auto", gap:8, alignItems:"center"}}>
              <div>{p.name} — ₹{Number(p.price).toFixed(2)}</div>
              <button onClick={()=>remove(p.id)}>Delete</button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3>All Orders</h3>
        <div style={{display:"grid", gap:8}}>
          {orders.map(o=>(
            <div key={o.id} style={{display:"grid", gridTemplateColumns:"1fr auto auto", gap:8}}>
              <div>#{o.id}</div>
              <div>{o.email}</div>
              <div>₹{Number(o.total_amount).toFixed(2)}</div>
            </div>
          ))}
          {orders.length===0 && <div>No orders yet.</div>}
        </div>
      </section>
    </div>
  );
}
