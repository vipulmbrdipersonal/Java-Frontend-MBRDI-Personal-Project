
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import DashboardBackButton from "./DashboardBackButton";

import {
  DashboardNavigationProvider
} from "../context/DashboardNavigationContext";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function requestLogoutConfirmation() {
    window.dispatchEvent(
      new Event("mercedes:confirm-logout")
    );
  }

  return (
    <DashboardNavigationProvider>
      <div className="app-shell">

        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="app-main">

          <Topbar
            onMenu={() => setSidebarOpen(true)}
          />

          <main className="page-content">

            <DashboardBackButton />

            <Outlet />

          </main>

          <footer className="app-footer">

            <span>
              Mercedes-Benz Vehicle Intelligence
            </span>

            <button
              type="button"
              onClick={requestLogoutConfirmation}
            >
              Sign out
            </button>

          </footer>

        </div>
      </div>
    </DashboardNavigationProvider>
  );
}
