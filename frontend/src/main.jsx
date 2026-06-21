import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#0f2044", color: "#f8fafc", border: "1px solid rgba(34,211,238,0.2)" },
          duration: 3000,
        }}
      />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
