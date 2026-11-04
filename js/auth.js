import { login } from "./api.js";
import { $, show, withBusy } from "./ui.js";

const els = {
  view: $("#authView"),
  title: $("#authTitle"),
  description: $("#authDescription"),
  form: $("#authForm"),
  profile: $("#authProfileInput"),
  pin: $("#authPinInput"),
  status: $("#authStatus"),
  submit: $("#authSubmitButton"),
  mode: $("#authModeButton")
};

let mode = "login";
let onSuccess = () => {};

export function initAuth({ onLoggedIn }) {
  onSuccess = onLoggedIn;
  els.form.addEventListener("submit", handleSubmit);
  els.mode.addEventListener("click", () => {
    mode = mode === "login" ? "create" : "login";
    renderMode();
    setStatus("");
    els.pin.value = "";
  });
  renderMode();
}

export function showAuthView(message = "") {
  show(els.view);
  setStatus(message);
  setTimeout(() => (els.profile.value ? els.pin : els.profile).focus(), 50);
}

export function hideAuthView() {
  show(els.view, false);
}

function renderMode() {
  const creating = mode === "create";
  els.title.textContent = creating ? "Create a profile" : "Welcome back";
  els.description.textContent = creating
    ? "Pick a name and a PIN. Your entries go to your own tab in the Google Sheet."
    : "Log in with your profile name and PIN.";
  els.pin.autocomplete = creating ? "new-password" : "current-password";
  els.pin.placeholder = creating ? "Choose a PIN (4+ digits)" : "Your PIN";
  els.submit.textContent = creating ? "Create profile" : "Log in";
  els.mode.textContent = creating ? "Already have a profile? Log in" : "New here? Create a profile";
}

function setStatus(message) {
  els.status.textContent = message;
  show(els.status, Boolean(message));
}

async function handleSubmit(event) {
  event.preventDefault();
  const profile = els.profile.value.trim();
  const pin = els.pin.value.trim();

  if (!profile || !pin) {
    setStatus("Enter your profile name and PIN.");
    return;
  }
  if (pin.length < 4) {
    setStatus("The PIN needs at least 4 digits.");
    return;
  }

  setStatus("");
  await withBusy([els.submit, els.mode], async () => {
    try {
      const auth = await login(profile, pin, { create: mode === "create" });
      els.pin.value = "";
      onSuccess(auth, mode === "create");
    } catch (error) {
      setStatus(error.message);
    }
  });
}
