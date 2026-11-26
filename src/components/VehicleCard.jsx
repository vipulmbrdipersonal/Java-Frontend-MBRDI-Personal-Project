
import { motion } from "framer-motion";
import {
  ChevronRight,
  CarFront,
  Gauge,
  CalendarDays,
  Sparkles
} from "lucide-react";

import "../styles/VehicleCard.css";

const VEHICLE_IMAGES = {
  "c-class": "/assets/images/c-class.jpg",
  "e-class": "/assets/images/e-class.jpg",
  glc: "/assets/images/glc.jpg",
  eqs: "/assets/images/eqs.jpg"
};

function getVehicleImage(vehicle) {
  const model = [
    vehicle?.modelName,
    vehicle?.model,
    vehicle?.name
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (model.includes("c-class") || model.includes("c class")) {
    return VEHICLE_IMAGES["c-class"];
  }

  if (model.includes("e-class") || model.includes("e class")) {
    return VEHICLE_IMAGES["e-class"];
  }

  if (model.includes("glc")) return VEHICLE_IMAGES.glc;
  if (model.includes("eqs")) return VEHICLE_IMAGES.eqs;

  return null;
}

export default function VehicleCard({ vehicle, onSelect }) {
  const name =
    vehicle?.model ||
    vehicle?.modelName ||
    vehicle?.name ||
    "Mercedes-Benz Vehicle";

  const registration =
    vehicle?.vehicleId ||
    vehicle?.vehicleCode ||
    vehicle?.registrationNumber ||
    vehicle?.vin ||
    "Registration unavailable";

  const status = vehicle?.status || "Registered";
  const image = getVehicleImage(vehicle);

  const handleSelect = () => {
    onSelect?.(vehicle);
  };

  return (
    <motion.article
      className="vehicle-card"
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${name}`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleSelect();
        }
      }}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
    >
      <div className="vehicle-image">
        {image ? (
          <img
            src={image}
            alt={`Mercedes-Benz ${name}`}
            className="vehicle-card-photo"
            loading="lazy"
          />
        ) : (
          <div className="vehicle-image-placeholder">
            <CarFront size={66} strokeWidth={1.2} />
            <span>Mercedes-Benz</span>
          </div>
        )}

        <span className="vehicle-image-caption">
          <Sparkles size={12} />
          VEHICLE PROFILE
        </span>

        <span className="vehicle-image-brand">
          Mercedes-Benz
        </span>
      </div>

      <div className="vehicle-card-content">
        <div className="vehicle-card-main">
          <span className="eyebrow">MERCEDES-BENZ</span>

          <h3>{name}</h3>

          <p className="vehicle-registration">
            <Gauge size={14} />
            {registration}
          </p>

          {vehicle?.modelYear && (
            <p className="vehicle-card-year">
              <CalendarDays size={14} />
              Model year {vehicle.modelYear}
            </p>
          )}
        </div>

        <div className="vehicle-card-footer">
          <span className="status-pill">
            <span className="status-dot" />
            {status}
          </span>

          <span className="vehicle-open">
            View details
            <ChevronRight size={16} />
          </span>
        </div>
      </div>
    </motion.article>
  );
}
