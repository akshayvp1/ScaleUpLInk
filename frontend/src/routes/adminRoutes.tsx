import { Navigate, Route, Routes } from "react-router-dom";

import Signin from "../pages/adminAuth/signin";
import { useAppSelector } from "../redux/hooks";

export const ADMIN_HOME = "/dashboard/admin-dashboard/home";

/** Sends signed-in admins straight to the console, everyone else to the admin sign-in. */
function AdminEntry() {
  const auth = useAppSelector((state) => state.auth);
  const isAdmin = auth.isAuthenticated && auth.user?.role === "admin";
  return <Navigate to={isAdmin ? ADMIN_HOME : "/admin/signin"} replace />;
}

function AdminSignin() {
  const auth = useAppSelector((state) => state.auth);
  if (auth.isAuthenticated && auth.user?.role === "admin") return <Navigate to={ADMIN_HOME} replace />;
  return <Signin />;
}

/**
 * Admin entry points. Any of these work:
 * /admin, /admin/login, /admin/signin (and /dashboard for a signed-in admin).
 */
export default function AdminRouter() {
  return (
    <Routes>
      <Route index element={<AdminEntry />} />
      <Route path="signin" element={<AdminSignin />} />
      <Route path="login" element={<Navigate to="/admin/signin" replace />} />
      <Route path="*" element={<AdminEntry />} />
    </Routes>
  );
}
