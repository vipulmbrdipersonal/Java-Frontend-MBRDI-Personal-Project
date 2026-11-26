
import axios from "axios";

const TOKEN_KEY = "mercedes_access_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function createClient(baseURL) {
  const client = axios.create({
    baseURL,
    timeout: 15000,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    }
  });

  client.interceptors.request.use((config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        window.dispatchEvent(new Event("mercedes:unauthorized"));
      }

      return Promise.reject(error);
    }
  );

  return client;
}

const env = import.meta.env;

export const authClient = createClient(
  env.VITE_AUTH_SERVICE_URL || "http://localhost:8090"
);

export const catalogClient = createClient(
  env.VITE_CATALOG_SERVICE_URL || "http://localhost:8085"
);

export const vehicleClient = createClient(
  env.VITE_VEHICLE_SERVICE_URL || "http://localhost:8086"
);

export const purchaseClient = createClient(
  env.VITE_PURCHASE_SERVICE_URL || "http://localhost:8087"
);

export const telemetryClient = createClient(
  env.VITE_TELEMETRY_SERVICE_URL || "http://localhost:8081"
);

export const healthClient = createClient(
  env.VITE_HEALTH_SERVICE_URL || "http://localhost:8082"
);

export const notificationClient = createClient(
  env.VITE_NOTIFICATION_SERVICE_URL || "http://localhost:8083"
);

export const dashboardClient = createClient(
  env.VITE_DASHBOARD_SERVICE_URL || "http://localhost:8088"
);
