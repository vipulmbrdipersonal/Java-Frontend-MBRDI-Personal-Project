import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

import "./styles/global.css";
import "./styles/login.css";
import "./styles/signup.css";
import "./styles/layout.css";
import "./styles/dashboard.css";
import "./styles/pages.css";
import "./styles/settings.css";
import "./styles/theme.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);