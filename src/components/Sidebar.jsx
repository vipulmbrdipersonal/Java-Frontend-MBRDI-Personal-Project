
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Bell,
  CarFront,
  ChartNoAxesCombined,
  CircleGauge,
  ClipboardList,
  LayoutDashboard,
  ShoppingBag,
  Settings,
  Menu,
  PanelLeftClose,
  GripVertical,
} from "lucide-react";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/vehicles", label: "My Vehicles", icon: CarFront },
  { to: "/catalog", label: "Vehicle Catalogue", icon: ClipboardList },
  { to: "/purchases", label: "Purchases", icon: ShoppingBag },
  { to: "/telemetry", label: "Live Telemetry", icon: Activity },
  { to: "/health", label: "Vehicle Health", icon: CircleGauge },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

const MIN_WIDTH = 220;
const MAX_WIDTH = 380;
const DEFAULT_WIDTH = 275;
const COLLAPSED_WIDTH = 76;

export default function Sidebar({ open, onClose }) {
  const [expanded, setExpanded] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = useState(false);

  // Keep the main application content synchronized with sidebar width.
  useEffect(() => {
    const currentWidth = expanded ? sidebarWidth : COLLAPSED_WIDTH;

    document.documentElement.style.setProperty(
      "--sidebar-current-width",
      `${currentWidth}px`
    );

    return () => {
      document.documentElement.style.removeProperty(
        "--sidebar-current-width"
      );
    };
  }, [expanded, sidebarWidth]);

  const handleToggle = () => {
    setExpanded((previous) => !previous);
  };

  const handleNavigation = () => {
    if (onClose) onClose();
  };

  const handleResize = (event) => {
    if (!resizing) return;

    const nextWidth = Math.min(
      MAX_WIDTH,
      Math.max(MIN_WIDTH, event.clientX)
    );

    setSidebarWidth(nextWidth);
  };

  const startResize = (event) => {
    if (window.innerWidth <= 850 || !expanded) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  };

  const stopResize = (event) => {
    setResizing(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleResizeKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();

    const step = event.shiftKey ? 25 : 10;

    setSidebarWidth((previous) => {
      const next =
        event.key === "ArrowRight"
          ? previous + step
          : previous - step;

      return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, next));
    });
  };

  return (
    <>
      {open && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${
          expanded ? "sidebar-expanded" : "sidebar-collapsed"
        } ${open ? "sidebar-open" : ""} ${
          resizing ? "sidebar-resizing" : ""
        }`}
      >
        {/* MERCEDES-BENZ BRAND */}
        <div className="sidebar-brand">
          <div className="sidebar-logo-wrap">
            <img
              src="/assets/images/mercedes-logo.svg"
              alt="Mercedes-Benz"
            />
          </div>

          {expanded && (
            <div className="sidebar-brand-text">
              <strong>Mercedes-Benz</strong>
              <span>VEHICLE INTELLIGENCE</span>
            </div>
          )}
        </div>

        {/* PREMIUM HAMBURGER */}
        <div className="sidebar-toggle-container">
          <button
            type="button"
            className="sidebar-toggle"
            onClick={handleToggle}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
          >
            <Menu
              size={22}
              strokeWidth={1.7}
              className={`sidebar-menu-icon ${
                expanded ? "sidebar-menu-icon-active" : ""
              }`}
            />

            {expanded && (
              <span className="sidebar-toggle-label">
                COLLAPSE MENU
              </span>
            )}
          </button>
        </div>

        {/* NAVIGATION */}
        <div className="sidebar-navigation-area">
          <div className="sidebar-section-label">
            <span>MAIN MENU</span>
            <span className="sidebar-section-line" />
          </div>

          <nav className="sidebar-nav">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={handleNavigation}
                title={!expanded ? label : undefined}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <span className="sidebar-link-icon">
                  <Icon size={19} strokeWidth={1.7} />
                </span>

                <span className="sidebar-link-label">{label}</span>

                <span className="sidebar-active-indicator" />
              </NavLink>
            ))}
          </nav>
        </div>

        {/* SETTINGS */}
        <div className="sidebar-settings">
          <NavLink
            to="/settings"
            onClick={handleNavigation}
            title={!expanded ? "Settings" : undefined}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-link-icon">
              <Settings size={19} strokeWidth={1.7} />
            </span>

            <span className="sidebar-link-label">Settings</span>

            <span className="sidebar-active-indicator" />
          </NavLink>
        </div>

        {/* FOOTER */}
        <div className="sidebar-footer">
          <div className="sidebar-footer-icon">
            <ChartNoAxesCombined size={17} />
          </div>

          {expanded && (
            <div className="sidebar-footer-text">
              <strong>CONNECTED</strong>
              <span>Vehicle intelligence platform</span>
            </div>
          )}
        </div>

        {/* DESKTOP RESIZE HANDLE */}
        {expanded && (
          <div
            className="sidebar-resize-handle"
            role="separator"
            aria-label="Resize sidebar"
            aria-orientation="vertical"
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={MAX_WIDTH}
            aria-valuenow={sidebarWidth}
            tabIndex={0}
            onPointerDown={startResize}
            onPointerMove={handleResize}
            onPointerUp={stopResize}
            onPointerCancel={stopResize}
            onKeyDown={handleResizeKeyDown}
          >
            <GripVertical size={17} />
          </div>
        )}
      </aside>
    </>
  );
}
