import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SettingsProvider } from "./lib/SettingsContext";
import { Toaster } from "./components/ui/sonner";
import Sidebar from "./components/Sidebar";
import Workspace from "./pages/Workspace";
import History from "./pages/History";
import Templates from "./pages/Templates";
import SettingsPage from "./pages/SettingsPage";

function AppLayout({ children }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--app-bg)]" data-testid="app-shell">
      <Sidebar />
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <main className="flex-1 flex overflow-hidden">{children}</main>
        <footer
          className="border-t border-slate-100 bg-white py-2.5 text-center text-[11px] text-slate-400"
          data-testid="app-footer"
        >
          Dokutrace Maker | copyright: bangjamz, 2026
        </footer>
      </div>
    </div>
  );
}

function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Workspace />} />
            <Route path="/history" element={<History />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AppLayout>
        <Toaster position="top-right" />
      </BrowserRouter>
    </SettingsProvider>
  );
}

export default App;
