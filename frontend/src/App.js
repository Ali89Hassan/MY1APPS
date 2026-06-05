import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import Login from "@/pages/Login";
import AuthCallback from "@/pages/AuthCallback";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Subscribers from "@/pages/Subscribers";
import Generators from "@/pages/Generators";
import Invoices from "@/pages/Invoices";
import Payments from "@/pages/Payments";
import Collection from "@/pages/Collection";
import Maintenance from "@/pages/Maintenance";
import Fuel from "@/pages/Fuel";
import Complaints from "@/pages/Complaints";
import Reports from "@/pages/Reports";
import AIAssistant from "@/pages/AIAssistant";

function AppRouter() {
  const location = useLocation();
  // Synchronously handle OAuth return BEFORE other routes
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/subscribers" element={<Subscribers />} />
        <Route path="/generators" element={<Generators />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/collection" element={<Collection />} />
        <Route path="/maintenance" element={<Maintenance />} />
        <Route path="/fuel" element={<Fuel />} />
        <Route path="/complaints" element={<Complaints />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/ai" element={<AIAssistant />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
          <Toaster richColors position="top-center" dir="rtl" />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
