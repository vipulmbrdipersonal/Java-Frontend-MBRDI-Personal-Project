
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CarFront,
  Gauge,
  Fuel,
  Settings2,
  Users,
  Zap,
  CalendarDays,
  IndianRupee,
  Activity
} from "lucide-react";

import {
  vehicleService,
  catalogService
} from "../api/services";

import Loading from "../components/Loading";
import "../styles/VehicleDetailsPage.css";

const LOCAL_VEHICLE_IMAGES = {
  "c-class": "/assets/images/c-class.jpg",
  "e-class": "/assets/images/e-class.jpg",
  glc: "/assets/images/glc.jpg",
  eqs: "/assets/images/eqs.jpg"
};

function normalize(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function getLocalVehicleImage(vehicle, catalogModel) {
  const modelName = [
    catalogModel?.modelName,
    vehicle?.model,
    vehicle?.modelName,
    vehicle?.name
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (modelName.includes("c-class") || modelName.includes("c class")) {
    return LOCAL_VEHICLE_IMAGES["c-class"];
  }

  if (modelName.includes("e-class") || modelName.includes("e class")) {
    return LOCAL_VEHICLE_IMAGES["e-class"];
  }

  if (modelName.includes("glc")) {
    return LOCAL_VEHICLE_IMAGES.glc;
  }

  if (modelName.includes("eqs")) {
    return LOCAL_VEHICLE_IMAGES.eqs;
  }

  return null;
}

function getCatalogItems(result) {
  if (Array.isArray(result)) return result;

  return (
    result?.content ||
    result?.models ||
    result?.items ||
    result?.data ||
    []
  );
}

async function findCatalogModel(vehicle) {
  const modelId = vehicle?.modelId;

  if (modelId) {
    try {
      const model = await catalogService.getById(modelId);

      if (model?.id) return model;
    } catch {
      // Continue to model-code lookup.
    }

    try {
      const model = await catalogService.getByCode(modelId);

      if (model?.id) return model;
    } catch {
      // Continue to name-based matching.
    }
  }

  const result = await catalogService.getAll();
  const models = getCatalogItems(result);

  const registeredModel = normalize(vehicle?.model);
  const registeredYear = vehicle?.modelYear;

  return (
    models.find((model) => {
      const sameCode =
        model.modelCode &&
        normalize(model.modelCode) === normalize(modelId);

      const sameName =
        normalize(model.modelName) === registeredModel;

      const sameYear =
        !registeredYear ||
        !model.modelYear ||
        Number(model.modelYear) === Number(registeredYear);

      return sameCode || (sameName && sameYear);
    }) ||
    models.find(
      (model) =>
        normalize(model.modelName) === registeredModel
    ) ||
    null
  );
}

function Specification({ icon: Icon, label, value }) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return (
    <div className="vehicle-specification">
      <div className="vehicle-spec-icon">
        <Icon size={19} />
      </div>

      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

export default function VehicleDetailsPage() {
  const { vehicleId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(
    location.state?.vehicle || null
  );

  const [catalogModel, setCatalogModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      setLoading(true);
      setError("");

      try {
        let registeredVehicle = location.state?.vehicle || null;

        if (!registeredVehicle) {
          registeredVehicle =
            await vehicleService.getById(vehicleId);
        }

        if (cancelled) return;

        setVehicle(registeredVehicle);

        try {
          const model = await findCatalogModel(
            registeredVehicle
          );

          if (!cancelled) {
            setCatalogModel(model);
          }
        } catch (catalogError) {
          console.error(
            "Catalog model lookup failed:",
            catalogError
          );

          if (!cancelled) {
            setCatalogModel(null);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            err.message ||
            "Unable to load vehicle details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDetails();

    return () => {
      cancelled = true;
    };
  }, [vehicleId, location.state]);

  if (loading) {
    return (
      <Loading message="Loading vehicle details..." />
    );
  }

  if (error || !vehicle) {
    return (
      <div className="vehicle-details-page">
        <button
          className="vehicle-back-button"
          onClick={() => navigate("/vehicles")}
        >
          <ArrowLeft size={17} />
          Back to My Vehicles
        </button>

        <div className="vehicle-details-error">
          {error || "Vehicle information is unavailable."}
        </div>
      </div>
    );
  }

  const name =
    catalogModel?.modelName ||
    vehicle.model ||
    "Mercedes-Benz Vehicle";

  const image =
    catalogModel?.imageUrl ||
    getLocalVehicleImage(vehicle, catalogModel);

  const features = Array.isArray(catalogModel?.features)
    ? catalogModel.features
    : [];

  const modelYear =
    vehicle.modelYear || catalogModel?.modelYear;

  return (
    <div className="vehicle-details-page">
      <button
        className="vehicle-back-button"
        onClick={() => navigate("/vehicles")}
      >
        <ArrowLeft size={17} />
        Back to My Vehicles
      </button>

      <section className="vehicle-details-hero">
        <div className="vehicle-details-hero-content">
          <span className="eyebrow">
            MERCEDES-BENZ VEHICLE PROFILE
          </span>

          <h1>{name}</h1>

          <p>
            {catalogModel?.description ||
              "Your registered Mercedes-Benz vehicle."}
          </p>

          <div className="vehicle-details-meta">
            <span>{modelYear || "Year unavailable"}</span>
            <span>{vehicle.status || "Registered"}</span>

            {vehicle.selectedColor && (
              <span>Colour: {vehicle.selectedColor}</span>
            )}
          </div>
        </div>

        <div className="vehicle-details-image">
          {image ? (
            <img
              src={image}
              alt={`Mercedes-Benz ${name}`}
              onError={(event) => {
                const localImage = getLocalVehicleImage(
                  vehicle,
                  catalogModel
                );

                if (
                  localImage &&
                  event.currentTarget.src !==
                    new URL(localImage, window.location.origin).href
                ) {
                  event.currentTarget.src = localImage;
                } else {
                  event.currentTarget.style.display = "none";
                }
              }}
            />
          ) : (
            <CarFront size={110} strokeWidth={1} />
          )}
        </div>
      </section>

      <section className="vehicle-details-section">
        <div className="vehicle-section-heading">
          <span className="eyebrow">REGISTRATION</span>
          <h2>Vehicle information</h2>
        </div>

        <div className="vehicle-details-grid">
          <Specification
            icon={CarFront}
            label="Vehicle code"
            value={vehicle.vehicleId || vehicle.vehicleCode}
          />

          <Specification
            icon={CarFront}
            label="VIN"
            value={vehicle.vin}
          />

          <Specification
            icon={CalendarDays}
            label="Model year"
            value={modelYear}
          />

          <Specification
            icon={Activity}
            label="Status"
            value={vehicle.status}
          />

          <Specification
            icon={CarFront}
            label="Make"
            value={vehicle.make}
          />

          <Specification
            icon={CarFront}
            label="Model code"
            value={catalogModel?.modelCode}
          />

          <Specification
            icon={CarFront}
            label="Selected colour"
            value={vehicle.selectedColor}
          />

          <Specification
            icon={Activity}
            label="Purchase ID"
            value={vehicle.purchaseId}
          />

          <Specification
            icon={Users}
            label="Current owner"
            value={vehicle.ownerEmail || vehicle.currentOwnerEmail}
          />
        </div>
      </section>

      {catalogModel && (
        <>
          <section className="vehicle-details-section">
            <div className="vehicle-section-heading">
              <span className="eyebrow">
                TECHNICAL INFORMATION
              </span>

              <h2>Vehicle specifications</h2>
            </div>

            <div className="vehicle-details-grid">
              <Specification
                icon={Fuel}
                label="Fuel type"
                value={catalogModel.fuelType}
              />

              <Specification
                icon={Settings2}
                label="Transmission"
                value={catalogModel.transmission}
              />

              <Specification
                icon={Gauge}
                label="Engine"
                value={catalogModel.engine}
              />

              <Specification
                icon={Gauge}
                label="Engine capacity"
                value={catalogModel.engineCapacity}
              />

              <Specification
                icon={Zap}
                label="Power"
                value={catalogModel.power}
              />

              <Specification
                icon={Gauge}
                label="Torque"
                value={catalogModel.torque}
              />

              <Specification
                icon={Gauge}
                label="Top speed"
                value={catalogModel.topSpeed}
              />

              <Specification
                icon={Activity}
                label="Acceleration"
                value={catalogModel.acceleration}
              />

              <Specification
                icon={CarFront}
                label="Drivetrain"
                value={catalogModel.drivetrain}
              />

              <Specification
                icon={Gauge}
                label="Mileage"
                value={catalogModel.mileage}
              />

              <Specification
                icon={Users}
                label="Seating capacity"
                value={catalogModel.seatingCapacity}
              />

              <Specification
                icon={CarFront}
                label="Boot space"
                value={catalogModel.bootSpace}
              />

              <Specification
                icon={IndianRupee}
                label="Price"
                value={
                  catalogModel.price != null
                    ? `${catalogModel.currency || "INR"} ${catalogModel.price}`
                    : null
                }
              />
            </div>
          </section>

          {features.length > 0 && (
            <section className="vehicle-details-section">
              <div className="vehicle-section-heading">
                <span className="eyebrow">
                  EQUIPMENT AND TECHNOLOGY
                </span>

                <h2>Vehicle features</h2>
              </div>

              <div className="vehicle-features-grid">
                {features.map((feature, index) => (
                  <div
                    className="vehicle-feature"
                    key={`${feature}-${index}`}
                  >
                    <span className="vehicle-feature-check">
                      ✓
                    </span>

                    {feature}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {!catalogModel && (
        <div className="vehicle-catalog-notice">
          <h3>Catalog specifications unavailable</h3>

          <p>
            Your vehicle registration was loaded successfully,
            but no matching catalog model was found. The
            registration information above is still available.
          </p>
        </div>
      )}
    </div>
  );
}
