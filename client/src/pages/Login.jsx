import React, { useState } from "react";
import { Auth } from "../api";
import { useNavigate } from "react-router-dom";

export default function Login({ onAuthed }) {
  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("123");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const me = await Auth.login(email, password);
      onAuthed?.(me);
      nav("/");
    } catch (e) { setErr(e.message); }
  };

  return (
    <form onSubmit={submit} style={{display:"grid", gap:8, maxWidth: 320}}>
      <h2>Login</h2>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
      {err && <div style={{color:"crimson"}}>{err}</div>}
      <button>Login</button>
    </form>
  );
}
