import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "../components/layouts/AdminLayout";
import AdminHome from "../pages/admin/home";
import UserManagement from "../pages/admin/userMangement";
import EventManagement from "../pages/admin/eventManagement";
import PostManagement from "../pages/admin/postManagement";
import StoryManagement from "../pages/admin/storyManagement";
import SubscriptionManagement from "../pages/admin/subscriptionManagement";
import PlanManagement from "../pages/admin/planManagement";
import AdminSettings from "../pages/admin/settings";
import ProtectedRoute from "./protectedRoute";

const AdminDashboardRouter = () => (
  <Routes>
    <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
      <Route path="/admin-dashboard" element={<AdminLayout />}>
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<AdminHome />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="events" element={<EventManagement />} />
        <Route path="posts" element={<PostManagement />} />
        <Route path="stories" element={<StoryManagement />} />
        <Route path="subscriptions" element={<SubscriptionManagement />} />
        <Route path="plans" element={<PlanManagement />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="home" replace />} />
      </Route>
      <Route index element={<Navigate to="admin-dashboard/home" replace />} />
    </Route>
  </Routes>
);

export default AdminDashboardRouter;
