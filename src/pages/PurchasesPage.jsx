
import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import "../styles/PurchasesPage.css";
import { purchaseService } from "../api/services";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

export default function PurchasesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      const result = await purchaseService.getMine();
      setItems(
        Array.isArray(result)
          ? result
          : result?.content || result?.purchases || result?.items || result?.data || []
      );
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to load purchases.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loading message="Loading purchase history..." />;

  return (
    <div className="content-page purchases-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">OWNERSHIP RECORDS</span>
          <h1>Purchases</h1>
          <p>Purchase history returned by the purchase service.</p>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={load} />

      {items.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Vehicle</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id ?? item.purchaseId ?? index}>
                  <td>{item.id ?? item.purchaseId ?? "—"}</td>
                  <td>{item.vehicleModel || item.model || item.vehicleId || "—"}</td>
                  <td>{item.purchaseDate || item.createdAt || "—"}</td>
                  <td>{item.amount ?? item.totalAmount ?? "—"}</td>
                  <td><span className="status-pill">{item.status || "Unknown"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <ShoppingBag size={36} />
          <h3>No purchases returned</h3>
          <p>Your purchase records will appear here when available.</p>
        </div>
      )}
    </div>
  );
}
