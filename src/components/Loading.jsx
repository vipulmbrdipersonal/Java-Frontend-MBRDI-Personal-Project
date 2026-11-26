
import { LoaderCircle } from "lucide-react";

export default function Loading({ message = "Loading vehicle data..." }) {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle className="spin" size={25} />
      <span>{message}</span>
    </div>
  );
}
