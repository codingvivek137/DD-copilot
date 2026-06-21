import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth.js";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";

const ProtectedRoute = ({ children, user, loading }) => {
  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"var(--cyan-400)", fontFamily:"var(--font-mono)", fontSize:13 }}>
      Initializing DD·COPILOT…
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
};

export default function App() {
  const { user, loading, login, register, logout } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage onLogin={login} />} />
      <Route path="/register" element={user ? <Navigate to="/" /> : <RegisterPage onRegister={register} />} />
      <Route path="/" element={
        <ProtectedRoute user={user} loading={loading}>
          <DashboardPage user={user} onLogout={logout} />
        </ProtectedRoute>
      } />
      <Route path="/project/:id" element={
        <ProtectedRoute user={user} loading={loading}>
          <ProjectPage user={user} onLogout={logout} />
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
