
import { useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  LayoutDashboard
} from "lucide-react";

import DashboardNavigationContext from "../context/DashboardNavigationContext";

import "../styles/dashboard-back-button.css";

export default function DashboardBackButton() {
  const location = useLocation();
  const navigate = useNavigate();

  const navigation = useContext(DashboardNavigationContext);

  // Hide button on Dashboard
  if (location.pathname === "/") {
    return null;
  }

  function handleBackToDashboard() {
    if (navigation?.goBackToDashboard) {
      navigation.goBackToDashboard();
    } else {
      navigate("/");
    }
  }

  return (
    <button
      type="button"
      className="dashboard-back-button"
      onClick={handleBackToDashboard}
      aria-label="Back to Dashboard"
    >
      <ArrowLeft size={17} />

      <LayoutDashboard size={17} />

      <span>Back to Dashboard</span>
    </button>
  );
}
