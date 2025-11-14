import React, { useState } from "react";
import { Auth } from "../api";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      await Auth.register(email, password);
      setMsg("Registered! You can login now.");
      setTimeout(()=>nav("/login"), 800);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <form onSubmit={submit} style={{display:"grid", gap:8, maxWidth: 320}}>
      <h2>Create account</h2>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
      {msg && <div>{msg}</div>}
      <button>Register</button>
    </form>
  );
}
