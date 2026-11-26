
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import {
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  Activity,
  Search,
  CarFront,
  Fingerprint,
  Hash,
  RefreshCw,
  Gauge,
  Radio,
  Thermometer,
  Fuel,
  BatteryCharging,
  CircleAlert,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  ArrowLeft
} from "lucide-react";

import {
  telemetryService,
  vehicleService,
  healthService
} from "../api/services";

import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import "../styles/TelemetryPage.css";

function getVehicleList(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.content)) return result.content;
  if (Array.isArray(result?.vehicles)) return result.vehicles;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.content)) return result.data.content;

  return [];
}

function getTelemetryRecords(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.content)) return result.content;
  if (Array.isArray(result?.records)) return result.records;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.content)) {
    return result.data.content;
  }

  return result ? [result] : [];
}

function getVehicleCode(vehicle) {
  return (
    vehicle?.vehicleId ||
    vehicle?.vehicleCode ||
    vehicle?.code ||
    ""
  );
}

function getStatusClass(status) {
  switch (String(status || "").toUpperCase()) {
    case "HEALTHY":
      return "healthy";
    case "WARNING":
      return "warning";
    case "CRITICAL":
      return "critical";
    default:
      return "unknown";
  }
}

function getStatusIcon(status) {
  switch (String(status || "").toUpperCase()) {
    case "HEALTHY":
      return CheckCircle2;
    case "WARNING":
      return AlertTriangle;
    case "CRITICAL":
      return CircleAlert;
    default:
      return Activity;
  }
}

function formatValue(value, unit = "") {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const formatted =
    typeof value === "number"
      ? Number(value.toFixed(2)).toString()
      : value;

  return `${formatted}${unit}`;
}

