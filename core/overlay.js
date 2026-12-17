// 管理 Backdrop、Bottom Sheet（帳號登入）、右側設定視窗的開關狀態。
// 兩個視窗互斥：開其中一個會先關閉另一個（維持原型行為）。

import { state, emit } from "./store.js";

const backdrop = () => document.getElementById("backdrop");

function syncBackdrop() {
  const el = backdrop();
  if (!el) return;
  const anyOpen = state.overlay.sheet || state.overlay.settings || state.overlay.apps;
  el.classList.toggle("pointer-events-none", !anyOpen);
  el.classList.toggle("opacity-0", !anyOpen);
  el.classList.toggle("opacity-100", !!anyOpen);
}

export function openSheet(type = "login") {
  state.overlay.settings = null;
  state.overlay.apps = null;
  state.overlay.sheet = type;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

export function closeSheet() {
  state.overlay.sheet = null;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

export function openSettings(mode = "all") {
  state.overlay.sheet = null;
  state.overlay.apps = null;
  state.overlay.settings = mode;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

export function closeSettings() {
  state.overlay.settings = null;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

// 家庭日曆的 ︙ ID設定視窗（右側滑出，和系統設定互斥；關閉沿用 closeAppsOptions）
export function openCalendarId() {
  state.overlay.sheet = null;
  state.overlay.settings = null;
  state.overlay.apps = "calendarId";
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

// 生活圖卡頁的 ︙ 生活圖卡管理視窗（右側滑出，和系統設定互斥；關閉沿用 closeAppsOptions）
export function openCardsOptions() {
  state.overlay.sheet = null;
  state.overlay.settings = null;
  state.overlay.apps = "cards";
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

// 菜單頁的 ︙ 菜單管理視窗（右側滑出，和系統設定互斥；關閉沿用 closeAppsOptions）
export function openMenuOptions() {
  state.overlay.sheet = null;
  state.overlay.settings = null;
  state.overlay.apps = "menu";
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

// 換誰洗碗頁的 ︙ 換誰洗碗設定視窗（右側滑出，和系統設定互斥；關閉沿用 closeAppsOptions）
export function openBowlOptions() {
  state.overlay.sheet = null;
  state.overlay.settings = null;
  state.overlay.apps = "bowl";
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

export function closeAppsOptions() {
  state.overlay.apps = null;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

export function closeAll() {
  state.overlay.sheet = null;
  state.overlay.settings = null;
  state.overlay.apps = null;
  syncBackdrop();
  emit("overlay:change", { ...state.overlay });
}

