// 跨元件共用的 data-action（開關視窗、登入/登出）。
import { registerActions } from "./actions.js";
import { openSheet, closeSheet, openSettings, closeSettings, closeAppsOptions, openBowlOptions, closeAll } from "./overlay.js";
import { loginWithGoogle, logout, handleUserHeaderClick } from "./auth.js";

export function initSharedActions() {
  registerActions({
    "open-sheet": (el) => openSheet(el.dataset.sheet || "login"),
    "close-sheet": () => closeSheet(),
    "open-settings": (el) => openSettings(el.dataset.mode || "all"),
    "close-settings": () => closeSettings(),
    "open-bowl-options": () => openBowlOptions(),
    "close-apps-options": () => closeAppsOptions(),
    "close-all": () => closeAll(),
    "open-login-from-settings": () => openSheet("login"),
    "login-google": () => loginWithGoogle(),
    "logout": () => logout(),
    "header-user": () => handleUserHeaderClick(),
  });
}
