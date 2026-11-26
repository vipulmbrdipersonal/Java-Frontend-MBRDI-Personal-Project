
export const API = {
  /* =========================================
     AUTH SERVICE
  ========================================= */
  auth: {
    login: "/api/auth/login",
    signup: "/api/auth/signup",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
    profile: "/api/auth/profile",

    requestPasswordOtp: "/api/auth/change-password/request-otp",
    verifyPasswordOtp: "/api/auth/change-password/verify-otp",

    requestForgotPasswordOtp: "/api/auth/forgot-password/request-otp",
    verifyForgotPasswordOtp: "/api/auth/forgot-password/verify-otp",
    resetForgottenPassword: "/api/auth/forgot-password/reset",

    profilePhoto: "/api/auth/profile/photo",
    downloadProfilePhoto: "/api/auth/profile/photo/download"
  },

  /* =========================================
     CATALOG SERVICE
  ========================================= */
  catalog: {
    vehicles: "/api/catalog/models",
    search: "/api/catalog/models/search",
    filters: "/api/catalog/filters",

    byId: (id) =>
      `/api/catalog/models/${encodeURIComponent(id)}`,

    byCode: (code) =>
      `/api/catalog/models/code/${encodeURIComponent(code)}`
  },

  /* =========================================
     VEHICLE SERVICE
  ========================================= */
  vehicle: {
    vehicles: "/api/vehicles",
    mine: "/api/vehicles/my",

    byId: (id) =>
      `/api/vehicles/${encodeURIComponent(id)}`
  },

  /* =========================================
     PURCHASE SERVICE
  ========================================= */
  purchase: {
    purchases: "/api/purchases",
    mine: "/api/purchases/my"
  },

  /* =========================================
     TELEMETRY SERVICE
  ========================================= */
  telemetry: {
    simulate: (vehicleCode) =>
      `/api/telemetry/vehicle/${encodeURIComponent(vehicleCode)}/simulate`,

    byVehicle: (id) =>
      `/api/telemetry/vehicle/${encodeURIComponent(id)}/history`,

    latest: (id) =>
      `/api/telemetry/vehicle/${encodeURIComponent(id)}/latest`
  },

  /* =========================================
     HEALTH SERVICE
  ========================================= */
  health: {
    latest: (id) =>
      `/api/health/vehicle/${encodeURIComponent(id)}/latest`,

    byVehicle: (id) =>
      `/api/health/vehicle/${encodeURIComponent(id)}/latest`,

    history: (id) =>
      `/api/health/vehicle/${encodeURIComponent(id)}/history`,

    alerts: (id) =>
      `/api/health/vehicle/${encodeURIComponent(id)}/alerts`
  },

  /* =========================================
     NOTIFICATION SERVICE
  ========================================= */
  notification: {
    all: (vehicleId) =>
      `/api/notifications/vehicle/${encodeURIComponent(vehicleId)}`,

    unreadCount: (vehicleId) =>
      `/api/notifications/vehicle/${encodeURIComponent(vehicleId)}/unread-count`,

    markRead: (vehicleId, notificationId) =>
      `/api/notifications/vehicle/${encodeURIComponent(vehicleId)}/${encodeURIComponent(notificationId)}/read`,

    markAllRead: (vehicleId) =>
      `/api/notifications/vehicle/${encodeURIComponent(vehicleId)}/read-all`
  },

  /* =========================================
     DASHBOARD SERVICE
  ========================================= */
  dashboard: {
    summary: "/api/dashboard/summary",
    vehicles: "/api/dashboard/vehicles",
    alerts: "/api/dashboard/alerts"
  }
};
