
import {
  useCallback,
  useEffect,
  useState
} from "react";

import {
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  Search,
  ShieldCheck,
  Activity,
  AlertTriangle,
  CarFront,
  ArrowUpRight
} from "lucide-react";

import {
  healthService,
  vehicleService
} from "../api/services";

import HealthCard from "../components/HealthCard";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import "../styles/VehicleHealthPage.css";

// =========================================================
// RESPONSE HELPERS
// =========================================================

function asArray(value) {
  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.history)) return value.history;
  if (Array.isArray(value?.alerts)) return value.alerts;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function getVehicleList(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.content)) return result.content;
  if (Array.isArray(result?.vehicles)) return result.vehicles;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.content)) return result.data.content;

  return [];
}

function getVehicleCode(vehicle) {
  return (
    vehicle?.vehicleId ||
    vehicle?.vehicleCode ||
    vehicle?.code ||
    ""
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

// =========================================================
// ALERT SEVERITY NORMALIZATION
// =========================================================

function getAlertSeverity(alert) {
  const severity = String(
    alert?.severity ||
    alert?.status ||
    ""
  ).trim().toLowerCase();

  if (
    [
      "critical",
      "high",
      "emergency",
      "danger"
    ].includes(severity)
  ) {
    return "critical";
  }

  if (
    [
      "warning",
      "medium",
      "moderate"
    ].includes(severity)
  ) {
    return "warning";
  }

  if (
    [
      "healthy",
      "good",
      "normal",
      "low",
      "resolved",
      "cleared",
      "ok"
    ].includes(severity)
  ) {
    return "healthy";
  }

  return "warning";
}

// =========================================================
// VEHICLE HEALTH PAGE
// =========================================================

export default function VehicleHealthPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [vehicleId, setVehicleId] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [vehicle, setVehicle] = useState(null);

  const [health, setHealth] = useState(null);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [activeSection, setActiveSection] = useState("overview");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =======================================================
  // LOAD VEHICLE HEALTH INFORMATION
  // =======================================================

  const loadVehicleHealth = useCallback(
    async (id, section = "overview") => {
      if (!id || !String(id).trim()) {
        setError(
          "Please select a vehicle using its VIN or vehicle code."
        );
        return;
      }

      setLoading(true);
      setError("");

      setHealth(null);
      setHistory([]);
      setAlerts([]);

      setActiveSection(section);

      try {
        const results = await Promise.allSettled([
          healthService.getLatest(id),

          healthService.getHistory(id, {
            page: 0,
            size: 100
          }),

          healthService.getAlerts(id, {
            page: 0,
            size: 100
          })
        ]);

        const errors = [];

        // Latest health assessment
        if (results[0].status === "fulfilled") {
          setHealth(results[0].value);
        } else {
          setHealth(null);

          errors.push(
            results[0].reason?.response?.data?.message ||
            results[0].reason?.message ||
            "Unable to retrieve latest vehicle health."
          );
        }

        // Health history
        if (results[1].status === "fulfilled") {
          setHistory(asArray(results[1].value));
        } else {
          errors.push(
            "Unable to retrieve vehicle health history."
          );
        }

        // Vehicle alerts
        if (results[2].status === "fulfilled") {
          setAlerts(asArray(results[2].value));
        } else {
          errors.push(
            "Unable to retrieve vehicle alerts."
          );
        }

        if (errors.length > 0) {
          setError(errors.join(" "));
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to retrieve vehicle health information."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // =======================================================
  // AUTOMATICALLY LOAD SELECTED VEHICLE
  // =======================================================

  useEffect(() => {
    const navigationState = location.state;

    const selectedVehicleId =
      navigationState?.vehicleId ??
      navigationState?.vehicle?.id;

    if (selectedVehicleId) {
      const selectedVehicle =
        navigationState.vehicle || null;

      const identifier =
        selectedVehicle?.vin ||
        getVehicleCode(selectedVehicle);

      setVehicleId(String(selectedVehicleId));

      setSearchValue(
        identifier ? String(identifier) : ""
      );

      setVehicle(selectedVehicle);

      loadVehicleHealth(
        selectedVehicleId,
        navigationState.section || "overview"
      );
    }
  }, [
    location.key,
    location.state,
    loadVehicleHealth
  ]);

  // =======================================================
  // MANUAL VEHICLE SEARCH
  // =======================================================

  async function search(event) {
    event.preventDefault();

    const identifier = searchValue.trim();

    if (!identifier) {
      setError(
        "Enter a VIN or vehicle code to continue."
      );
      return;
    }

    setLoading(true);
    setError("");

    setVehicle(null);
    setVehicleId("");

    setHealth(null);
    setHistory([]);
    setAlerts([]);

    try {
      const result = await vehicleService.getMine();

      const vehicles = getVehicleList(result);

      const normalizedSearch =
        identifier.toLowerCase();

      const matchedVehicle = vehicles.find((item) => {
        const vin = String(
          item?.vin || ""
        ).trim().toLowerCase();

        const code = String(
          getVehicleCode(item)
        ).trim().toLowerCase();

        return (
          vin === normalizedSearch ||
          code === normalizedSearch
        );
      });

      if (!matchedVehicle) {
        throw new Error(
          "No registered vehicle found with this VIN or vehicle code."
        );
      }

      if (matchedVehicle.id == null) {
        throw new Error(
          "The selected vehicle is missing its internal record ID."
        );
      }

      setVehicle(matchedVehicle);
      setVehicleId(String(matchedVehicle.id));

      await loadVehicleHealth(
        matchedVehicle.id,
        "overview"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to find a vehicle with that VIN or vehicle code."
      );
    } finally {
      setLoading(false);
    }
  }

  // =======================================================
  // OPEN LIVE TELEMETRY
  // =======================================================

  function openTelemetry() {
    if (!vehicleId || !vehicle) {
      return;
    }

    navigate("/telemetry", {
      state: {
        source: "vehicle-health",

        vehicleId: vehicle.id ?? vehicleId,
        vehicleCode: getVehicleCode(vehicle),
        vin: vehicle.vin || "",
        model: vehicle.model || "",
        vehicle,

        // Return to the same Vehicle Health route.
        returnTo: location.pathname,

        // Restore the selected vehicle and Overview section.
        returnState: {
          vehicleId: vehicle.id ?? vehicleId,
          vehicleCode: getVehicleCode(vehicle),
          vehicle,
          section: "overview"
        }
      }
    });
  }

  // =======================================================
  // KEYBOARD ACCESSIBILITY
  // =======================================================

  function handleAssessmentKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openTelemetry();
    }
  }

  // =======================================================
  // TAB NAVIGATION
  // =======================================================

  function changeSection(section) {
    setActiveSection(section);
  }

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div className="content-page vehicle-health-page">

      {/* PAGE HEADING */}

      <div className="page-heading">

        <div>
          <span className="eyebrow">
            VEHICLE DIAGNOSTICS
          </span>

          <h1>Vehicle Health</h1>

          <p>
            Inspect health assessments, historical records and alerts.
          </p>
        </div>

      </div>

      {/* SELECTED VEHICLE */}

      {vehicle && (
        <div className="selected-health-vehicle">

          <CarFront size={20} />

          <div>
            <strong>
              {vehicle.make || "Mercedes-Benz"}{" "}
              {vehicle.model || "Vehicle"}
            </strong>

            <span>
              {getVehicleCode(vehicle) || "Vehicle code unavailable"}

              {vehicle.vin
                ? ` · VIN: ${vehicle.vin}`
                : ""}
            </span>
          </div>

        </div>
      )}

      {/* VEHICLE SEARCH */}

      <form
        className="search-panel"
        onSubmit={search}
      >

        <ShieldCheck size={19} />

        <input
          type="text"
          value={searchValue}
          onChange={(event) =>
            setSearchValue(event.target.value)
          }
          placeholder="Enter VIN or vehicle code"
          required
        />

        <button
          type="submit"
          className="primary-button"
          disabled={loading}
        >
          <Search size={16} />
          Check health
        </button>

      </form>

      {/* LOADING */}

      {loading && (
        <Loading message="Checking vehicle health..." />
      )}

      {/* ERRORS */}

      <ErrorMessage message={error} />

      {/* HEALTH NAVIGATION TABS */}

      {vehicleId && !loading && (

        <div className="health-tabs">

          <button
            type="button"
            className={
              activeSection === "overview"
                ? "health-tab active"
                : "health-tab"
            }
            onClick={() => changeSection("overview")}
          >
            <ShieldCheck size={16} />
            Overview
          </button>

          <button
            type="button"
            className={
              activeSection === "history"
                ? "health-tab active"
                : "health-tab"
            }
            onClick={() => changeSection("history")}
          >
            <Activity size={16} />
            Health History

            <span>{history.length}</span>
          </button>

          <button
            type="button"
            className={
              activeSection === "alerts"
                ? "health-tab active"
                : "health-tab"
            }
            onClick={() => changeSection("alerts")}
          >
            <AlertTriangle size={16} />
            Alerts

            <span>{alerts.length}</span>
          </button>

        </div>
      )}

      {/* ===================================================
          OVERVIEW
      =================================================== */}

      {activeSection === "overview" &&
        vehicleId &&
        !loading && (

          <section
            className="health-result health-result-clickable"
            role="button"
            tabIndex={0}
            aria-label="Open live telemetry for this vehicle"
            onClick={openTelemetry}
            onKeyDown={handleAssessmentKeyDown}
          >

            <div className="health-result-heading">

              <div>
                <h2>Latest health assessment</h2>

                <p>
                  Select this assessment to inspect the vehicle's live telemetry.
                </p>
              </div>

              <span className="health-result-action">
                <span>View live telemetry</span>
                <ArrowUpRight size={19} />
              </span>

            </div>

            {health ? (

              <HealthCard health={health} />

            ) : (

              <div className="health-page-empty">
                No health assessment is available for this vehicle yet.
                You can still open its live telemetry.
              </div>

            )}

          </section>
        )}

      {/* ===================================================
          HEALTH HISTORY
      =================================================== */}

      {activeSection === "history" &&
        vehicleId &&
        !loading && (

          <section className="dashboard-section health-history-section">

            <div className="health-section-heading">

              <div>
                <span className="eyebrow">
                  VEHICLE DIAGNOSTICS
                </span>

                <h2>Health history</h2>
              </div>

              <span>
                {history.length} records
              </span>

            </div>

            {history.length > 0 ? (

              <div className="table-wrap">

                <table className="data-table">

                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((item, index) => {

                      const status = String(
                        item.status ||
                        item.healthStatus ||
                        ""
                      ).toLowerCase();

                      return (
                        <tr key={item.id ?? index}>

                          <td>
                            {formatDate(
                              item.assessedAt ||
                              item.createdAt ||
                              item.date ||
                              item.timestamp
                            )}
                          </td>

                          <td>
                            <span
                              className={`health-status-badge ${status}`}
                            >
                              {item.status ||
                                item.healthStatus ||
                                "—"}
                            </span>
                          </td>

                          <td>
                            {item.healthScore ??
                              item.score ??
                              "—"}
                          </td>

                          <td>
                            {Array.isArray(item.issues)
                              ? item.issues.join(", ") ||
                                "No issues reported"
                              : item.issueSummary ||
                                item.message ||
                                item.description ||
                                "—"}
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>

                </table>

              </div>

            ) : (

              <div className="health-page-empty">
                No historical health records are available.
              </div>

            )}

          </section>
        )}

      {/* ===================================================
          VEHICLE ALERTS
      =================================================== */}

      {activeSection === "alerts" &&
        vehicleId &&
        !loading && (

          <section className="dashboard-section health-alerts-section">

            <div className="health-section-heading">

              <div>
                <span className="eyebrow">
                  VEHICLE NOTIFICATIONS
                </span>

                <h2>Vehicle alerts</h2>
              </div>

              <span>
                {alerts.length} alerts
              </span>

            </div>

            {alerts.length > 0 ? (

              <div className="health-alert-list">

                {alerts.map((alert, index) => {

                  const severity = getAlertSeverity(alert);

                  return (
                    <article
                      className={`health-alert-item ${severity}`}
                      key={alert.id ?? index}
                    >

                      <AlertTriangle size={20} />

                      <div>

                        <strong>
                          {alert.title ||
                            alert.message ||
                            alert.description ||
                            alert.issue ||
                            "Vehicle health alert"}
                        </strong>

                        <p>
                          {alert.issueDescription ||
                            alert.description ||
                            alert.message ||
                            alert.severity ||
                            ""}
                        </p>

                        <span>
                          {formatDate(
                            alert.createdAt ||
                            alert.assessedAt ||
                            alert.timestamp
                          )}
                        </span>

                      </div>

                      <span className="health-alert-severity">
                        {alert.severity ||
                          alert.status ||
                          "WARNING"}
                      </span>

                    </article>
                  );
                })}

              </div>

            ) : (

              <div className="health-page-empty">
                No alerts are available for this vehicle.
              </div>

            )}

          </section>
        )}

    </div>
  );
}
