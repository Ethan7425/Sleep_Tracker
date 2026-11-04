// Small DOM helpers shared by every screen.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

export function show(element, visible = true) {
  element.classList.toggle("hidden", !visible);
}

// Puts a button into a spinner state for the duration of `task`, so every
// network action gets the same loading feedback and can't be double-tapped.
export async function withBusy(button, task) {
  const buttons = Array.isArray(button) ? button : [button];
  buttons.forEach((item) => {
    item.disabled = true;
  });
  buttons[0]?.classList.add("is-busy");

  try {
    return await task();
  } finally {
    buttons.forEach((item) => {
      item.disabled = false;
    });
    buttons[0]?.classList.remove("is-busy");
  }
}

// A destructive button that needs a second tap within a few seconds.
export function confirmButton(button, { confirmLabel, onConfirm }) {
  const idleLabel = button.textContent.trim();
  let armed = false;
  let timer = null;

  const reset = () => {
    armed = false;
    clearTimeout(timer);
    button.textContent = idleLabel;
    button.classList.remove("is-armed");
  };

  button.addEventListener("click", () => {
    if (!armed) {
      armed = true;
      button.textContent = confirmLabel;
      button.classList.add("is-armed");
      timer = setTimeout(reset, 3500);
      return;
    }
    reset();
    onConfirm();
  });

  return reset;
}

// <dialog>-based bottom sheets: tap the backdrop to close.
export function setupSheet(dialog) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelectorAll("[data-close-sheet]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });
  return {
    open: () => {
      if (!dialog.open) dialog.showModal();
    },
    close: () => dialog.close()
  };
}

let toastRegion = null;

export function toast(message, { type = "info", duration = 3200 } = {}) {
  toastRegion ??= $("#toastRegion");
  const item = document.createElement("div");
  item.className = `toast toast-${type}`;
  item.setAttribute("role", type === "error" ? "alert" : "status");
  item.innerHTML = `<span class="toast-icon" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
  toastRegion.append(item);

  const dismiss = () => {
    item.classList.add("is-leaving");
    item.addEventListener("animationend", () => item.remove(), { once: true });
  };
  item.addEventListener("click", dismiss);
  setTimeout(dismiss, type === "error" ? Math.max(duration, 6000) : duration);
}
