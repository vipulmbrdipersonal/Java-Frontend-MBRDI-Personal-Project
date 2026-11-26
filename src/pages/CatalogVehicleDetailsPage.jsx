
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CarFront,
  CreditCard,
  LoaderCircle,
  ShoppingBag
} from "lucide-react";

import { catalogService, purchaseService } from "../api/services";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import "../styles/CatalogVehicleDetailsPage.css";

const VEHICLE_IMAGES = {
  "c-class": "/assets/images/c-class.jpg",
  "e-class": "/assets/images/e-class.jpg",
  glc: "/assets/images/glc.jpg",
  eqs: "/assets/images/eqs.jpg"
};

const PAYMENT_METHODS = [
  { value: "CARD", label: "Credit / Debit Card" },
  { value: "UPI", label: "UPI" },
  { value: "NET_BANKING", label: "Net Banking" }
];

const DEFAULT_COLORS = [
  "Obsidian Black",
  "Polar White",
  "Selenite Grey",
  "High-Tech Silver"
];

function getVehicleName(vehicle) {
  return (
    vehicle?.modelName ||
    vehicle?.model ||
    vehicle?.name ||
    "Mercedes-Benz"
  );
}

function getVehicleImage(vehicle) {
  const name = getVehicleName(vehicle).toLowerCase();

  if (name.includes("c-class") || name.includes("c class")) {
    return VEHICLE_IMAGES["c-class"];
  }

  if (name.includes("e-class") || name.includes("e class")) {
    return VEHICLE_IMAGES["e-class"];
  }

  if (name.includes("glc")) {
    return VEHICLE_IMAGES.glc;
  }

  if (name.includes("eqs")) {
    return VEHICLE_IMAGES.eqs;
  }

  return null;
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Price unavailable";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

function getSpecifications(vehicle) {
  return [
    ["Model year", vehicle.modelYear],
    ["Category", vehicle.category],
    ["Fuel type", vehicle.fuelType],
    ["Transmission", vehicle.transmission],
    ["Engine", vehicle.engine],
    ["Engine capacity", vehicle.engineCapacity],
    ["Power", vehicle.power],
    ["Torque", vehicle.torque],
    ["Top speed", vehicle.topSpeed],
    ["Acceleration", vehicle.acceleration],
    ["Drivetrain", vehicle.drivetrain],
    ["Mileage", vehicle.mileage],
    ["Seating capacity", vehicle.seatingCapacity],
    ["Boot space", vehicle.bootSpace]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
}

export default function CatalogVehicleDetailsPage() {
  const { modelId } = useParams();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedColor, setSelectedColor] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CARD");

  const [purchasing, setPurchasing] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");
  const [purchaseResult, setPurchaseResult] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadVehicle() {
      setLoading(true);
      setError("");

      try {
        const result = await catalogService.getById(modelId);

        if (!active) return;

        const item = result?.vehicle || result?.model || result;
        setVehicle(item);

        const colors =
          item?.availableColors ||
          item?.colors ||
          DEFAULT_COLORS;

        setSelectedColor(
          Array.isArray(colors) && colors.length
            ? typeof colors[0] === "string"
              ? colors[0]
              : colors[0]?.name || ""
            : ""
        );
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load vehicle details."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadVehicle();

    return () => {
      active = false;
    };
  }, [modelId]);

  async function handlePurchase() {
    if (!vehicle?.id) {
      setPurchaseError("Vehicle catalogue ID is missing.");
      return;
    }

    if (!selectedColor.trim()) {
      setPurchaseError("Please select a vehicle colour.");
      return;
    }

    setPurchasing(true);
    setPurchaseError("");
    setPurchaseResult(null);

    try {
      const result = await purchaseService.create({
        vehicleCatalogId: String(vehicle.id),
        paymentMethod,
        selectedColor
      });

      setPurchaseResult(
        result?.purchase || result?.data || result
      );
    } catch (err) {
      setPurchaseError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Purchase could not be completed."
      );
    } finally {
      setPurchasing(false);
    }
  }

  if (loading) {
    return <Loading message="Loading vehicle details..." />;
  }

  if (error || !vehicle) {
    return (
      <div className="content-page">
        <button
          className="catalog-back-button"
          onClick={() => navigate("/catalog")}
        >
          <ArrowLeft size={17} />
          Back to catalogue
        </button>

        <ErrorMessage
          message={error || "Vehicle not found."}
          onRetry={() => navigate(0)}
        />
      </div>
    );
  }

  const name = getVehicleName(vehicle);
  const image = vehicle.imageUrl || getVehicleImage(vehicle);

  const colors =
    vehicle.availableColors ||
    vehicle.colors ||
    DEFAULT_COLORS;

  const specifications = getSpecifications(vehicle);

  const features = Array.isArray(vehicle.features)
    ? vehicle.features
    : [];

  return (
    <div className="content-page catalog-detail-page">
      <button
        className="catalog-back-button"
        onClick={() => navigate("/catalog")}
      >
        <ArrowLeft size={17} />
        Back to catalogue
      </button>

      <div className="catalog-detail-hero">
        <div className="catalog-detail-image">
          {image ? (
            <img
              src={image}
              alt={name}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="catalog-detail-image-placeholder">
              <CarFront size={76} strokeWidth={1} />
              <span>MERCEDES-BENZ</span>
            </div>
          )}

          <span className="catalog-image-label">
            THE MERCEDES-BENZ COLLECTION
          </span>
        </div>

        <div className="catalog-detail-intro">
          <span className="eyebrow">DISCOVER THE DIFFERENCE</span>

          <h1>{name}</h1>

          <p>
            {vehicle.description ||
              "Experience exceptional engineering, comfort and performance."}
          </p>

          <div className="catalog-detail-price">
            {formatPrice(vehicle.price ?? vehicle.basePrice)}
          </div>

          <span className="catalog-price-caption">
            Catalogue listed price
          </span>

          <div className="catalog-model-meta">
            {vehicle.modelYear && (
              <span>Model year: {vehicle.modelYear}</span>
            )}

            {vehicle.category && (
              <span>{vehicle.category}</span>
            )}
          </div>
        </div>
      </div>

      <div className="catalog-detail-layout">
        <section className="catalog-specifications">
          <div className="catalog-section-heading">
            <span className="eyebrow">ENGINEERED TO PERFORM</span>
            <h2>Vehicle specifications</h2>
          </div>

          {specifications.length ? (
            <div className="catalog-spec-grid">
              {specifications.map(([label, value]) => (
                <div className="catalog-spec-item" key={label}>
                  <span>{label}</span>
                  <strong>{String(value)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="catalog-no-data">
              Detailed specifications are not available for this model.
            </p>
          )}

          {features.length > 0 && (
            <div className="catalog-features">
              <h2>Features and equipment</h2>

              <div className="catalog-feature-list">
                {features.map((feature, index) => (
                  <div key={index}>
                    <CheckCircle2 size={17} />
                    <span>
                      {typeof feature === "string"
                        ? feature
                        : feature.name || feature.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="catalog-purchase-panel">
          <span className="eyebrow">MAKE IT YOURS</span>
          <h2>Configure your vehicle</h2>

          <div className="catalog-option-group">
            <label htmlFor="vehicle-color">
              Select exterior colour
            </label>

            <select
              id="vehicle-color"
              value={selectedColor}
              onChange={(event) => setSelectedColor(event.target.value)}
            >
              {colors.map((color, index) => {
                const value =
                  typeof color === "string" ? color : color.name;

                return (
                  <option key={index} value={value}>
                    {value}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="catalog-option-group">
            <label htmlFor="payment-method">
              Payment method
            </label>

            <select
              id="payment-method"
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          <div className="catalog-purchase-summary">
            <span>Vehicle</span>
            <strong>{name}</strong>

            <span>Selected colour</span>
            <strong>{selectedColor || "Not selected"}</strong>

            <span>Amount</span>
            <strong>
              {formatPrice(vehicle.price ?? vehicle.basePrice)}
            </strong>
          </div>

          {purchaseError && (
            <div className="catalog-purchase-error">
              {purchaseError}
            </div>
          )}

          {purchaseResult ? (
            <div className="catalog-purchase-success">
              <CheckCircle2 size={26} />

              <h3>Purchase request completed</h3>

              <p>
                Your purchase has been submitted successfully.
                Your vehicle ownership record will be available
                after vehicle registration processing.
              </p>

              {purchaseResult.purchaseNumber && (
                <p>
                  Reference: <strong>{purchaseResult.purchaseNumber}</strong>
                </p>
              )}

              {purchaseResult.status && (
                <p>
                  Status: <strong>{purchaseResult.status}</strong>
                </p>
              )}

              <button
                className="catalog-purchase-button"
                onClick={() => navigate("/purchases")}
              >
                View my purchases
              </button>
            </div>
          ) : (
            <button
              className="catalog-purchase-button"
              onClick={handlePurchase}
              disabled={purchasing || !selectedColor}
            >
              {purchasing ? (
                <>
                  <LoaderCircle size={18} className="catalog-spinner" />
                  Processing purchase...
                </>
              ) : (
                <>
                  <CreditCard size={18} />
                  Purchase vehicle
                </>
              )}
            </button>
          )}

          <p className="catalog-payment-note">
            <ShoppingBag size={14} />
            Secure purchase processing through Purchase Service.
          </p>
        </aside>
      </div>
    </div>
  );
}