function formatDate(value) {
  if (!value) return "--";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function getHealthIssues(health) {
  if (Array.isArray(health?.issues)) {
    return health.issues;
  }

  return [];
}

function delay(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export default function TelemetryPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const mountedRef = useRef(false);
  const initialLoadRef = useRef(false);

  const [searchValue, setSearchValue] = useState(
    location.state?.vehicle?.vin ||
    location.state?.vin ||
    location.state?.vehicleCode ||
    ""
  );

  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [records, setRecords] = useState([]);
  const [latestTelemetry, setLatestTelemetry] = useState(null);
  const [health, setHealth] = useState(null);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [healthLoading, setHealthLoading] = useState(false);

  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  // =====================================================
  // NAVIGATION BACK BUTTON
  // ONLY NAVIGATES WHEN A RETURN ROUTE EXISTS
  // =====================================================

  const handleBackToVehicleHealth = useCallback(() => {
    const returnTo = location.state?.returnTo;
    const returnState = location.state?.returnState;

    if (!returnTo) {
      return;
    }

    navigate(returnTo, {
      state: returnState,
      replace: true
    });
  }, [location.state, navigate]);

  // =====================================================
  // LOAD EXISTING TELEMETRY
  // NEVER GENERATES NEW TELEMETRY
  // =====================================================

  const loadExistingTelemetry = useCallback(
    async (vehicle) => {
      if (!vehicle) return;

      const vehicleId = vehicle.id;

      if (!vehicleId) {
        throw new Error("Vehicle internal ID is missing.");
      }

      if (mountedRef.current) {
        setLoading(true);
        setError("");
        setSelectedVehicle(vehicle);
        setHealthLoading(true);
      }

      try {
        const results = await Promise.allSettled([
          telemetryService.getLatest(vehicleId),
          telemetryService.getByVehicle(vehicleId),
          healthService.getLatest(vehicleId)
        ]);

        if (!mountedRef.current) return;

        const latestResult =
          results[0].status === "fulfilled"
            ? results[0].value
            : null;

        const historyResult =
          results[1].status === "fulfilled"
            ? results[1].value
            : null;

        const healthResult =
          results[2].status === "fulfilled"
            ? results[2].value
            : null;

        const history = getTelemetryRecords(historyResult);
        const latestRecords = getTelemetryRecords(latestResult);

        const latest =
          latestRecords[0] ||
          history[0] ||
          null;

        setRecords(history);
        setLatestTelemetry(latest);
        setHealth(healthResult);

        const failures = results
          .filter((result) => result.status === "rejected")
          .filter(
            (result) => result.reason?.response?.status !== 404
          );

        if (failures.length > 0) {
          const firstError = failures[0].reason;

          setError(
            firstError?.response?.data?.message ||
            firstError?.message ||
            "Some existing vehicle information could not be loaded."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setHealthLoading(false);
        }
      }
    },
    []
  );

  // =====================================================
  // WAIT FOR MATCHING HEALTH ASSESSMENT
  // ONLY AFTER EXPLICIT GENERATION
  // =====================================================

  const waitForHealthAssessment = useCallback(
    async (vehicleId, eventId) => {
      if (!eventId) return null;

      if (mountedRef.current) {
        setHealthLoading(true);
      }

      try {
        for (let attempt = 0; attempt < 15; attempt += 1) {
          const assessment =
            await healthService.getLatest(vehicleId);

          if (assessment?.telemetryEventId === eventId) {
            if (mountedRef.current) {
              setHealth(assessment);
            }

            return assessment;
          }

          await delay(800);
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setHealthLoading(false);
        }
      }
    },
    []
  );

  // =====================================================
  // GENERATE NEW TELEMETRY
  // ONLY THE GENERATE BUTTON CALLS THIS FUNCTION
  // =====================================================

  const generateTelemetry = useCallback(
    async (vehicle) => {
      if (!vehicle) return;

      const vehicleCode = getVehicleCode(vehicle);
      const vehicleId = vehicle.id;

      if (!vehicleCode || !vehicleId) {
        throw new Error(
          "Vehicle code or internal vehicle ID is missing."
        );
      }

      setRefreshing(true);
      setError("");
      setHealth(null);

      try {
        const generated =
          await telemetryService.simulate(vehicleCode);

        const telemetry = generated?.data ?? generated;

        if (!telemetry?.eventId) {
          throw new Error(
            "Telemetry response did not contain an event ID."
          );
        }

        if (mountedRef.current) {
          setLatestTelemetry(telemetry);
        }

        const historyResult =
          await telemetryService.getByVehicle(vehicleId);

        const history = getTelemetryRecords(historyResult);

        if (mountedRef.current) {
          setRecords(history);
        }

        const assessment = await waitForHealthAssessment(
          vehicleId,
          telemetry.eventId
        );

        if (!assessment && mountedRef.current) {
          setError(
            "Telemetry was generated, but the matching health assessment has not arrived yet."
          );
        }

        return telemetry;
      } finally {
        if (mountedRef.current) {
          setRefreshing(false);
        }
      }
    },
    [waitForHealthAssessment]
  );

  // =====================================================
  // SEARCH VEHICLE
  // LOADS EXISTING READINGS ONLY
  // =====================================================

  const searchVehicle = useCallback(
    async (searchText) => {
      const search = searchText?.trim();

      if (!search) {
        setError("Please enter a VIN or vehicle code.");
        return;
      }

      setError("");
      setSearched(true);

      try {
        setLoading(true);

        const result = await vehicleService.getMine();
        const vehicles = getVehicleList(result);

        const normalizedSearch = search.toLowerCase();

        const matchedVehicle = vehicles.find((vehicle) => {
          const vin = String(vehicle?.vin || "").toLowerCase();

          const code = String(
            getVehicleCode(vehicle)
          ).toLowerCase();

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

        if (!matchedVehicle.id) {
          throw new Error("Vehicle internal ID is missing.");
        }

        if (!mountedRef.current) return;

        setSelectedVehicle(matchedVehicle);
        setSearchValue(search);

        sessionStorage.setItem(
          "telemetry.lastVehicleSearch",
          search
        );

        await loadExistingTelemetry(matchedVehicle);
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err?.response?.data?.message ||
            err?.message ||
            "Unable to load vehicle telemetry."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [loadExistingTelemetry]
  );

  // =====================================================
  // INITIAL PAGE LOAD
  // =====================================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialLoadRef.current) return;

    initialLoadRef.current = true;

    const navigationVehicle = location.state?.vehicle;

    if (navigationVehicle?.id) {
      const identifier =
        navigationVehicle.vin ||
        getVehicleCode(navigationVehicle) ||
        "";

      setSearchValue(identifier);
      setSearched(true);

      sessionStorage.setItem(
        "telemetry.lastVehicleSearch",
        identifier
      );

      loadExistingTelemetry(navigationVehicle);

      return;
    }

    const initialSearch =
      location.state?.vin ||
      location.state?.vehicleCode ||
      sessionStorage.getItem("telemetry.lastVehicleSearch") ||
      "";

    if (initialSearch) {
      setSearchValue(initialSearch);
      searchVehicle(initialSearch);
    }
  }, [location.state, loadExistingTelemetry, searchVehicle]);

  // =====================================================
  // USER ACTIONS
  // =====================================================

  const handleSubmit = (event) => {
    event.preventDefault();
    searchVehicle(searchValue);
  };

  const handleGenerate = async () => {
    if (!selectedVehicle || refreshing || loading) return;

    try {
      await generateTelemetry(selectedVehicle);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to generate telemetry."
      );
    }
  };

  const currentTelemetry =
    latestTelemetry || records[0] || null;

  const status = health?.status || "PENDING";
  const StatusIcon = getStatusIcon(status);
  const issues = getHealthIssues(health);

  return (
    <div className="telemetry-page">

      {/* CONTEXTUAL BACK BUTTON */}

      {location.state?.returnTo && (
        <button
          type="button"
          className="telemetry-back-button"
          onClick={handleBackToVehicleHealth}
        >
          <ArrowLeft size={17} />

          <span>
            {location.state.returnTo === "/health"
              ? "Back to Vehicle Health"
              : location.state.returnTo === "/"
                ? "Back to Dashboard"
                : "Back"}
          </span>
        </button>
      )}

      {/* PAGE HEADER */}

      <div className="telemetry-page-header">
        <div>
          <div className="telemetry-eyebrow">
            VEHICLE INTELLIGENCE
          </div>

          <h1>Vehicle Telemetry</h1>

          <p>
            Monitor sensor readings and vehicle health assessments.
          </p>
        </div>

        <div className="telemetry-header-icon">
          <Activity size={26} />
        </div>
      </div>

      {/* VEHICLE SEARCH */}

      <section className="telemetry-search-panel">
        <div className="telemetry-section-heading">
          <div className="telemetry-section-icon">
            <Search size={19} />
          </div>

          <div>
            <h2>Find Your Vehicle</h2>
            <p>
              Search using your registered VIN or vehicle code.
            </p>
          </div>
        </div>

        <form
          className="telemetry-search-form"
          onSubmit={handleSubmit}
        >
          <div className="telemetry-search-input-wrapper">
            <Search size={19} />

            <input
              type="text"
              value={searchValue}
              onChange={(event) =>
                setSearchValue(event.target.value)
              }
              placeholder="Enter VIN or vehicle code"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="telemetry-primary-button"
            disabled={loading || refreshing}
          >
            <Search size={17} />
            Search Vehicle
          </button>
        </form>
      </section>

      {error && (
        <div className="telemetry-error">
          <ErrorMessage message={error} />
        </div>
      )}

      {(loading || refreshing) && (
        <div className="telemetry-loading">
          <Loading />
          <p>
            {loading
              ? "Loading existing vehicle readings..."
              : "Generating fresh telemetry and assessing vehicle health..."}
          </p>
        </div>
      )}

      {selectedVehicle && (
        <>
          {/* SELECTED VEHICLE */}

          <section className="telemetry-vehicle-panel">
            <div className="telemetry-vehicle-main">
              <div className="telemetry-vehicle-icon">
                <CarFront size={30} />
              </div>

              <div>
                <span className="telemetry-label">
                  SELECTED VEHICLE
                </span>

                <h2>
                  {selectedVehicle.make || "Mercedes-Benz"}{" "}
                  {selectedVehicle.model || ""}
                </h2>

                <p>{getVehicleCode(selectedVehicle)}</p>
              </div>
            </div>

            <div className="telemetry-vehicle-details">
              <div>
                <Fingerprint size={17} />
                <span>VIN: {selectedVehicle.vin || "--"}</span>
              </div>

              <div>
                <Hash size={17} />
                <span>Vehicle ID: {selectedVehicle.id}</span>
              </div>

              {selectedVehicle.modelYear && (
                <div>
                  <Clock3 size={17} />
                  <span>
                    Model Year: {selectedVehicle.modelYear}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              className="telemetry-generate-button"
              onClick={handleGenerate}
              disabled={refreshing || loading}
            >
              <RefreshCw
                size={17}
                className={refreshing ? "telemetry-spin" : ""}
              />
              Generate New Reading
            </button>
          </section>

          {/* HEALTH OVERVIEW */}

          <section className="telemetry-health-panel">
            <div className="telemetry-panel-heading">
              <div>
                <span className="telemetry-label">
                  VEHICLE HEALTH ASSESSMENT
                </span>

                <h2>Health Overview</h2>
              </div>

              {healthLoading && (
                <span className="telemetry-pending">
                  Assessing...
                </span>
              )}
            </div>

            <div className="telemetry-health-content">
              <div
                className={`telemetry-health-status ${getStatusClass(status)}`}
              >
                <StatusIcon size={27} />

                <div>
                  <span>Current Status</span>
                  <strong>{status}</strong>
                </div>
              </div>

              <div className="telemetry-score">
                <span>Health Score</span>

                <strong>
                  {health?.healthScore ?? "--"}
                  <small>/100</small>
                </strong>
              </div>

              <div className="telemetry-assessment-time">
                <span>Last Assessment</span>
                <strong>{formatDate(health?.assessedAt)}</strong>
              </div>
            </div>

            {health ? (
              <div className="telemetry-issues">
                <h3>
                  {issues.length
                    ? "Detected Issues"
                    : "No Issues Detected"}
                </h3>

                {issues.length ? (
                  <ul>
                    {issues.map((issue, index) => (
                      <li key={`${issue}-${index}`}>
                        <AlertTriangle size={15} />
                        {issue}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    All monitored parameters are within the
                    configured health thresholds.
                  </p>
                )}
              </div>
            ) : (
              <div className="telemetry-health-waiting">
                {healthLoading
                  ? "Loading the latest vehicle health assessment..."
                  : "No health assessment is available yet."}
              </div>
            )}
          </section>

          {/* LATEST TELEMETRY */}

          <section className="telemetry-readings-section">
            <div className="telemetry-panel-heading">
              <div>
                <span className="telemetry-label">
                  JAVA-GENERATED SENSOR DATA
                </span>

                <h2>Latest Telemetry Reading</h2>
              </div>

              <div className="telemetry-live-indicator">
                <span />
                SIMULATED
              </div>
            </div>

            {currentTelemetry ? (
              <>
                <div className="telemetry-reading-grid">
                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon">
                      <Gauge size={21} />
                    </div>
                    <span>Vehicle Speed</span>
                    <strong>
                      {formatValue(currentTelemetry.speed, " km/h")}
                    </strong>
                  </div>

                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon temperature">
                      <Thermometer size={21} />
                    </div>
                    <span>Engine Temperature</span>
                    <strong>
                      {formatValue(
                        currentTelemetry.engineTemperature,
                        " °C"
                      )}
                    </strong>
                  </div>

                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon fuel">
                      <Fuel size={21} />
                    </div>
                    <span>Fuel Level</span>
                    <strong>
                      {formatValue(currentTelemetry.fuelLevel, " %")}
                    </strong>
                  </div>

                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon battery">
                      <BatteryCharging size={21} />
                    </div>
                    <span>Battery Voltage</span>
                    <strong>
                      {formatValue(
                        currentTelemetry.batteryVoltage,
                        " V"
                      )}
                    </strong>
                  </div>

                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon">
                      <Activity size={21} />
                    </div>
                    <span>Engine RPM</span>
                    <strong>
                      {formatValue(currentTelemetry.rpm)}
                    </strong>
                  </div>

                  <div className="telemetry-reading-card">
                    <div className="telemetry-reading-icon">
                      <Radio size={21} />
                    </div>
                    <span>Odometer</span>
                    <strong>
                      {formatValue(currentTelemetry.odometer, " km")}
                    </strong>
                  </div>
                </div>

                {/* TYRE PRESSURE */}

                <div className="telemetry-tyre-panel">
                  <h3>Tyre Pressure Monitoring</h3>

                  <div className="telemetry-tyre-grid">
                    <div>
                      <span>Front Left</span>
                      <strong>
                        {formatValue(
                          currentTelemetry.tyrePressureFrontLeft,
                          " PSI"
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Front Right</span>
                      <strong>
                        {formatValue(
                          currentTelemetry.tyrePressureFrontRight,
                          " PSI"
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Rear Left</span>
                      <strong>
                        {formatValue(
                          currentTelemetry.tyrePressureRearLeft,
                          " PSI"
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Rear Right</span>
                      <strong>
                        {formatValue(
                          currentTelemetry.tyrePressureRearRight,
                          " PSI"
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="telemetry-reading-meta">
                  <span>
                    Event ID: {currentTelemetry.eventId || "--"}
                  </span>

                  <span>
                    Recorded: {formatDate(currentTelemetry.recordedAt)}
                  </span>
                </div>
              </>
            ) : (
              <div className="telemetry-empty">
                <Activity size={35} />
                <p>No telemetry readings available.</p>
              </div>
            )}
          </section>

          {/* TELEMETRY HISTORY */}

          <section className="telemetry-history-section">
            <div className="telemetry-panel-heading">
              <div>
                <span className="telemetry-label">
                  HISTORICAL SENSOR DATA
                </span>

                <h2>Telemetry History</h2>
              </div>

              <span className="telemetry-record-count">
                {records.length} Records
              </span>
            </div>

            {records.length > 0 ? (
              <div className="telemetry-table-wrapper">
                <table className="telemetry-table">
                  <thead>
                    <tr>
                      <th>Recorded At</th>
                      <th>Event ID</th>
                      <th>Speed</th>
                      <th>Temperature</th>
                      <th>Fuel</th>
                      <th>Battery</th>
                      <th>RPM</th>
                    </tr>
                  </thead>

                  <tbody>
                    {records.map((record, index) => (
                      <tr
                        key={record.id || record.eventId || index}
                      >
                        <td>{formatDate(record.recordedAt)}</td>
                        <td className="telemetry-event-id">
                          {record.eventId || "--"}
                        </td>
                        <td>{formatValue(record.speed, " km/h")}</td>
                        <td>
                          {formatValue(
                            record.engineTemperature,
                            " °C"
                          )}
                        </td>
                        <td>{formatValue(record.fuelLevel, " %")}</td>
                        <td>
                          {formatValue(
                            record.batteryVoltage,
                            " V"
                          )}
                        </td>
                        <td>{formatValue(record.rpm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="telemetry-empty">
                <Activity size={35} />
                <p>No historical telemetry records found.</p>
              </div>
            )}
          </section>
        </>
      )}

      {!selectedVehicle && !loading && searched && !error && (
        <div className="telemetry-empty">
          <CarFront size={38} />
          <p>No vehicle selected.</p>
        </div>
      )}

      {!selectedVehicle && !searched && !loading && (
        <div className="telemetry-initial-state">
          <Activity size={45} />
          <h2>Vehicle Monitoring</h2>

          <p>
            Search for one of your registered vehicles to
            view its existing telemetry and health assessment.
          </p>
        </div>
      )}

    </div>
  );
}
