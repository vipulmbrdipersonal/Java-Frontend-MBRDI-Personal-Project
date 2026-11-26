
import { motion } from "framer-motion";
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Gauge
} from "lucide-react";

import "../styles/HealthCard.css";

function getHealthStatus(health) {
  const value = String(
    health?.healthStatus ||
    health?.status ||
    health?.overallStatus ||
    "Unknown"
  ).toUpperCase();

  if (value.includes("CRITICAL")) return "critical";
  if (value.includes("WARNING")) return "warning";

  if (
    value.includes("HEALTHY") ||
    value.includes("GOOD") ||
    value.includes("EXCELLENT") ||
    value.includes("NORMAL")
  ) {
    return "healthy";
  }

  return "unknown";
}

function getStatusLabel(status) {
  return {
    critical: "CRITICAL",
    warning: "WARNING",
    healthy: "HEALTHY",
    unknown: "UNKNOWN"
  }[status];
}

function getStatusIcon(status) {
  if (status === "critical") return ShieldAlert;
  if (status === "warning") return AlertTriangle;
  if (status === "healthy") return ShieldCheck;
  return Activity;
}

function getHealthDescription(health) {
  if (Array.isArray(health?.issues) && health.issues.length > 0) {
    return health.issues.join(" · ");
  }

  return (
    health?.issueSummary ||
    health?.message ||
    health?.description ||
    "No additional health information available."
  );
}

export default function HealthCard({ health }) {
  const status = getHealthStatus(health);
  const score = health?.healthScore ?? health?.score ?? null;

  const numericScore =
    score !== null && Number.isFinite(Number(score))
      ? Math.max(0, Math.min(100, Number(score)))
      : null;

  const StatusIcon = getStatusIcon(status);

  const vehicleLabel = health?.vin
    ? `VIN: ${health.vin}`
    : health?.vehicleId
      ? `Vehicle ID: ${health.vehicleId}`
      : "Latest vehicle assessment";

  return (
    <motion.article
      className={`health-card health-card--${status}`}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
    >
      <div className="health-card-heading">
        <div>
          <span className="health-card-eyebrow">VEHICLE HEALTH</span>
          <h3>Health assessment</h3>
        </div>

        <motion.span
          className="health-card-main-icon"
          animate={
            status === "critical"
              ? { scale: [1, 1.12, 1] }
              : { y: [0, -2, 0] }
          }
          transition={{
            duration: status === "critical" ? 1.2 : 2.5,
            repeat: Infinity
          }}
        >
          <StatusIcon size={23} />
        </motion.span>
      </div>

      <div className="health-card-score-section">
        <div
          className="health-score-ring"
          style={{
            "--health-progress": `${numericScore ?? 0}%`
          }}
        >
          <div className="health-score-ring-inner">
            <strong>{numericScore ?? "—"}</strong>
            <span>{numericScore !== null ? "OUT OF 100" : "NO SCORE"}</span>
          </div>
        </div>

        <div className="health-card-status-info">
          <span className={`health-status-badge health-status-badge--${status}`}>
            <StatusIcon size={14} />
            {getStatusLabel(status)}
          </span>

          <span className="health-card-status-caption">
            {status === "healthy" && "All monitored systems look good"}
            {status === "warning" && "Attention may be required"}
            {status === "critical" && "Immediate attention required"}
            {status === "unknown" && "Assessment information unavailable"}
          </span>
        </div>
      </div>

      <div className="health-status">
        <Gauge size={15} />
        <span>{vehicleLabel}</span>
      </div>

      <p className="health-card-description">
        {getHealthDescription(health)}
      </p>
    </motion.article>
  );
}
