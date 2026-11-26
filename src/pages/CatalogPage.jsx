
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronRight, CarFront, X } from "lucide-react";

import { catalogService } from "../api/services";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import "../styles/CatalogPage.css";

const VEHICLE_IMAGES = {
  "c-class": "/assets/images/c-class.jpg",
  "e-class": "/assets/images/e-class.jpg",
  glc: "/assets/images/glc.jpg",
  eqs: "/assets/images/eqs.jpg"
};

function getVehicleName(vehicle) {
  return (
    vehicle?.modelName ||
    vehicle?.model ||
    vehicle?.name ||
    "Mercedes-Benz Vehicle"
  );
}

function getVehicleImage(vehicle) {
  if (vehicle?.imageUrl) {
    return vehicle.imageUrl;
  }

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

function getVehicleId(vehicle) {
  return vehicle?.id || vehicle?.modelId || vehicle?.catalogId || null;
}

function extractVehicleList(result) {
  const responseData = result?.data ?? result;

  if (Array.isArray(responseData)) {
    return responseData;
  }

  return (
    responseData?.content ||
    responseData?.vehicles ||
    responseData?.items ||
    responseData?.models ||
    []
  );
}

export default function CatalogPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (searchText = "") => {
    setLoading(true);
    setError("");

    try {
      const searchValue = searchText.trim();

      // Search directly in the Catalog Service database.
      const result = searchValue
        ? await catalogService.search({
            keyword: searchValue
          })
        : await catalogService.getAll();

      const list = extractVehicleList(result);

      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load catalogue."
      );

      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function submit(event) {
    event.preventDefault();
    load(query);
  }

  function clearSearch() {
    setQuery("");
    load("");
  }

  function openVehicle(vehicle) {
    const id = getVehicleId(vehicle);

    if (!id) {
      setError(
        "This catalogue vehicle does not contain a model ID and cannot be opened."
      );
      return;
    }

    navigate(`/catalog/${encodeURIComponent(id)}`);
  }

  return (
    <div className="content-page catalog-page">

      <div className="page-heading">
        <div>
          <span className="eyebrow">DISCOVER THE RANGE</span>

          <h1>Vehicle Catalogue</h1>

          <p>
            Explore Mercedes-Benz models and discover the vehicle
            that matches your style.
          </p>
        </div>
      </div>

      <form
        className="catalog-search-panel"
        onSubmit={submit}
      >
        <Search size={19} />

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search vehicle models..."
          aria-label="Search vehicle models"
        />

        {query && (
          <button
            type="button"
            className="catalog-clear-search"
            onClick={clearSearch}
            aria-label="Clear search"
            title="Clear search"
          >
            <X size={17} />
          </button>
        )}

        <button
          type="submit"
          className="primary-button"
          disabled={loading}
        >
          Search
        </button>
      </form>

      <ErrorMessage
        message={error}
        onRetry={() => load(query)}
      />

      {loading ? (
        <Loading message="Loading vehicle catalogue..." />
      ) : items.length > 0 ? (
        <>
          <div className="catalog-results-heading">
            <span>
              {items.length}{" "}
              {items.length === 1 ? "model" : "models"} found
            </span>
          </div>

          <div className="catalog-grid">

            {items.map((item, index) => {
              const name = getVehicleName(item);
              const image = getVehicleImage(item);
              const modelId = getVehicleId(item);

              return (
                <article
                  className={`catalog-card ${
                    modelId ? "catalog-card-clickable" : ""
                  }`}
                  key={modelId || index}
                  onClick={() => openVehicle(item)}
                  onKeyDown={(event) => {
                    if (
                      modelId &&
                      (event.key === "Enter" || event.key === " ")
                    ) {
                      event.preventDefault();
                      openVehicle(item);
                    }
                  }}
                  role={modelId ? "button" : undefined}
                  tabIndex={modelId ? 0 : undefined}
                  aria-label={
                    modelId
                      ? `View ${name} details`
                      : undefined
                  }
                >

                  <div className="catalog-art">

                    {image && (
                      <img
                        className="catalog-vehicle-photo"
                        src={image}
                        alt={name}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";

                          event.currentTarget.parentElement
                            ?.classList.add("catalog-image-failed");
                        }}
                      />
                    )}

                    <div className="catalog-image-placeholder">
                      <CarFront
                        size={54}
                        strokeWidth={1.1}
                      />

                      <span>MERCEDES-BENZ</span>
                    </div>

                    <span className="catalog-image-caption">
                      MERCEDES-BENZ
                    </span>

                  </div>

                  <div className="catalog-details">

                    <span className="eyebrow">
                      MERCEDES-BENZ
                    </span>

                    <h3>{name}</h3>

                    <p>
                      {item.description ||
                        item.category ||
                        "Discover the Mercedes-Benz experience."}
                    </p>

                    {item.modelYear && (
                      <span className="catalog-model-year">
                        Model year: {item.modelYear}
                      </span>
                    )}

                    <div className="catalog-card-footer">

                      <strong>
                        {formatPrice(
                          item.price ?? item.basePrice
                        )}
                      </strong>

                      <span className="catalog-view-details">
                        View details
                        <ChevronRight size={17} />
                      </span>

                    </div>

                  </div>

                </article>
              );
            })}

          </div>
        </>
      ) : (
        <div className="empty-state">

          <CarFront size={36} />

          <h3>No catalogue vehicles found</h3>

          <p>
            {query
              ? `No models match "${query}". Try C-Class, E-Class, GLC or EQS.`
              : "No vehicles are currently available in the catalogue."}
          </p>

          {query && (
            <button
              type="button"
              className="primary-button"
              onClick={clearSearch}
            >
              Clear search
            </button>
          )}

        </div>
      )}

    </div>
  );
}
