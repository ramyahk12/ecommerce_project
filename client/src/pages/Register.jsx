// client/src/pages/Register.jsx
import React, { useState } from "react";
import { Auth } from "../api";
import { useNavigate } from "react-router-dom";

export default function Register(){
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [err,setErr]=useState("");
  const nav = useNavigate();

  async function submit(e){
    e.preventDefault();
    setErr("");
    try {
      await Auth.register(email, password);
      alert("Account created. Please login.");
      nav("/login");
    } catch (e) {
      setErr(e.message || "Register failed");
    }
  }

  return (
    <div className="auth-card">
      <h2 style={{textAlign:"center"}}>Create Account</h2>
      {err && <div className="alert">{err}</div>}
      <form onSubmit={submit}>
        <input className="form-input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
        <input type="password" className="form-input" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
        <button className="start-btn" style={{width:"100%",borderRadius:8}}>Register</button>
      </form>
    </div>
  );
}
