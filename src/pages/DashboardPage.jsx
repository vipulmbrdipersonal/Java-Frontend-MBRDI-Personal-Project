
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Activity,
  AlertTriangle,
  CarFront,
  RefreshCw,
  ShieldCheck,
  Radio,
  Clock,
  ChevronRight,
  HeartPulse
} from "lucide-react";

import {
  vehicleService,
  healthService
} from "../api/services";

import StatCard from "../components/StatCard";
import VehicleCard from "../components/VehicleCard";
import HealthCard from "../components/HealthCard";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import "../styles/dashboard.css";

function asArray(value) {
  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.vehicles)) return value.vehicles;
  if (Array.isArray(value?.alerts)) return value.alerts;
  if (Array.isArray(value?.records)) return value.records;
  if (Array.isArray(value?.history)) return value.history;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function getVehicleId(vehicle) {
  return vehicle?.id ?? null;
}

function getVehicleCode(vehicle) {
  return (
    vehicle?.vehicleId ||
    vehicle?.vehicleCode ||
    vehicle?.code ||
    null
  );
}

function getHealthStatus(item) {
  return String(item?.status || item?.healthStatus || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

function isHealthy(item) {
  return ["HEALTHY", "GOOD", "EXCELLENT", "NORMAL"].includes(
    getHealthStatus(item)
  );
}

function isWarned(item) {
  return [
    "WARNING",
    "WARNED",
    "CAUTION",
    "ATTENTION",
    "DEGRADED"
  ].includes(getHealthStatus(item));
}

function isCritical(item) {
  return [
    "CRITICAL",
    "DANGER",
    "SEVERE"
  ].includes(getHealthStatus(item));
}

function isNotFound(error) {
  return error?.response?.status === 404;
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to load health information."
  );
}

function isActiveAlert(alert) {
  if (alert?.active === false || alert?.isActive === false) return false;
  if (alert?.resolved === true || alert?.resolvedAt) return false;

  const status = String(
    alert?.status || alert?.alertStatus || ""
  ).toUpperCase();

  return !["RESOLVED", "CLOSED", "DISMISSED", "INACTIVE"].includes(status);
}

function getAlertMessage(alert) {
  return (
    alert?.title ||
    alert?.message ||
    alert?.description ||
    alert?.issue ||
    alert?.issueDescription ||
    "Vehicle health alert"
  );
}

function getStatusTone(value) {
  const status = String(value || "").toUpperCase();

  if (/\bCRITICAL\b|\bDANGER\b|\bSEVERE\b/.test(status)) {
    return "critical";
  }

  if (/\bWARNING\b|\bWARNED\b|\bCAUTION\b|\bATTENTION\b|\bDEGRADED\b/.test(status)) {
    return "warning";
  }

  if (/\b(HEALTHY|GOOD|EXCELLENT|NORMAL)\b/.test(status)) {
    return "healthy";
  }

  return "unknown";
}

function getAlertTone(alert) {
  return getStatusTone(
    `${alert?.severity || ""} ${alert?.priority || ""} ${
      alert?.status || alert?.alertStatus || ""
    } ${getAlertMessage(alert)}`
  );
}

function getAlertDate(alert) {
  return (
    alert?.createdAt ||
    alert?.assessedAt ||
    alert?.timestamp ||
    alert?.recordedAt ||
    ""
  );
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

async function fetchAllPages(fetchPage) {
  const allRecords = [];
  const pageSize = 100;

  for (let page = 0; page < 100; page += 1) {
    const result = await fetchPage({ page, size: pageSize });
    const records = asArray(result);

    allRecords.push(...records);

    if (records.length < pageSize) break;
  }

  return allRecords;
}

export default function DashboardPage() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [health, setHealth] = useState([]);
  const [healthRecords, setHealthRecords] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    setError("");

    try {
      const vehicleResult = await vehicleService.getMine();
      const vehicleList = asArray(vehicleResult);

      setVehicles(vehicleList);

      if (vehicleList.length === 0) {
        setHealth([]);
        setHealthRecords([]);
        setAlerts([]);
        return;
      }

      const vehicleResults = await Promise.all(
        vehicleList.map(async (vehicle) => {
          const vehicleId = getVehicleId(vehicle);

          if (!vehicleId) {
            return {
              vehicle,
              latest: null,
              history: [],
              alerts: [],
              errors: ["Vehicle database ID is unavailable."]
            };
          }

          const results = await Promise.allSettled([
            healthService.getLatest(vehicleId),
            fetchAllPages((params) =>
              healthService.getHistory(vehicleId, params)
            ),
            fetchAllPages((params) =>
              healthService.getAlerts(vehicleId, params)
            )
          ]);

          const latest =
            results[0].status === "fulfilled"
              ? results[0].value
              : null;

          const history =
            results[1].status === "fulfilled"
              ? asArray(results[1].value)
              : [];

          const vehicleAlerts =
            results[2].status === "fulfilled"
              ? asArray(results[2].value)
              : [];

          const errors = results
            .filter((result) => result.status === "rejected")
            .filter((result) => !isNotFound(result.reason))
            .map((result) => getErrorMessage(result.reason));

          return {
            vehicle,
            latest,
            history,
            alerts: vehicleAlerts,
            errors
          };
        })
      );

      const latestHealth = [];
      const allHealthRecords = [];
      const allAlerts = [];
      const failures = [];

      vehicleResults.forEach((result) => {
        const vehicle = result.vehicle;
        const vehicleId = getVehicleId(vehicle);

        if (result.latest) {
          latestHealth.push({
            ...result.latest,
            vehicleId,
            _vehicle: vehicle
          });
        }

        result.history.forEach((record) => {
          allHealthRecords.push({
            ...record,
            vehicleId,
            _vehicle: vehicle
          });
        });

        result.alerts.forEach((alert) => {
          allAlerts.push({
            ...alert,
            vehicleId,
            _vehicle: vehicle
          });
        });

        failures.push(...result.errors);
      });

      setHealth(latestHealth);

      setHealthRecords(
        allHealthRecords.sort((a, b) => {
          const dateA = new Date(
            a.assessedAt || a.createdAt || 0
          ).getTime();

          const dateB = new Date(
            b.assessedAt || b.createdAt || 0
          ).getTime();

          return dateB - dateA;
        })
      );

      setAlerts(
        allAlerts
          .filter(isActiveAlert)
          .sort((a, b) => {
            const dateA = new Date(getAlertDate(a)).getTime() || 0;
            const dateB = new Date(getAlertDate(b)).getTime() || 0;

            return dateB - dateA;
          })
      );

      if (failures.length > 0) {
        setError(
          `Some health information could not be loaded. ${failures[0]}`
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setVehicles([]);
      setHealth([]);
      setHealthRecords([]);
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const healthByVehicle = useMemo(() => {
    return new Map(
      health.map((item) => [String(item.vehicleId), item])
    );
  }, [health]);

  const healthCards = useMemo(() => {
    return vehicles.map((vehicle) => {
      const vehicleId = getVehicleId(vehicle);
      const latest = healthByVehicle.get(String(vehicleId));

      return {
        vehicle,
        health: latest || {
          vehicleId,
          status: "NO_DATA",
          healthScore: null,
          message:
            "No health data yet. Refresh telemetry to generate an assessment."
        }
      };
    });
  }, [vehicles, healthByVehicle]);

  const healthyVehicles = useMemo(
    () => healthCards.filter(({ health: item }) => isHealthy(item)),
    [healthCards]
  );

  const warnedVehicles = useMemo(
    () => healthCards.filter(({ health: item }) => isWarned(item)),
    [healthCards]
  );

  const criticalVehicles = useMemo(
    () => healthCards.filter(({ health: item }) => isCritical(item)),
    [healthCards]
  );

  function openVehicles() {
    navigate("/vehicles", {
      state: { returnTo: "/" }
    });
  }

  function openVehicle(vehicle) {
    const vehicleCode = getVehicleCode(vehicle);

    if (!vehicleCode) {
      setError("Vehicle identification code is unavailable.");
      return;
    }

    navigate(`/vehicles/${encodeURIComponent(vehicleCode)}`, {
      state: {
        vehicle,
        returnTo: "/vehicles",
        returnState: { returnTo: "/" }
      }
    });
  }

  function openTelemetry(vehicle) {
    if (!vehicle) return;

    navigate("/telemetry", {
      state: {
        vehicleId: getVehicleId(vehicle),
        vehicleCode: getVehicleCode(vehicle),
        vin: vehicle.vin,
        model: vehicle.model,
        vehicle,
        returnTo: "/health",
        returnState: {
          vehicleId: getVehicleId(vehicle),
          vehicleCode: getVehicleCode(vehicle),
          vin: vehicle.vin,
          model: vehicle.model,
          vehicle,
          section: "overview",
          returnTo: "/",
          returnState: {}
        }
      }
    });
  }

  function openHealth(vehicle, section = "overview") {
    if (!vehicle) return;

    navigate("/health", {
      state: {
        vehicleId: getVehicleId(vehicle),
        vehicleCode: getVehicleCode(vehicle),
        vin: vehicle.vin,
        model: vehicle.model,
        vehicle,
        section,
        returnTo: "/",
        returnState: {}
      }
    });
  }

  function openFirstHealthVehicle(section = "overview") {
    if (vehicles[0]) {
      openHealth(vehicles[0], section);
    } else {
      navigate("/health", {
        state: {
          section,
          returnTo: "/",
          returnState: {}
        }
      });
    }
  }

  function openStatusVehicle(vehicleList) {
    const firstVehicle = vehicleList[0]?.vehicle;

    if (firstVehicle) {
      openHealth(firstVehicle, "overview");
      return;
    }

    openFirstHealthVehicle("overview");
  }

  function openAlerts() {
    if (alerts[0]?._vehicle) {
      openHealth(alerts[0]._vehicle, "alerts");
    } else {
      openFirstHealthVehicle("alerts");
    }
  }

  function openAlert(alert) {
    const vehicle = alert?._vehicle || vehicles.find(
      (item) =>
        String(getVehicleId(item)) === String(alert?.vehicleId)
    );

    if (vehicle) {
      openHealth(vehicle, "alerts");
    } else {
      openAlerts();
    }
  }

  function openHealthRecord(record) {
    openHealth(record?._vehicle || vehicles[0], "history");
  }

  const totalVehicles = vehicles.length;
  const healthyCount = healthyVehicles.length;
  const warnedCount = warnedVehicles.length;
  const criticalCount = criticalVehicles.length;
  const alertCount = alerts.length;
  const healthRecordCount = healthRecords.length;

  const firstHealthyVehicle = healthyVehicles[0]?.vehicle;
  const firstHealthRecordVehicle = healthRecords[0]?._vehicle;

  if (loading) {
    return <Loading message="Loading your vehicle dashboard..." />;
  }

  return (
    <main className="dashboard-page">
      {/* PREMIUM HERO */}
      <section className="dashboard-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-kicker">
            <span className="dashboard-kicker-dot" />
            YOUR DIGITAL VEHICLE EXPERIENCE
          </span>

          <h1>Vehicle Overview</h1>

          <p>
            Your Mercedes-Benz at a glance. Monitor vehicle health,
            connected telemetry and important alerts.
          </p>

          <div className="dashboard-hero-meta">
            <span className="dashboard-hero-meta-line" />
            <span>INTELLIGENCE. PERFORMANCE. CONFIDENCE.</span>
          </div>
        </div>

        <div className="dashboard-hero-right">
          <span className="dashboard-hero-brand">MERCEDES-BENZ</span>
          <span className="dashboard-hero-star">✦</span>
        </div>

        <button
          type="button"
          className="dashboard-refresh-button"
          onClick={loadDashboard}
          disabled={refreshing}
          aria-label="Refresh dashboard data"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "dashboard-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh dashboard"}
        </button>
      </section>

      <ErrorMessage message={error} onRetry={loadDashboard} />

      {/* OVERVIEW */}
      <section className="dashboard-overview-heading">
        <div>
          <span className="eyebrow">AT A GLANCE</span>
          <h2>Your vehicle summary</h2>
          <p className="dashboard-heading-description">
            A real-time overview of your connected Mercedes-Benz garage.
          </p>
        </div>

        <span className="dashboard-live-label">
          <span />
          Live account data
        </span>
      </section>

      {/* SIX SUMMARY TILES */}
      <section
        className="stats-grid dashboard-stats-grid"
        aria-label="Vehicle summary"
      >
        <StatCard
          title="Registered vehicles"
          value={totalVehicles}
          subtitle="Vehicles linked to your account"
          icon={CarFront}
          onClick={openVehicles}
        />

        <StatCard
          title="Healthy vehicles"
          value={healthyCount}
          subtitle="Based on latest assessments"
          icon={ShieldCheck}
          accent="green"
          onClick={() =>
            firstHealthyVehicle
              ? openHealth(firstHealthyVehicle)
              : openFirstHealthVehicle()
          }
        />

        <StatCard
          title="Active alerts"
          value={alertCount}
          subtitle="Unresolved vehicle alerts"
          icon={AlertTriangle}
          accent="amber"
          onClick={openAlerts}
        />

        <StatCard
          title="Health records"
          value={healthRecordCount}
          subtitle="Historical assessments"
          icon={Activity}
          accent="blue"
          onClick={() =>
            firstHealthRecordVehicle
              ? openHealth(firstHealthRecordVehicle, "history")
              : openFirstHealthVehicle("history")
          }
        />

        <StatCard
          title="Warned vehicles"
          value={warnedCount}
          subtitle="Vehicles requiring attention"
          icon={AlertTriangle}
          accent="amber"
          onClick={() => openStatusVehicle(warnedVehicles)}
        />

        <StatCard
          title="Critical vehicles"
          value={criticalCount}
          subtitle="Vehicles requiring urgent attention"
          icon={AlertTriangle}
          accent="red"
          onClick={() => openStatusVehicle(criticalVehicles)}
        />
      </section>

      {/* MY VEHICLES - MAXIMUM 2 CARDS */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">YOUR GARAGE</span>
            <h2>My vehicles</h2>
            <p>Your registered Mercedes-Benz vehicles.</p>
          </div>

          <button
            type="button"
            className="dashboard-view-all"
            onClick={openVehicles}
          >
            View all vehicles <ChevronRight size={16} />
          </button>
        </div>

        {vehicles.length > 0 ? (
          <div className="vehicle-grid">
            {vehicles.slice(0, 2).map((vehicle, index) => {
              const vehicleCode = getVehicleCode(vehicle);

              return (
                <article
                  key={vehicleCode || vehicle.id || index}
                  className="dashboard-vehicle-panel"
                >
                  <div className="dashboard-vehicle-card">
                    <VehicleCard
                      vehicle={vehicle}
                      onSelect={openVehicle}
                    />
                  </div>

                  <button
                    type="button"
                    className="dashboard-action-link"
                    disabled={!vehicleCode}
                    onClick={() => openTelemetry(vehicle)}
                  >
                    <Radio size={16} />
                    View live telemetry
                    <ChevronRight size={15} />
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            className="dashboard-empty-state"
            onClick={openVehicles}
          >
            <CarFront size={32} />
            <strong>No vehicles registered yet</strong>
            <span>
              Open My Vehicles to register or link a vehicle.
            </span>
          </button>
        )}
      </section>

      {/* VEHICLE HEALTH - MAXIMUM 2 CARDS */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">CONNECTED VEHICLE STATUS</span>
            <h2>Vehicle health</h2>
            <p>Latest health assessment for each registered vehicle.</p>
          </div>

          <button
            type="button"
            className="dashboard-view-all"
            onClick={() => openFirstHealthVehicle("overview")}
          >
            Health details <ChevronRight size={16} />
          </button>
        </div>

        {healthCards.length > 0 ? (
          <div className="health-grid">
            {healthCards.slice(0, 2).map(({ vehicle, health: item }) => (
              <div
                key={getVehicleId(vehicle)}
                className="dashboard-health-panel"
              >
                <button
                  type="button"
                  className="dashboard-health-vehicle-link"
                  onClick={() => openHealth(vehicle)}
                >
                  <span>
                    {getVehicleCode(vehicle) ||
                      vehicle.model ||
                      "Vehicle"}
                  </span>
                  <ChevronRight size={15} />
                </button>

                <div
                  className="dashboard-health-card-clickable"
                  role="button"
                  tabIndex={0}
                  onClick={() => openHealth(vehicle)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      openHealth(vehicle);
                    }
                  }}
                >
                  <HealthCard health={item} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty-state">
            <HeartPulse size={32} />
            <strong>No vehicles to assess</strong>
            <span>
              Register a vehicle to see its health information.
            </span>
          </div>
        )}
      </section>

      {/* RECENT ALERTS - MAXIMUM 2 */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">SYSTEM MESSAGES</span>
            <h2>Recent alerts</h2>
            <p>
              Important messages from your vehicle health assessments.
            </p>
          </div>

          <button
            type="button"
            className="dashboard-view-all"
            onClick={openAlerts}
          >
            View alerts <ChevronRight size={16} />
          </button>
        </div>

        {alerts.length > 0 ? (
          <div className="dashboard-data-list">
            {alerts.slice(0, 2).map((alert, index) => (
              <button
                type="button"
                className={`dashboard-data-row dashboard-alert-row dashboard-status-${getAlertTone(alert)}`}
                key={alert.id ?? `${alert.vehicleId}-${index}`}
                onClick={() => openAlert(alert)}
              >
                <span className="dashboard-row-icon dashboard-row-icon-status">
                  <AlertTriangle size={18} />
                </span>

                <span className="dashboard-row-content">
                  <strong>{getAlertMessage(alert)}</strong>
                  <small>
                    {getVehicleCode(alert._vehicle) ||
                      alert.vin ||
                      `Vehicle ${alert.vehicleId}`}
                    {" · "}
                    {formatDate(getAlertDate(alert))}
                  </small>
                </span>

                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty-state dashboard-empty-state-compact">
            <ShieldCheck size={25} />
            <strong>No active alerts</strong>
            <span>
              Your vehicles have no active alerts at the moment.
            </span>
          </div>
        )}
      </section>

      {/* HEALTH HISTORY - MAXIMUM 2 */}
      <section className="dashboard-section dashboard-last-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">VEHICLE HISTORY</span>
            <h2>Recent health records</h2>
            <p>
              A timeline of completed vehicle health assessments.
            </p>
          </div>

          <button
            type="button"
            className="dashboard-view-all"
            onClick={() => openFirstHealthVehicle("history")}
          >
            View history <ChevronRight size={16} />
          </button>
        </div>

        {healthRecords.length > 0 ? (
          <div className="dashboard-data-list">
            {healthRecords.slice(0, 2).map((record, index) => (
              <button
                type="button"
                className={`dashboard-data-row dashboard-health-record-row dashboard-status-${getStatusTone(record.status || record.healthStatus)}`}
                key={record.id ?? `${record.vehicleId}-${index}`}
                onClick={() => openHealthRecord(record)}
              >
                <span className="dashboard-row-icon dashboard-row-icon-status">
                  <Activity size={18} />
                </span>

                <span className="dashboard-row-content">
                  <strong>
                    {getVehicleCode(record._vehicle) ||
                      record.vin ||
                      `Vehicle ${record.vehicleId}`}
                    {" — "}
                    <span
                      className={`dashboard-record-status dashboard-record-status--${getStatusTone(record.status || record.healthStatus)}`}
                    >
                      {record.status || record.healthStatus || "Health assessment"}
                    </span>
                  </strong>
                  <small>
                    Health score: {record.healthScore ?? "—"}
                    {" · "}
                    {formatDate(
                      record.assessedAt || record.createdAt
                    )}
                  </small>
                </span>

                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty-state dashboard-empty-state-compact">
            <Clock size={25} />
            <strong>No health history yet</strong>
            <span>
              Health records will appear here after telemetry is assessed.
            </span>
          </div>
        )}
      </section>
    </main>
  );
}
