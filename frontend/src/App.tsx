// App.tsx
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import UserRoutes from "./routes/entrepreneurRoutes";
import InvestorRoutes from "./routes/investorRoutes";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import CommonRoutes from "./routes/commonRoutes";
import DashboardRouter from "./routes/dashboardRoutes";
import AdminDashboardRouter from "./routes/adminDashboardRoutes";
import AdminRouter from "./routes/adminRoutes";
import { ThemeProvider } from "./components/theme-provider";
import { setupPushNotifications } from "./services/notification/pushClient";
import NotificationToastContainer from "./components/basics/NotificationToastContainer";
import NotificationSoundListener from "./components/basics/NotificationSoundListener";
import CallProvider from "./components/call/CallProvider";
import { RootState } from "./redux/app/store";
import { UpgradeDialog } from "./components/subscription/UpgradeDialog";
import { PlatformSettingsProvider } from "./context/PlatformSettingsContext";

function App() {
  // Keyed on the signed-in user, not the access token: tokens refresh every
  // few minutes and re-running setup would stack duplicate push listeners.
  const userId = useSelector((state: RootState) => {
    const user = state.auth.user as { _id?: string; id?: string } | null;
    return state.auth.token ? user?._id ?? user?.id ?? null : null;
  });

  useEffect(() => {
    if (userId) {
      void setupPushNotifications();
    }
  }, [userId]);

  return (
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <PlatformSettingsProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--card)",
              color: "var(--card-foreground)",
              border: "1px solid var(--border)",
              borderRadius: "0.75rem",
              fontSize: "0.875rem",
              boxShadow: "0 8px 24px -12px rgb(0 0 0 / 0.25)",
            },
            success: {
              iconTheme: { primary: "var(--success)", secondary: "var(--card)" },
            },
            error: {
              iconTheme: { primary: "var(--destructive)", secondary: "var(--card)" },
            },
          }}
        />
        <NotificationToastContainer />
        <NotificationSoundListener />
        <UpgradeDialog />
        <CallProvider>
          <Routes>
            <Route path="/entrepreneur/*" element={<UserRoutes />} />
            <Route path="/investor/*" element={<InvestorRoutes />} />
            <Route path="/mainpage/*" element={<DashboardRouter />} />
            <Route path="/*" element={<CommonRoutes />} />
            <Route path="/dashboard/*" element={<AdminDashboardRouter />} />
            <Route path="/admin/*" element={<AdminRouter />} />
          </Routes>
        </CallProvider>
      </BrowserRouter>
      </PlatformSettingsProvider>
    </ThemeProvider>
  );
}

export default App;