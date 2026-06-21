import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../utils/api.js";

const ANALYSIS_MODES = [
  { id: "full", label: "Full DD Report", icon: "🔍" },
  { id: "risk", label: "Risk Assessment", icon: "⚠️" },
  { id: "growth", label: "Growth Signals", icon: "📈" },
  { id: "exec", label: "Exec Summary", icon: "📝" },
  { id: "financial", label: "Financial Health", icon: "💹" },
  { id: "competitive", label: "Competitive Moat", icon: "🏰" },
];

const PRESETS = [
  "Top 3 risk factors?", "Revenue growth trend?", "Red flags in financials?",
  "What's the competitive moat?", "Management risks?", "YoY margin comparison?",
];

const DOC_ICON = { "10k":"📋", financial:"💰", investor:"📊", market:"🌐", custom:"📄" };
const DOC_COLOR = { "10k":"rgba(139,92,246,0.2)", financial:"rgba(34,197,94,0.2)", investor:"rgba(251,191,36,0.15)", market:"rgba(34,211,238,0.15)", custom:"rgba(248,113,113,0.15)" };
const DOC_TEXT = { "10k":"#a78bfa", financial:"#4ade80", investor:"#fbbf24", market:"#22d3ee", custom:"#f87171" };

export default function ProjectPage({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [docs, setDocs] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [mode, setMode] = useState("full");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);
  const outputRef = useRef(null);

  // Load project data
  useEffect(() => {
    const loadAll = async () => {
      try {
        const [projRes, docsRes, analysesRes] = await Promise.all([
          api.get(`/projects/${id}`),
          api.get(`/documents/${id}`),
          api.get(`/analysis/${id}`),
        ]);
        setProject(projRes.data.data);
        setDocs(docsRes.data.data);
        setAnalyses(analysesRes.data.data);
      } catch {
        toast.error("Failed to load project");
        navigate("/");
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [id, navigate]);

  // Upload file
  const handleUpload = useCallback(async (files) => {
    if (!files?.length) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await api.post(`/documents/upload/${id}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setDocs(p => [res.data.data, ...p]);
        toast.success(`${file.name} uploaded — extracting text…`);
      } catch (err) {
        toast.error(err.response?.data?.message || `Failed to upload ${file.name}`);
      }
    }
    setUploading(false);
  }, [id]);

  // Delete document
  const deleteDoc = async (docId, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/documents/${docId}`);
      setDocs(p => p.filter(d => d._id !== docId));
      setSelectedDocs(p => p.filter(id => id !== docId));
      toast.success("Document removed");
    } catch {
      toast.error("Delete failed");
    }
  };

  // Toggle doc selection
  const toggleDoc = (docId) => {
    setSelectedDocs(p => p.includes(docId) ? p.filter(id => id !== docId) : [...p, docId]);
  };

  // Poll for extraction status
  useEffect(() => {
    const pending = docs.filter(d => d.extractionStatus === "processing");
    if (!pending.length) return;
    const interval = setInterval(async () => {
      const res = await api.get(`/documents/${id}`);
      setDocs(res.data.data);
    }, 3000);
    return () => clearInterval(interval);
  }, [docs, id]);

  // Run analysis
  const runAnalysis = async () => {
    if (!selectedDocs.length) return toast.error("Select at least one document");
    const notReady = docs.filter(d => selectedDocs.includes(d._id) && d.extractionStatus !== "done");
    if (notReady.length) return toast.error(`${notReady.length} doc(s) still processing`);

    setRunning(true);
    try {
      const res = await api.post("/analysis/run", {
        projectId: id,
        documentIds: selectedDocs,
        mode,
        query: query.trim() || undefined,
      });
      setAnalyses(p => [res.data.data, ...p]);
      setQuery("");
      toast.success("Analysis complete");
      setTimeout(() => outputRef.current?.scrollTo({ top: 0, behavior: "smooth" }), 100);
    } catch (err) {
      toast.error(err.response?.data?.message || "Analysis failed");
    } finally {
      setRunning(false);
    }
  };

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"var(--cyan-400)", fontFamily:"var(--font-mono)", fontSize:12 }}>
      Loading project…
    </div>
  );

  return (
    <div style={s.page}>
      {/* Header */}
      <header style={s.header}>
        <div style={{ display:"flex", alignItems:"center", gap:16 }}>
          <button style={s.backBtn} onClick={() => navigate("/")}>← Back</button>
          <div>
            <div style={s.logo}>DD·COPILOT</div>
            <div style={s.projName}>{project?.name}</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          {project?.targetCompany && <span style={s.targetBadge}>{project.targetCompany}</span>}
          <span style={s.statBadge}>{docs.length} docs · {analyses.length} analyses</span>
          <button style={s.logoutBtn} onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <div style={s.layout}>
        {/* Sidebar */}
        <aside style={s.sidebar}>
          {/* Upload */}
          <div style={s.sideSection}>
            <div style={s.sideLabel}>Document Vault</div>
            <div
              style={{ ...s.dropZone, ...(dragOver ? s.dropZoneActive : {}) }}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.xlsx,.csv,.txt" style={{ display:"none" }}
                onChange={e => handleUpload(e.target.files)} />
              <div style={{ fontSize:22, marginBottom:6 }}>⬆️</div>
              <div style={{ fontSize:11, color:"var(--slate-300)" }}>
                {uploading ? "Uploading…" : <span>Drop files or <span style={{ color:"var(--cyan-400)" }}>browse</span></span>}
              </div>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:9, color:"var(--slate-600)", marginTop:4 }}>PDF · DOCX · XLSX · CSV</div>
            </div>
          </div>

          {/* Doc list */}
          <div style={s.docList}>
            {docs.length === 0 ? (
              <div style={s.empty}>Upload documents to begin</div>
            ) : docs.map(doc => (
              <div key={doc._id} style={{ ...s.docItem, ...(selectedDocs.includes(doc._id) ? s.docItemActive : {}) }}
                onClick={() => toggleDoc(doc._id)}>
                <div style={{ display:"flex", alignItems:"center", gap:8, flex:1, minWidth:0 }}>
                  <span style={{ fontSize:15 }}>{DOC_ICON[doc.fileType] || "📄"}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={s.docName}>{doc.originalName}</div>
                    <div style={s.docMeta}>
                      {(doc.fileSize/1024/1024).toFixed(1)}MB
                      {doc.pageCount ? ` · ${doc.pageCount}p` : ""}
                      {" · "}
                      <span style={{ color: doc.extractionStatus==="done" ? "var(--green-400)" : doc.extractionStatus==="failed" ? "var(--red-400)" : "var(--amber-400)" }}>
                        {doc.extractionStatus}
                      </span>
                    </div>
                  </div>
                </div>
                <span style={{ fontSize:9, fontFamily:"var(--font-mono)", padding:"2px 5px", borderRadius:3, background: DOC_COLOR[doc.fileType], color: DOC_TEXT[doc.fileType] }}>
                  {doc.fileType}
                </span>
                <button style={s.delDocBtn} onClick={e => deleteDoc(doc._id, e)}>✕</button>
              </div>
            ))}
          </div>

          {/* Mode selector */}
          <div style={{ padding:"10px", borderTop:"1px solid rgba(255,255,255,0.05)" }}>
            <div style={s.sideLabel}>Analysis Mode</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
              {ANALYSIS_MODES.map(m => (
                <button key={m.id} style={{ ...s.modeBtn, ...(mode===m.id ? s.modeBtnActive : {}) }} onClick={() => setMode(m.id)}>
                  {m.icon} {m.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main output */}
        <div style={s.rightPanel}>
          <div style={s.outputArea} ref={outputRef}>
            {analyses.length === 0 && !running ? (
              <div style={s.welcome}>
                <div style={s.welcomeBadge}>RAG · FINANCIAL ANALYSIS · DEAL-ROOM READY</div>
                <h1 style={s.welcomeTitle}>Due Diligence,<br /><span style={{ color:"var(--cyan-400)" }}>accelerated.</span></h1>
                <p style={s.welcomeSub}>Select documents from the vault → pick an analysis mode → run.</p>
                <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--slate-600)", border:"1px dashed rgba(255,255,255,0.08)", padding:"8px 18px", borderRadius:5 }}>
                  {selectedDocs.length > 0 ? `${selectedDocs.length} doc(s) selected → ready to run` : "Select documents to begin analysis"}
                </div>
              </div>
            ) : (
              <>
                {running && <SkeletonBlock />}
                {analyses.map(a => <AnalysisCard key={a.id || a.analysisId} data={a} />)}
              </>
            )}
          </div>

          {/* Input bar */}
          <div style={s.inputBar}>
            <div style={s.presets}>
              {PRESETS.map((p, i) => (
                <button key={i} style={s.preset} onClick={() => setQuery(p)}>{p}</button>
              ))}
            </div>
            <div style={{ display:"flex", gap:8, alignItems:"flex-end" }}>
              <textarea
                style={s.queryInput}
                placeholder={`Ask anything, or run ${ANALYSIS_MODES.find(m=>m.id===mode)?.label} with no query…`}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => { if(e.key==="Enter" && !e.shiftKey) { e.preventDefault(); runAnalysis(); } }}
                rows={1}
              />
              <button style={{ ...s.runBtn, opacity: running ? 0.5 : 1 }} onClick={runAnalysis} disabled={running}>
                {running ? "⟳ Running…" : "▶ Run Analysis"}
              </button>
            </div>
            <div style={s.statusBar}>
              <div style={{ ...s.statusDot, background: running ? "var(--amber-400)" : "var(--green-400)" }} />
              <span>{running ? `Running ${mode} analysis…` : `${selectedDocs.length} docs selected · ${mode} mode · Enter to run`}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function SkeletonBlock() {
  return (
    <div style={{ marginBottom:24 }}>
      <div style={{ display:"flex", gap:8, marginBottom:12 }}>
        <span style={{ fontFamily:"var(--font-mono)", fontSize:10, background:"rgba(34,211,238,0.15)", color:"var(--cyan-400)", padding:"3px 9px", borderRadius:4 }}>AI COPILOT</span>
        <span style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--slate-600)" }}>Analyzing…</span>
      </div>
      <div style={{ background:"var(--navy-900)", border:"1px solid rgba(34,211,238,0.15)", borderLeft:"3px solid var(--cyan-400)", borderRadius:8, padding:16 }}>
        {[60,85,45].map((w,i) => <div key={i} style={{ height:13, borderRadius:3, marginBottom:8, width:`${w}%`, background:"linear-gradient(90deg,#0f2044 25%,#1a3260 50%,#0f2044 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />)}
        <div style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--slate-500)", marginTop:10 }}>
          Processing documents<span style={{ display:"inline-block", width:2, height:13, background:"var(--cyan-400)", marginLeft:3, animation:"blink 1s step-end infinite", verticalAlign:"middle" }} />
        </div>
      </div>
      <style>{`@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}} @keyframes blink{50%{opacity:0}}`}</style>
    </div>
  );
}

function AnalysisCard({ data }) {
  const result = data.result;
  if (!result) return null;

  const sectionBorder = { risk:"var(--red-400)", opportunity:"var(--green-400)", summary:"var(--cyan-400)", financial:"var(--amber-400)" };
  const sectionIcon = { risk:"⚠️", opportunity:"📈", financial:"💹", summary:"📋" };
  const bulletColor = { risk:"var(--red-400)", opportunity:"var(--green-400)", summary:"var(--cyan-400)", financial:"var(--amber-400)" };

  return (
    <div style={{ marginBottom:28, animation:"fadeIn 0.3s ease" }}>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
        <span style={{ fontFamily:"var(--font-mono)", fontSize:10, background:"rgba(34,211,238,0.15)", color:"var(--cyan-400)", border:"1px solid rgba(34,211,238,0.2)", padding:"3px 9px", borderRadius:4, fontWeight:600 }}>AI COPILOT</span>
        <span style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--slate-600)" }}>
          {new Date(data.createdAt || Date.now()).toLocaleTimeString()} · {(data.mode||"full").toUpperCase()} · {data.documentCount || "?"} doc(s)
          {data.durationMs && ` · ${(data.durationMs/1000).toFixed(1)}s`}
        </span>
      </div>
      <div style={{ fontFamily:"var(--font-mono)", fontSize:10, color:"var(--slate-500)", marginBottom:14, padding:"6px 10px", background:"rgba(255,255,255,0.02)", borderLeft:"2px solid var(--slate-600)", borderRadius:"0 4px 4px 0" }}>
        &gt; {data.query}
      </div>

      {/* Score card */}
      {result.scoreCard?.length > 0 && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:12 }}>
          {result.scoreCard.slice(0,3).map((s,i) => (
            <div key={i} style={{ background:"rgba(255,255,255,0.03)", borderRadius:6, padding:"10px", textAlign:"center" }}>
              <div style={{ fontFamily:"var(--font-mono)", fontSize:20, fontWeight:700, marginBottom:2, color: s.color==="red"?"var(--red-400)":s.color==="green"?"var(--green-400)":s.color==="amber"?"var(--amber-400)":"var(--cyan-400)" }}>{s.value}</div>
              <div style={{ fontSize:9, color:"var(--slate-400)", textTransform:"uppercase", letterSpacing:"0.08em" }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {result.summary && (
        <div style={{ background:"var(--navy-900)", border:"1px solid rgba(255,255,255,0.06)", borderLeft:"3px solid var(--cyan-400)", borderRadius:8, padding:16, marginBottom:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:10 }}>
            <span>💡</span>
            <span style={{ fontFamily:"var(--font-mono)", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.07em" }}>SUMMARY</span>
            {result.confidence && <span style={{ marginLeft:"auto", fontFamily:"var(--font-mono)", fontSize:9, background:"rgba(74,222,128,0.2)", color:"var(--green-400)", padding:"2px 7px", borderRadius:10 }}>{result.confidence}% CONFIDENCE</span>}
          </div>
          <p style={{ fontSize:12, color:"var(--slate-200)", lineHeight:1.7 }}>{result.summary}</p>
        </div>
      )}

      {/* Sections */}
      {result.sections?.map((sec, idx) => (
        <div key={idx} style={{ background:"var(--navy-900)", border:"1px solid rgba(255,255,255,0.06)", borderLeft:`3px solid ${sectionBorder[sec.type]||"var(--cyan-400)"}`, borderRadius:8, padding:16, marginBottom:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:12 }}>
            <span style={{ fontSize:14 }}>{sectionIcon[sec.type]||"📋"}</span>
            <span style={{ fontFamily:"var(--font-mono)", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.07em" }}>{sec.title}</span>
            {sec.severity && (
              <span style={{ marginLeft:"auto", fontFamily:"var(--font-mono)", fontSize:9, padding:"2px 7px", borderRadius:10, fontWeight:600,
                background: sec.severity==="high"?"rgba(248,113,113,0.2)":sec.severity==="medium"?"rgba(251,191,36,0.2)":"rgba(74,222,128,0.2)",
                color: sec.severity==="high"?"var(--red-400)":sec.severity==="medium"?"var(--amber-400)":"var(--green-400)" }}>
                {sec.severity.toUpperCase()}
              </span>
            )}
          </div>
          {sec.items?.map((item, ii) => (
            <div key={ii} style={{ paddingTop:10, paddingBottom:10, borderBottom: ii < sec.items.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
              <div style={{ display:"flex", alignItems:"flex-start", gap:8, marginBottom:3 }}>
                <div style={{ width:6, height:6, borderRadius:"50%", background:bulletColor[sec.type]||"var(--cyan-400)", flexShrink:0, marginTop:6 }} />
                <span style={{ fontSize:12, color:"var(--slate-200)", lineHeight:1.6 }}>{item.text}</span>
              </div>
              {item.source && (
                <div style={{ fontFamily:"var(--font-mono)", fontSize:9, color:"var(--slate-600)", marginLeft:14 }}>
                  SOURCE: <span style={{ color:"var(--cyan-400)", opacity:0.7 }}>{item.source}</span>
                  {item.page ? ` · p.${item.page}` : ""}
                  {item.severity ? ` · ${item.severity.toUpperCase()}` : ""}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      {result.processingNote && (
        <div style={{ fontFamily:"var(--font-mono)", fontSize:9, color:"var(--slate-600)", marginTop:6 }}>⚡ {result.processingNote}</div>
      )}
    </div>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────
const s = {
  page: { display:"flex", flexDirection:"column", height:"100vh", overflow:"hidden" },
  header: { background:"var(--navy-900)", borderBottom:"1px solid rgba(34,211,238,0.12)", padding:"0 24px", height:56, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 },
  logo: { fontFamily:"var(--font-mono)", fontSize:13, fontWeight:700, color:"var(--cyan-400)", letterSpacing:"0.06em" },
  projName: { fontSize:11, color:"var(--slate-400)", fontFamily:"var(--font-mono)" },
  backBtn: { background:"none", border:"1px solid rgba(255,255,255,0.08)", borderRadius:5, padding:"5px 10px", color:"var(--slate-300)", fontSize:11, cursor:"pointer" },
  targetBadge: { fontFamily:"var(--font-mono)", fontSize:10, background:"rgba(34,211,238,0.1)", color:"var(--cyan-400)", padding:"3px 10px", borderRadius:4 },
  statBadge: { fontFamily:"var(--font-mono)", fontSize:10, color:"var(--slate-600)" },
  logoutBtn: { background:"none", border:"1px solid rgba(255,255,255,0.08)", borderRadius:5, padding:"5px 10px", color:"var(--slate-400)", fontSize:11, cursor:"pointer" },
  layout: { flex:1, display:"grid", gridTemplateColumns:"300px 1fr", overflow:"hidden" },
  sidebar: { background:"var(--navy-900)", borderRight:"1px solid rgba(255,255,255,0.06)", display:"flex", flexDirection:"column", overflow:"hidden" },
  sideSection: { padding:"14px 14px 10px", borderBottom:"1px solid rgba(255,255,255,0.05)", flexShrink:0 },
  sideLabel: { fontFamily:"var(--font-mono)", fontSize:10, letterSpacing:"0.12em", color:"var(--slate-400)", textTransform:"uppercase", marginBottom:10 },
  dropZone: { border:"1px dashed rgba(34,211,238,0.3)", borderRadius:8, padding:"16px", textAlign:"center", cursor:"pointer", background:"rgba(34,211,238,0.03)", transition:"all 0.2s" },
  dropZoneActive: { borderColor:"var(--cyan-400)", background:"rgba(34,211,238,0.07)" },
  docList: { flex:1, overflowY:"auto", padding:10 },
  docItem: { display:"flex", alignItems:"center", gap:7, padding:"9px 10px", borderRadius:6, marginBottom:4, background:"var(--navy-800)", border:"1px solid rgba(255,255,255,0.04)", cursor:"pointer", transition:"all 0.15s", position:"relative" },
  docItemActive: { borderColor:"var(--cyan-400)", background:"rgba(34,211,238,0.07)" },
  docName: { fontSize:11, fontWeight:500, color:"var(--white)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", marginBottom:2 },
  docMeta: { fontFamily:"var(--font-mono)", fontSize:9, color:"var(--slate-400)" },
  delDocBtn: { background:"none", border:"none", color:"var(--slate-600)", cursor:"pointer", fontSize:11, padding:"2px 4px", flexShrink:0 },
  modeBtn: { padding:"7px 8px", borderRadius:5, border:"1px solid rgba(255,255,255,0.07)", background:"var(--navy-800)", color:"var(--slate-300)", fontSize:10, cursor:"pointer", display:"flex", alignItems:"center", gap:5, fontFamily:"var(--font-sans)" },
  modeBtnActive: { borderColor:"var(--cyan-400)", background:"rgba(34,211,238,0.1)", color:"var(--cyan-400)" },
  empty: { textAlign:"center", padding:"32px 16px", color:"var(--slate-600)", fontSize:11 },
  rightPanel: { display:"flex", flexDirection:"column", overflow:"hidden" },
  outputArea: { flex:1, overflowY:"auto", padding:"20px 28px" },
  welcome: { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", textAlign:"center", padding:32 },
  welcomeBadge: { fontFamily:"var(--font-mono)", fontSize:9, letterSpacing:"0.15em", color:"var(--cyan-400)", background:"rgba(34,211,238,0.1)", border:"1px solid rgba(34,211,238,0.2)", padding:"4px 14px", borderRadius:20, marginBottom:20, textTransform:"uppercase" },
  welcomeTitle: { fontSize:32, fontWeight:700, lineHeight:1.2, color:"var(--white)", marginBottom:10, letterSpacing:"-0.02em" },
  welcomeSub: { fontSize:13, color:"var(--slate-400)", maxWidth:400, lineHeight:1.65, marginBottom:24, fontWeight:300 },
  inputBar: { borderTop:"1px solid rgba(255,255,255,0.06)", background:"var(--navy-900)", padding:"12px 20px", flexShrink:0 },
  presets: { display:"flex", gap:6, marginBottom:10, flexWrap:"wrap" },
  preset: { fontFamily:"var(--font-mono)", fontSize:9, padding:"3px 9px", borderRadius:4, border:"1px solid rgba(255,255,255,0.07)", background:"transparent", color:"var(--slate-400)", cursor:"pointer" },
  queryInput: { flex:1, background:"var(--navy-800)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:7, padding:"10px 14px", color:"var(--white)", fontSize:12, resize:"none", outline:"none", minHeight:40, maxHeight:100, lineHeight:1.5 },
  runBtn: { background:"var(--cyan-500)", border:"none", borderRadius:7, padding:"10px 18px", color:"var(--navy-950)", fontWeight:700, fontSize:12, cursor:"pointer", height:40, whiteSpace:"nowrap" },
  statusBar: { display:"flex", alignItems:"center", gap:6, marginTop:7, fontFamily:"var(--font-mono)", fontSize:9, color:"var(--slate-600)" },
  statusDot: { width:5, height:5, borderRadius:"50%" },
};
