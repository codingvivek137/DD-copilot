import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../utils/api.js";

const DEAL_TYPES = ["acquisition", "investment", "partnership", "ipo", "other"];

export default function DashboardPage({ user, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", targetCompany: "", dealType: "other", description: "" });
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/projects")
      .then(res => setProjects(res.data.data))
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  const createProject = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error("Project name required");
    setCreating(true);
    try {
      const res = await api.post("/projects", form);
      setProjects(p => [res.data.data, ...p]);
      setShowCreate(false);
      setForm({ name: "", targetCompany: "", dealType: "other", description: "" });
      toast.success("Project created");
      navigate(`/project/${res.data.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const deleteProject = async (id, e) => {
    e.stopPropagation();
    if (!confirm("Delete this project and all its data?")) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(p => p.filter(pr => pr._id !== id));
      toast.success("Project deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={s.page}>
      {/* Header */}
      <header style={s.header}>
        <div style={s.logo}>DD·COPILOT</div>
        <div style={s.headerRight}>
          <span style={s.userName}>{user?.name}</span>
          <button style={s.logoutBtn} onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <main style={s.main}>
        <div style={s.topRow}>
          <div>
            <h1 style={s.title}>Deal Projects</h1>
            <p style={s.subtitle}>{projects.length} active workspace{projects.length !== 1 ? "s" : ""}</p>
          </div>
          <button style={s.createBtn} onClick={() => setShowCreate(true)}>+ New Project</button>
        </div>

        {/* Create Modal */}
        {showCreate && (
          <div style={s.overlay}>
            <div style={s.modal}>
              <h2 style={s.modalTitle}>New DD Project</h2>
              <form onSubmit={createProject} style={s.form}>
                <input style={s.input} placeholder="Project Name *" value={form.name} onChange={set("name")} required />
                <input style={s.input} placeholder="Target Company" value={form.targetCompany} onChange={set("targetCompany")} />
                <select style={s.input} value={form.dealType} onChange={set("dealType")}>
                  {DEAL_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
                <textarea style={{ ...s.input, resize:"none", height:80 }} placeholder="Description (optional)" value={form.description} onChange={set("description")} />
                <div style={{ display:"flex", gap:10 }}>
                  <button type="button" style={s.cancelBtn} onClick={() => setShowCreate(false)}>Cancel</button>
                  <button style={{ ...s.createBtn, flex:1, opacity: creating ? 0.6 : 1 }} disabled={creating}>
                    {creating ? "Creating…" : "Create Project →"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Projects Grid */}
        {loading ? (
          <p style={{ color:"var(--slate-400)", fontFamily:"var(--font-mono)", fontSize:12 }}>Loading projects…</p>
        ) : projects.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
            <p style={{ color:"var(--slate-300)", fontWeight:600, marginBottom:6 }}>No projects yet</p>
            <p style={{ color:"var(--slate-600)", fontSize:13 }}>Create a project to start your due diligence workflow</p>
          </div>
        ) : (
          <div style={s.grid}>
            {projects.map(p => (
              <div key={p._id} style={s.card} onClick={() => navigate(`/project/${p._id}`)}>
                <div style={s.cardTop}>
                  <div>
                    <div style={s.cardName}>{p.name}</div>
                    {p.targetCompany && <div style={s.cardCompany}>{p.targetCompany}</div>}
                  </div>
                  <span style={{ ...s.dealTag, ...dealColor(p.dealType) }}>{p.dealType}</span>
                </div>
                {p.description && <p style={s.cardDesc}>{p.description}</p>}
                <div style={s.cardStats}>
                  <span>📄 {p.documentCount} docs</span>
                  <span>🔍 {p.analysisCount} analyses</span>
                  <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                  <button style={s.delBtn} onClick={e => deleteProject(p._id, e)}>✕</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

const dealColor = (type) => ({
  acquisition: { background:"rgba(139,92,246,0.2)", color:"#a78bfa" },
  investment: { background:"rgba(34,197,94,0.2)", color:"#4ade80" },
  partnership: { background:"rgba(34,211,238,0.15)", color:"#22d3ee" },
  ipo: { background:"rgba(251,191,36,0.15)", color:"#fbbf24" },
  other: { background:"rgba(100,116,139,0.2)", color:"#94a3b8" },
}[type] || {});

const s = {
  page: { minHeight:"100vh", background:"var(--navy-950)" },
  header: { background:"var(--navy-900)", borderBottom:"1px solid rgba(34,211,238,0.12)", padding:"0 32px", height:60, display:"flex", alignItems:"center", justifyContent:"space-between" },
  logo: { fontFamily:"var(--font-mono)", fontSize:14, fontWeight:700, color:"var(--cyan-400)", letterSpacing:"0.06em" },
  headerRight: { display:"flex", alignItems:"center", gap:16 },
  userName: { fontSize:12, color:"var(--slate-400)", fontFamily:"var(--font-mono)" },
  logoutBtn: { background:"none", border:"1px solid rgba(255,255,255,0.1)", borderRadius:5, padding:"5px 12px", color:"var(--slate-400)", fontSize:11 },
  main: { maxWidth:1100, margin:"0 auto", padding:"36px 24px" },
  topRow: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:28 },
  title: { fontSize:26, fontWeight:700, color:"var(--white)", marginBottom:4 },
  subtitle: { fontSize:12, color:"var(--slate-400)", fontFamily:"var(--font-mono)" },
  createBtn: { background:"var(--cyan-500)", border:"none", borderRadius:7, padding:"10px 18px", color:"var(--navy-950)", fontWeight:700, fontSize:12, cursor:"pointer" },
  grid: { display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(300px, 1fr))", gap:14 },
  card: { background:"var(--navy-900)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:10, padding:20, cursor:"pointer", transition:"border-color 0.15s" },
  cardTop: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 },
  cardName: { fontSize:14, fontWeight:600, color:"var(--white)", marginBottom:2 },
  cardCompany: { fontSize:11, color:"var(--slate-400)", fontFamily:"var(--font-mono)" },
  cardDesc: { fontSize:12, color:"var(--slate-400)", marginBottom:12, lineHeight:1.5 },
  cardStats: { display:"flex", gap:14, fontSize:11, color:"var(--slate-600)", fontFamily:"var(--font-mono)", alignItems:"center" },
  dealTag: { fontSize:9, fontFamily:"var(--font-mono)", padding:"2px 8px", borderRadius:10, fontWeight:600, letterSpacing:"0.04em", flexShrink:0 },
  delBtn: { background:"none", border:"none", color:"var(--slate-600)", cursor:"pointer", marginLeft:"auto", fontSize:12 },
  empty: { textAlign:"center", padding:"80px 20px", color:"var(--slate-400)" },
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 },
  modal: { background:"var(--navy-900)", border:"1px solid rgba(34,211,238,0.15)", borderRadius:12, padding:32, width:"100%", maxWidth:440 },
  modalTitle: { fontSize:16, fontWeight:700, color:"var(--white)", marginBottom:20 },
  form: { display:"flex", flexDirection:"column", gap:12 },
  input: { background:"var(--navy-800)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:7, padding:"10px 13px", color:"var(--white)", fontSize:12, outline:"none" },
  cancelBtn: { flex:1, background:"none", border:"1px solid rgba(255,255,255,0.1)", borderRadius:7, padding:"10px", color:"var(--slate-300)", fontSize:12 },
};
