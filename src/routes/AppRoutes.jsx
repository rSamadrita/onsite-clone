import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Recovery from "../pages/Account/Recovery";
import Join from "../pages/Account/Join";
import Security from "../pages/Account/Security";
import AuthLayout from "../components/Layout/AuthLayout";
import { refreshSession } from "../redux/store";

import Layout from "../components/Layout/Layout";
import Login from "../pages/Login/Login";
import SignUp from "../pages/SignUp/SignUp";
import Dashboard from "../pages/Dashboard/Dashboard";
import BusinessCard from "../pages/BusinessCard/BusinessCard";
import ProjectOverview from "../pages/Project/ProjectOverview";
import RoleAccess from "../pages/RoleAccess/RoleAccess";
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import InviteFriends from "../pages/InviteFriends/InviteFriends";
import GiveFeedback from "../pages/GiveFeedback/GiveFeedback";
import Reports from "../pages/Reports/Reports";

const withLayout = (PageComponent) => (
  <ProtectedRoute>
    <Layout>
      <PageComponent />
    </Layout>
  </ProtectedRoute>
);

const AppRoutes = () => {
  const { isAuthenticated } = useSelector((state) => state.auth);

  const connection = useSelector((state) => state.connection);
  if (connection.status === "checking" || connection.status === "unavailable")
    return (
      <AuthLayout>
        <h2>
          {connection.status === "checking"
            ? "Checking your session…"
            : "Server unavailable"}
        </h2>
        {connection.error && (
          <p className="ws-error" role="alert">
            {connection.error}
          </p>
        )}
        {connection.status === "unavailable" && (
          <button
            className="ws-button"
            onClick={() => refreshSession({ force: true })}
          >
            Try again
          </button>
        )}
      </AuthLayout>
    );
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/signup"
        element={isAuthenticated ? <Navigate to="/" replace /> : <SignUp />}
      />

      <Route path="/verify" element={<Recovery key="verify" mode="verify" />} />
      <Route
        path="/reset-password"
        element={<Recovery key="reset" mode="reset" />}
      />
      <Route
        path="/forgot-password"
        element={<Recovery key="forgot" mode="forgot" />}
      />
      <Route
        path="/resend-verification"
        element={<Recovery key="resend" mode="resend" />}
      />
      <Route path="/join" element={<Join />} />
      {/* Protected Routes */}
      <Route path="/security" element={withLayout(Security)} />
      <Route path="/" element={withLayout(Dashboard)} />
      <Route path="/roles-access" element={withLayout(RoleAccess)} />
      <Route path="/business-card" element={withLayout(BusinessCard)} />
      <Route path="/invite-friends" element={withLayout(InviteFriends)} />
      <Route path="/give-feedback" element={withLayout(GiveFeedback)} />
      <Route path="/reports" element={withLayout(Reports)} />
      <Route path="/project/:id" element={withLayout(ProjectOverview)} />

      {/* Catch all - redirect to login or dashboard */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />}
      />
    </Routes>
  );
};

export default AppRoutes;
