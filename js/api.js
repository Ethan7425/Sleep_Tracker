import { MIN_API_VERSION, PREFS_API_VERSION, REQUEST_TIMEOUT_MS, SCRIPT_URL } from "./config.js";
import { KEYS, readJson, remove, writeJson } from "./storage.js";

const OUTDATED_MESSAGE =
  "The Apps Script backend is out of date. In Apps Script: Deploy → Manage deployments → Edit → Version: New version → Deploy.";

// kind: "network" (couldn't reach the server, safe to retry later),
// "auth" (session gone, log in again), "outdated" (backend needs a
// redeploy) or "server" (the server rejected the request).
export class ApiError extends Error {
  constructor(message, kind, code = "") {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.code = code;
  }
}

let auth = readJson(KEYS.auth, null);
let onAuthLost = () => {};

export function getAuth() {
  return auth?.profile ? auth : null;
}

// v1 kept the raw PIN on the device. It's exchanged for a session token
// on first launch and then forgotten.
export function hasLegacyAuth() {
  return Boolean(auth?.profile && auth?.pin && !auth?.token);
}

export function setAuthLostHandler(handler) {
  onAuthLost = handler;
}

function saveAuth(next) {
  auth = next;
  if (next) writeJson(KEYS.auth, next);
  else remove(KEYS.auth);
}

let serverVersion = null;

// The API version the backend last reported, or null before the first call.
export function getServerVersion() {
  return serverVersion;
}

async function post(payload, minVersion = MIN_API_VERSION) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(SCRIPT_URL, {
      method: "POST",
      // text/plain keeps this a "simple" request so Apps Script doesn't
      // need to answer a CORS preflight (which it can't).
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch {
    throw new ApiError(
      navigator.onLine ? "Couldn't reach the server. Try again in a moment." : "You're offline.",
      "network"
    );
  } finally {
    clearTimeout(timeout);
  }

  let result;
  try {
    result = JSON.parse(await response.text());
  } catch {
    throw new ApiError("The server sent an unexpected response. Try again.", "server");
  }

  serverVersion = result.apiVersion || 1;
  if (serverVersion < minVersion) {
    throw new ApiError(OUTDATED_MESSAGE, "outdated");
  }

  if (!result.success) {
    throw new ApiError(result.message || "Something went wrong.", result.code === "AUTH" ? "auth" : "server", result.code);
  }

  return result;
}

async function authed(action, data = {}, minVersion = MIN_API_VERSION) {
  if (!auth?.token) {
    throw new ApiError("Please log in again.", "auth");
  }

  try {
    return await post({ action, profile: auth.profile, token: auth.token, ...data }, minVersion);
  } catch (error) {
    if (error.kind === "auth") {
      saveAuth(null);
      onAuthLost(error.message);
    }
    throw error;
  }
}

export async function login(profile, pin, { create = false } = {}) {
  const result = await post({ action: create ? "createProfile" : "loginProfile", profile, pin });
  saveAuth({ profile: result.profile || profile, token: result.token });
  return getAuth();
}

export async function upgradeLegacyAuth() {
  const { profile, pin } = auth;
  try {
    return await login(profile, pin);
  } catch (error) {
    // A wrong/old PIN means the stored one is useless; anything else
    // (offline, outdated backend) keeps it so we can try again next launch.
    if (error.kind === "server") saveAuth(null);
    throw error;
  }
}

export async function logout() {
  const token = auth?.token;
  saveAuth(null);
  if (token) {
    post({ action: "logout", token }).catch(() => {});
  }
}

export const ping = () => post({ action: "ping" });
export const fetchEntries = () => authed("getSleepEntries");
export const addEntry = (entry) => authed("addSleepEntry", entry);
export const updateEntry = (entry) => authed("updateSleepEntry", entry);
export const deleteEntry = (entryId) => authed("deleteSleepEntry", { entryId });
export const fetchPrefs = () => authed("getPrefs", {}, PREFS_API_VERSION);
export const savePrefs = (prefs) => authed("savePrefs", { prefs }, PREFS_API_VERSION);
