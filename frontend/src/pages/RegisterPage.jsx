import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

export default function RegisterPage({ onRegister }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", organization: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error("Password must be 8+ characters");
    setLoading(true);
    try {
      await onRegister(form.name, form.email, form.password, form.organization);
      toast.success("Account created!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>DD·COPILOT</div>
        <p style={styles.sub}>Create your analyst account</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input style={styles.input} placeholder="Full Name" value={form.name} onChange={set("name")} required />
          <input style={styles.input} type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
          <input style={styles.input} placeholder="Organization (optional)" value={form.organization} onChange={set("organization")} />
          <input style={styles.input} type="password" placeholder="Password (8+ characters)" value={form.password} onChange={set("password")} required />
          <button style={{ ...styles.btn, opacity: loading ? 0.6 : 1 }} disabled={loading}>
            {loading ? "Creating account…" : "Create Account →"}
          </button>
        </form>
        <p style={styles.link}>Already registered? <Link to="/login" style={{ color: "var(--cyan-400)" }}>Sign In</Link></p>
      </div>
    </div>
  );
}

const styles = {
  page: { display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:"var(--navy-950)" },
  card: { background:"var(--navy-900)", border:"1px solid rgba(34,211,238,0.15)", borderRadius:12, padding:"40px 36px", width:"100%", maxWidth:400 },
  logo: { fontFamily:"var(--font-mono)", fontSize:18, fontWeight:700, color:"var(--cyan-400)", letterSpacing:"0.08em", marginBottom:6 },
  sub: { fontSize:12, color:"var(--slate-400)", marginBottom:28 },
  form: { display:"flex", flexDirection:"column", gap:12 },
  input: { background:"var(--navy-800)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:7, padding:"11px 14px", color:"var(--white)", fontSize:13, outline:"none" },
  btn: { background:"var(--cyan-500)", border:"none", borderRadius:7, padding:"12px", color:"var(--navy-950)", fontWeight:700, fontSize:13, cursor:"pointer", marginTop:4 },
  link: { marginTop:20, fontSize:12, color:"var(--slate-400)", textAlign:"center" },
};
