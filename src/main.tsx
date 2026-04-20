import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "sonner";
import App from "./App";
import { ThemeProvider } from "./components/theme-provider";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider storageKey="pulseplan-theme-v2">
      <App />
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  </React.StrictMode>,
);
