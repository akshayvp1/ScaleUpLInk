import { Navigate, Route, Routes } from "react-router-dom";

/**
 * Legacy "/mainpage/dashboard/*" URLs. The app now lives at top-level paths
 * ("/home", "/events", …); keep old links and bookmarks working.
 */
const DashboardRouter = () => (
  <Routes>
    <Route path="dashboard/events" element={<Navigate to="/events" replace />} />
    <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes>
);

export default DashboardRouter;
