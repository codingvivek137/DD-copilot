import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onLogin(form.email, form.password);
      toast.success("Welcome back!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>DD·COPILOT</div>
        <p style={styles.sub}>AI-Powered Due Diligence Platform</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} type="email" placeholder="Email" value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
          <input style={styles.input} type="password" placeholder="Password" value={form.password}
            onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
          <button style={{ ...styles.btn, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In →"}
          </button>
        </form>
        <p style={styles.link}>No account? <Link to="/register" style={{ color: "var(--cyan-400)" }}>Register</Link></p>
      </div>
    </div>
  );
}

const styles = {
  page: { display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:"var(--navy-950)" },
  card: { background:"var(--navy-900)", border:"1px solid rgba(34,211,238,0.15)", borderRadius:12, padding:"40px 36px", width:"100%", maxWidth:380 },
  logo: { fontFamily:"var(--font-mono)", fontSize:18, fontWeight:700, color:"var(--cyan-400)", letterSpacing:"0.08em", marginBottom:6 },
  sub: { fontSize:12, color:"var(--slate-400)", marginBottom:28 },
  form: { display:"flex", flexDirection:"column", gap:12 },
  input: { background:"var(--navy-800)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:7, padding:"11px 14px", color:"var(--white)", fontSize:13, outline:"none" },
  btn: { background:"var(--cyan-500)", border:"none", borderRadius:7, padding:"12px", color:"var(--navy-950)", fontWeight:700, fontSize:13, cursor:"pointer", marginTop:4 },
  link: { marginTop:20, fontSize:12, color:"var(--slate-400)", textAlign:"center" },
};
