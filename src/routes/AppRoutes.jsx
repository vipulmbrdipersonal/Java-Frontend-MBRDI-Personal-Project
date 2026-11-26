
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ProtectedRoute from "../components/ProtectedRoute";
import AppLayout from "../components/AppLayout";

import LoginPage from "../pages/LoginPage";
import SignupPage from "../pages/SignupPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";

import DashboardPage from "../pages/DashboardPage";
import VehiclesPage from "../pages/VehiclesPage";
import VehicleDetailsPage from "../pages/VehicleDetailsPage";
import CatalogPage from "../pages/CatalogPage";
import CatalogVehicleDetailsPage from "../pages/CatalogVehicleDetailsPage";
import PurchasesPage from "../pages/PurchasesPage";
import TelemetryPage from "../pages/TelemetryPage";
import VehicleHealthPage from "../pages/VehicleHealthPage";
import NotificationsPage from "../pages/NotificationsPage";
import SettingsPage from "../pages/SettingsPage";
import AboutPage from "../pages/AboutPage";
import NotFoundPage from "../pages/NotFoundPage";

export default function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* LOGIN */}
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />
        }
      />

      {/* SIGNUP */}
      <Route
        path="/signup"
        element={
          isAuthenticated ? <Navigate to="/" replace /> : <SignupPage />
        }
      />

      {/* FORGOT PASSWORD */}
      <Route
        path="/forgot-password"
        element={
          isAuthenticated ? (
            <Navigate to="/" replace />
          ) : (
            <ForgotPasswordPage />
          )
        }
      />

      {/* RESET PASSWORD */}
      <Route
        path="/reset-password"
        element={
          isAuthenticated ? (
            <Navigate to="/" replace />
          ) : (
            <ResetPasswordPage />
          )
        }
      />

      {/* PROTECTED APPLICATION ROUTES */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />

          {/* REGISTERED VEHICLES */}
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route
            path="/vehicles/:vehicleId"
            element={<VehicleDetailsPage />}
          />

          {/* VEHICLE CATALOGUE AND PURCHASE */}
          <Route path="/catalog" element={<CatalogPage />} />
          <Route
            path="/catalog/:modelId"
            element={<CatalogVehicleDetailsPage />}
          />

          {/* OTHER APPLICATION PAGES */}
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/telemetry" element={<TelemetryPage />} />
          <Route path="/health" element={<VehicleHealthPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Route>
      </Route>

      {/* NOT FOUND */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
