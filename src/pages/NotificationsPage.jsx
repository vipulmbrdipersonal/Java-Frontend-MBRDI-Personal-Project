
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  RefreshCw
} from "lucide-react";

import {
  notificationService,
  vehicleService
} from "../api/services";

import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import "../styles/NotificationsPage.css";

function extractArray(result) {
  if (Array.isArray(result)) {
    return result;
  }

  if (Array.isArray(result?.content)) {
    return result.content;
  }

  if (Array.isArray(result?.notifications)) {
    return result.notifications;
  }

  if (Array.isArray(result?.vehicles)) {
    return result.vehicles;
  }

  if (Array.isArray(result?.items)) {
    return result.items;
  }

  if (Array.isArray(result?.data)) {
    return result.data;
  }

  return [];
}

function getVehicleLabel(vehicle) {
  const make = vehicle?.make || "Mercedes-Benz";
  const model = vehicle?.model || "";
  const code =
    vehicle?.vehicleId ||
    vehicle?.vehicleCode ||
    vehicle?.code ||
    "";

  return `${make} ${model}`.trim() + (code ? ` · ${code}` : "");
}

function getSeverity(severity) {
  const value = String(severity || "").toUpperCase();

  if (value === "CRITICAL") return "critical";
  if (value === "WARNING") return "warning";

  return "healthy";
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load notifications."
  );
}

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      // First retrieve vehicles belonging to the logged-in user.
      const vehicleResult = await vehicleService.getMine();
      const vehicleList = extractArray(vehicleResult);

      setVehicles(vehicleList);

      if (vehicleList.length === 0) {
        setItems([]);
        return;
      }

      // Retrieve notifications for every registered vehicle.
      const results = await Promise.allSettled(
        vehicleList
          .filter((vehicle) => vehicle?.id != null)
          .map(async (vehicle) => {
            const [notificationResult, countResult] =
              await Promise.all([
                notificationService.getAll(vehicle.id, {
                  unreadOnly: false,
                  page: 0,
                  size: 100
                }),
                notificationService.getUnreadCount(vehicle.id)
              ]);

            const notifications = extractArray(notificationResult);

            const unreadCount =
              typeof countResult?.unreadCount === "number"
                ? countResult.unreadCount
                : notifications.filter(
                    (notification) =>
                      !(notification.read ?? notification.isRead ?? false)
                  ).length;

            return notifications.map((notification) => ({
              ...notification,
              _vehicleId: vehicle.id,
              _vehicleLabel: getVehicleLabel(vehicle),
              _unreadCount: unreadCount
            }));
          })
      );

      const successfulResults = results
        .filter((result) => result.status === "fulfilled")
        .flatMap((result) => result.value);

      const failedResults = results.filter(
        (result) => result.status === "rejected"
      );

      const sortedNotifications = successfulResults.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );

      setItems(sortedNotifications);

      if (failedResults.length === results.length && results.length > 0) {
        setError(
          getErrorMessage(failedResults[0].reason)
        );
      } else if (failedResults.length > 0) {
        setError(
          "Some vehicle notifications could not be loaded."
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(vehicleId, notificationId) {
    try {
      await notificationService.markRead(
        vehicleId,
        notificationId
      );

      setItems((current) =>
        current.map((item) =>
          item.id === notificationId &&
          item._vehicleId === vehicleId
            ? { ...item, read: true }
            : item
        )
      );
    } catch (err) {
      setError(
        getErrorMessage(err) ||
          "Unable to mark notification as read."
      );
    }
  }

  async function markAllRead() {
    const unreadVehicleIds = [
      ...new Set(
        items
          .filter(
            (item) => !(item.read ?? item.isRead ?? false)
          )
          .map((item) => item._vehicleId)
      )
    ];

    if (unreadVehicleIds.length === 0) return;

    setActionLoading(true);
    setError("");

    try {
      await Promise.all(
        unreadVehicleIds.map((vehicleId) =>
          notificationService.markAllRead(vehicleId)
        )
      );

      setItems((current) =>
        current.map((item) => ({
          ...item,
          read: true
        }))
      );
    } catch (err) {
      setError(getErrorMessage(err));
      await load(true);
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return <Loading message="Loading notifications..." />;
  }

  const unreadCount = items.filter(
    (item) => !(item.read ?? item.isRead ?? false)
  ).length;

  const criticalCount = items.filter(
    (item) => getSeverity(item.severity) === "critical"
  ).length;

  const warningCount = items.filter(
    (item) => getSeverity(item.severity) === "warning"
  ).length;

  const healthyCount = items.filter(
    (item) => getSeverity(item.severity) === "healthy"
  ).length;

  return (
    <div className="content-page notifications-page">

      <div className="page-heading notifications-heading">
        <div>
          <span className="eyebrow">
            VEHICLE COMMUNICATIONS
          </span>

          <h1>Notifications</h1>

          <p>
            Stay updated with health assessments and vehicle alerts
            across your registered vehicles.
          </p>
        </div>

        <div className="notifications-heading-actions">
          <button
            type="button"
            className="notification-refresh-button"
            onClick={() => load(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "notification-spinning" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            className="notification-mark-all-button"
            onClick={markAllRead}
            disabled={unreadCount === 0 || actionLoading}
          >
            <CheckCheck size={16} />
            {actionLoading ? "Updating..." : "Mark all read"}
          </button>
        </div>
      </div>

      <ErrorMessage
        message={error}
        onRetry={() => load(true)}
      />

      <div className="notification-summary">

        <article className="notification-summary-card">
          <div className="notification-summary-icon total">
            <Bell size={20} />
          </div>

          <div>
            <span>Total notifications</span>
            <strong>{items.length}</strong>
          </div>
        </article>

        <article className="notification-summary-card">
          <div className="notification-summary-icon unread">
            <Bell size={20} />
          </div>

          <div>
            <span>Unread</span>
            <strong>{unreadCount}</strong>
          </div>
        </article>

        <article className="notification-summary-card">
          <div className="notification-summary-icon critical">
            <ShieldAlert size={20} />
          </div>

          <div>
            <span>Critical</span>
            <strong>{criticalCount}</strong>
          </div>
        </article>

        <article className="notification-summary-card">
          <div className="notification-summary-icon warning">
            <AlertTriangle size={20} />
          </div>

          <div>
            <span>Warnings</span>
            <strong>{warningCount}</strong>
          </div>
        </article>

        <article className="notification-summary-card">
          <div className="notification-summary-icon healthy">
            <ShieldCheck size={20} />
          </div>

          <div>
            <span>Healthy</span>
            <strong>{healthyCount}</strong>
          </div>
        </article>

      </div>

      <section className="notifications-section">

        <div className="notifications-section-heading">
          <div>
            <h2>All notifications</h2>
            <p>
              {vehicles.length} registered vehicle
              {vehicles.length === 1 ? "" : "s"}
            </p>
          </div>

          <span className="notification-count">
            {items.length} records
          </span>
        </div>

        {items.length > 0 ? (
          <div className="notification-list">

            {items.map((item, index) => {
              const id = item.id ?? item.notificationId;

              const read =
                item.read ?? item.isRead ?? false;

              const severity = getSeverity(item.severity);

              return (
                <article
                  className={`notification-card notification-${severity} ${
                    read ? "is-read" : "is-unread"
                  }`}
                  key={`${item._vehicleId}-${id ?? index}`}
                >
                  <div className={`notification-type-icon ${severity}`}>
                    {severity === "critical" ? (
                      <ShieldAlert size={21} />
                    ) : severity === "warning" ? (
                      <AlertTriangle size={21} />
                    ) : (
                      <ShieldCheck size={21} />
                    )}
                  </div>

                  <div className="notification-content">

                    <div className="notification-title-row">
                      <strong>
                        {item.title || "Vehicle notification"}
                      </strong>

                      <span className={`notification-severity ${severity}`}>
                        {item.severity || "HEALTHY"}
                      </span>
                    </div>

                    <p>
                      {item.message ||
                        item.description ||
                        "No message content."}
                    </p>

                    <div className="notification-metadata">
                      <span>{item._vehicleLabel}</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>

                  </div>

                  <div className="notification-actions">

                    {!read && id != null && (
                      <button
                        type="button"
                        className="notification-read-button"
                        onClick={() =>
                          markRead(item._vehicleId, id)
                        }
                      >
                        <Check size={15} />
                        Mark read
                      </button>
                    )}

                    {read && (
                      <span className="notification-read-label">
                        <Check size={15} />
                        Read
                      </span>
                    )}

                  </div>
                </article>
              );
            })}

          </div>
        ) : (
          <div className="notification-empty-state">
            <div className="notification-empty-icon">
              <Bell size={32} />
            </div>

            <h3>No notifications</h3>

            <p>
              {vehicles.length === 0
                ? "No registered vehicles were found for your account."
                : "Your registered vehicles have no notification records yet."}
            </p>

            <button
              type="button"
              className="notification-refresh-button"
              onClick={() => load(true)}
              disabled={refreshing}
            >
              <RefreshCw size={15} />
              Refresh notifications
            </button>
          </div>
        )}

      </section>
    </div>
  );
}
