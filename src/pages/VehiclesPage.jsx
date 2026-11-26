
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CarFront, Plus, RefreshCw } from "lucide-react";
import "../styles/VehiclesPage.css";

import { vehicleService } from "../api/services";
import VehicleCard from "../components/VehicleCard";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

function getItems(result) {
  if (Array.isArray(result)) return result;

  return (
    result?.content ||
    result?.vehicles ||
    result?.items ||
    result?.data ||
    []
  );
}

export default function VehiclesPage() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    model: "",
    vin: "",
    registrationNumber: ""
  });

  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError("");

    try {
      const result = await vehicleService.getMine();
      setVehicles(getItems(result));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load vehicles."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      await vehicleService.create(form);

      setForm({
        model: "",
        vin: "",
        registrationNumber: ""
      });

      setShowForm(false);

      await load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Vehicle registration failed."
      );
    } finally {
      setSaving(false);
    }
  }

  function openVehicle(vehicle) {
    const vehicleCode = vehicle?.vehicleId;

    if (!vehicleCode) {
      setError("Vehicle identification code is unavailable.");
      return;
    }

    navigate(`/vehicles/${encodeURIComponent(vehicleCode)}`, {
      state: { vehicle }
    });
  }

  if (loading) {
    return <Loading message="Loading your vehicles..." />;
  }

  return (
    <div className="content-page vehicles-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">GARAGE MANAGEMENT</span>

          <h1>My Vehicles</h1>

          <p>
            View and manage vehicles linked to your account.
          </p>
        </div>

        <div className="heading-actions">
          <button
            className="secondary-button"
            onClick={load}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus size={17} />
            Register vehicle
          </button>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={load} />

      {showForm && (
        <form className="form-panel" onSubmit={submit}>
          <h2>Register a vehicle</h2>

          <label>Vehicle model</label>

          <input
            value={form.model}
            onChange={(event) =>
              setForm({
                ...form,
                model: event.target.value
              })
            }
            placeholder="Enter model"
            required
          />

          <label>VIN</label>

          <input
            value={form.vin}
            onChange={(event) =>
              setForm({
                ...form,
                vin: event.target.value
              })
            }
            placeholder="Vehicle identification number"
            required
          />

          <label>Registration number</label>

          <input
            value={form.registrationNumber}
            onChange={(event) =>
              setForm({
                ...form,
                registrationNumber: event.target.value
              })
            }
            placeholder="Registration number"
          />

          <button
            className="primary-button"
            disabled={saving}
          >
            {saving ? "Saving..." : "Submit registration"}
          </button>
        </form>
      )}

      {vehicles.length ? (
        <div className="vehicle-grid">
          {vehicles.map((vehicle, index) => (
            <VehicleCard
              key={vehicle.id ?? vehicle.vehicleId ?? index}
              vehicle={vehicle}
              onSelect={openVehicle}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <CarFront size={38} />

          <h3>Your garage is empty</h3>

          <p>Register a vehicle to see it here.</p>
        </div>
      )}
    </div>
  );
}
