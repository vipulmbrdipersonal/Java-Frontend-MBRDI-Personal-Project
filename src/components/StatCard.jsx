
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import "../styles/StatCard.css";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "silver",
  onClick,
  ariaLabel
}) {
  return (
    <motion.button
      type="button"
      className={`stat-card stat-${accent} stat-card-button`}
      onClick={onClick}
      disabled={!onClick}
      aria-label={ariaLabel || `${title}: ${value ?? "—"}`}
      whileHover={onClick ? { y: -5, scale: 1.015 } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>

        {Icon && (
          <span className="stat-card-icon">
            <Icon size={21} strokeWidth={2.1} />
          </span>
        )}
      </div>

      <div className="stat-value">{value ?? "—"}</div>

      {subtitle && (
        <div className="stat-subtitle">{subtitle}</div>
      )}

      {onClick && (
        <span className="stat-card-action" aria-hidden="true">
          <ArrowUpRight size={17} />
        </span>
      )}
    </motion.button>
  );
}
