
import { Link } from "react-router-dom";
import { CircleAlert } from "lucide-react";
import "../styles/NotFoundPage.css";

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <CircleAlert size={42} />
      <span className="eyebrow">404 — PAGE NOT FOUND</span>
      <h1>This destination is unavailable.</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/" className="primary-button">Return to dashboard</Link>
    </div>
  );
}
