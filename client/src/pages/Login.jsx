
import React, { useState } from "react";
import { Auth } from "../api";
import { useNavigate } from "react-router-dom";

export default function Login({ onLogin }) {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [err,setErr]=useState("");
  const nav = useNavigate();

  async function submit(e){
    e.preventDefault();
    setErr("");
    try {
      await Auth.login(email, password);
      if (onLogin) onLogin();
      nav("/products");
    } catch (e) {
      setErr(e.message || "Failed to login");
    }
  }

  return (
    <div className="auth-card">
      <h2 style={{textAlign:"center"}}>Login</h2>
      {err && <div className="alert">{err}</div>}
      <form onSubmit={submit}>
        <input className="form-input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
        <input type="password" className="form-input" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
        <button className="start-btn" style={{width:"100%",borderRadius:8}}>Login</button>
      </form>
    </div>
  );
}
