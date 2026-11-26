
import {
  authClient,
  catalogClient,
  vehicleClient,
  purchaseClient,
  telemetryClient,
  healthClient,
  notificationClient,
  dashboardClient
} from "./clients";

import { API } from "./endpoints";

function unwrap(response) {
  return response?.data?.data ?? response?.data;
}

/* =========================================
   AUTH SERVICE
========================================= */

export const authService = {
  async login(payload) {
    const request = {
      identifier: payload.identifier || payload.email,
      password: payload.password
    };

    return unwrap(
      await authClient.post(API.auth.login, request)
    );
  },

  async signup(payload) {
    return unwrap(
      await authClient.post(API.auth.signup, payload)
    );
  },

  async logout() {
    return unwrap(
      await authClient.post(API.auth.logout)
    );
  },

  async me() {
    return unwrap(
      await authClient.get(API.auth.me)
    );
  },

  async updateProfile(payload) {
    return unwrap(
      await authClient.put(API.auth.profile, payload)
    );
  },

  async requestPasswordChangeOtp(currentPassword) {
    return unwrap(
      await authClient.post(
        API.auth.requestPasswordOtp,
        { currentPassword }
      )
    );
  },

  async verifyPasswordChangeOtp(payload) {
    const { otp, currentPassword, newPassword } = payload;

    return unwrap(
      await authClient.put(
        API.auth.verifyPasswordOtp,
        {
          currentPassword,
          newPassword
        },
        { params: { otp } }
      )
    );
  },

  async requestForgotPasswordOtp(email) {
    return unwrap(
      await authClient.post(
        API.auth.requestForgotPasswordOtp,
        { email }
      )
    );
  },

  async verifyForgotPasswordOtp(payload) {
    const { email, otp } = payload;

    return unwrap(
      await authClient.post(
        API.auth.verifyForgotPasswordOtp,
        { email, otp }
      )
    );
  },

  async resetForgottenPassword(payload) {
    const {
      resetToken,
      newPassword,
      confirmPassword
    } = payload;

    return unwrap(
      await authClient.put(
        API.auth.resetForgottenPassword,
        {
          resetToken,
          newPassword,
          confirmPassword
        }
      )
    );
  },

  async uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await authClient.put(
      API.auth.profilePhoto,
      formData,
      {
        headers: {
          "Content-Type": undefined
        },
        timeout: 30000
      }
    );

    return unwrap(response);
  },

  async getProfilePhoto() {
    const response = await authClient.get(
      API.auth.profilePhoto,
      { responseType: "blob" }
    );

    return response.data;
  },

  async downloadProfilePhoto() {
    const response = await authClient.get(
      API.auth.downloadProfilePhoto,
      { responseType: "blob" }
    );

    return {
      blob: response.data,
      contentDisposition:
        response.headers?.["content-disposition"]
    };
  },

  async deleteProfilePhoto() {
    return unwrap(
      await authClient.delete(API.auth.profilePhoto)
    );
  }
};

/* =========================================
   CATALOG SERVICE
========================================= */

export const catalogService = {
  async getAll(params = {}) {
    return unwrap(
      await catalogClient.get(
        API.catalog.vehicles,
        { params }
      )
    );
  },

  async search(params = {}) {
    return unwrap(
      await catalogClient.get(
        API.catalog.search,
        { params }
      )
    );
  },

  async getById(id) {
    return unwrap(
      await catalogClient.get(API.catalog.byId(id))
    );
  },

  async getByCode(code) {
    return unwrap(
      await catalogClient.get(API.catalog.byCode(code))
    );
  },

  async getFilters() {
    return unwrap(
      await catalogClient.get(API.catalog.filters)
    );
  }
};

/* =========================================
   VEHICLE SERVICE
========================================= */

export const vehicleService = {
  async getAll(params = {}) {
    return unwrap(
      await vehicleClient.get(
        API.vehicle.vehicles,
        { params }
      )
    );
  },

  async getMine(params = {}) {
    return unwrap(
      await vehicleClient.get(
        API.vehicle.mine,
        { params }
      )
    );
  },

  async getById(id) {
    return unwrap(
      await vehicleClient.get(API.vehicle.byId(id))
    );
  },

  async create(payload) {
    return unwrap(
      await vehicleClient.post(
        API.vehicle.vehicles,
        payload
      )
    );
  },

  async update(id, payload) {
    return unwrap(
      await vehicleClient.put(
        API.vehicle.byId(id),
        payload
      )
    );
  },

  async remove(id) {
    return unwrap(
      await vehicleClient.delete(API.vehicle.byId(id))
    );
  }
};

/* =========================================
   PURCHASE SERVICE
========================================= */

export const purchaseService = {
  async getAll(params = {}) {
    return unwrap(
      await purchaseClient.get(
        API.purchase.purchases,
        { params }
      )
    );
  },

  async getMine(params = {}) {
    return unwrap(
      await purchaseClient.get(
        API.purchase.mine,
        { params }
      )
    );
  },

  async create(payload) {
    return unwrap(
      await purchaseClient.post(
        API.purchase.purchases,
        payload
      )
    );
  }
};

/* =========================================
   TELEMETRY SERVICE
========================================= */

export const telemetryService = {
  async simulate(vehicleCode) {
    return unwrap(
      await telemetryClient.post(
        API.telemetry.simulate(vehicleCode)
      )
    );
  },

  async getByVehicle(id, params = {}) {
    return unwrap(
      await telemetryClient.get(
        API.telemetry.byVehicle(id),
        { params }
      )
    );
  },

  async getLatest(id) {
    return unwrap(
      await telemetryClient.get(API.telemetry.latest(id))
    );
  }
};

/* =========================================
   HEALTH SERVICE
========================================= */

export const healthService = {
  async getLatest(id) {
    return unwrap(
      await healthClient.get(API.health.latest(id))
    );
  },

  async getByVehicle(id) {
    return unwrap(
      await healthClient.get(API.health.byVehicle(id))
    );
  },

  async getHistory(id, params = {}) {
    return unwrap(
      await healthClient.get(
        API.health.history(id),
        { params }
      )
    );
  },

  async getAlerts(id, params = {}) {
    return unwrap(
      await healthClient.get(
        API.health.alerts(id),
        { params }
      )
    );
  }
};

/* =========================================
   NOTIFICATION SERVICE
========================================= */

export const notificationService = {
  async getAll(vehicleId, params = {}) {
    return unwrap(
      await notificationClient.get(
        API.notification.all(vehicleId),
        { params }
      )
    );
  },

  async getUnreadCount(vehicleId) {
    return unwrap(
      await notificationClient.get(
        API.notification.unreadCount(vehicleId)
      )
    );
  },

  async markRead(vehicleId, notificationId) {
    return unwrap(
      await notificationClient.patch(
        API.notification.markRead(vehicleId, notificationId)
      )
    );
  },

  async markAllRead(vehicleId) {
    return unwrap(
      await notificationClient.patch(
        API.notification.markAllRead(vehicleId)
      )
    );
  }
};

/* =========================================
   DASHBOARD SERVICE
========================================= */

export const dashboardService = {
  async getSummary(params = {}) {
    return unwrap(
      await dashboardClient.get(
        API.dashboard.summary,
        { params }
      )
    );
  },

  async getVehicles(params = {}) {
    return unwrap(
      await dashboardClient.get(
        API.dashboard.vehicles,
        { params }
      )
    );
  },

  async getAlerts(params = {}) {
    return unwrap(
      await dashboardClient.get(
        API.dashboard.alerts,
        { params }
      )
    );
  }
};
