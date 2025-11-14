import React, { useState } from "react";
import { Cart } from "../api";

export default function Checkout() {
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [addr, setAddr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await Cart.checkout(); // dummy order
      setMsg(`Order #${res.order_id} placed. Total ₹${res.total}`);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <form onSubmit={submit} style={{display:"grid", gap:8, maxWidth:420}}>
      <h2>Checkout (dummy)</h2>
      <input value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" />
      <textarea value={addr} onChange={e=>setAddr(e.target.value)} placeholder="Address"></textarea>
      <button>Place order</button>
      {msg && <div>{msg}</div>}
    </form>
  );
}
