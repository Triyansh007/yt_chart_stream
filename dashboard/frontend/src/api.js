//dashboard/frontend/src/api.js

const BASE = "/api/v1";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export const api = {
  dashboardState: () => request("/dashboard/state"),
  setScene: (payload) =>
    request("/dashboard/scene", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  streamStatus: () => request("/stream/status"),
  streamStart: (payload) =>
    request("/stream/start", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  streamStop: () =>
    request("/stream/stop", {
      method: "POST",
    }),
  streamUpdate: (payload) =>
    request("/stream/update", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  presetsList: () => request("/presets"),
  presetsSave: (name, payload) =>
    request("/presets", {
      method: "POST",
      body: JSON.stringify({ name, payload }),
    }),
  presetsDelete: (name) =>
    request(`/presets/${name}`, {
      method: "DELETE",
    }),
  marketsList: () => request("/markets"),
};
