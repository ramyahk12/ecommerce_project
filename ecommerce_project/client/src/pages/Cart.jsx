import React, { useEffect, useState } from "react";
import { Cart as CAPI } from "../api";

export default function Cart() {
  const [cart, setCart] = useState({items:[], total:0});
  const load = async () => setCart(await CAPI.get());
  useEffect(()=>{ load(); }, []);

  const update = async (pid, quantity) => { await CAPI.update(pid, quantity); load(); };
  const remove = async (pid) => { await CAPI.remove(pid); load(); };

  return (
    <div>
      <h2>Your cart</h2>
      {cart.items.length === 0 ? <div>Empty cart</div> : (
        <div style={{display:"grid", gap:10}}>
          {cart.items.map(i=>(
            <div key={i.product_id} style={{display:"grid", gridTemplateColumns:"1fr auto auto", gap:8, alignItems:"center"}}>
              <div>{i.name}</div>
              <input type="number" min="1" value={i.quantity} onChange={e=>update(i.product_id, Number(e.target.value))} style={{width:60}} />
              <div>₹{(Number(i.price)*i.quantity).toFixed(2)}</div>
              <button onClick={()=>remove(i.product_id)}>Remove</button>
            </div>
          ))}
          <div style={{fontWeight:700}}>Total: ₹{Number(cart.total).toFixed(2)}</div>
        </div>
      )}
    </div>
  );
}
