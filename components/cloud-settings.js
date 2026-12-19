// 設定視窗的雲端區塊：Google 雲端狀態文字、firebaseConfig 輸入框。
// 實際連線與讀寫都在 core/cloud.js，這裡只負責畫面與按鈕。
import { state, on } from "../core/store.js";
import { registerActions } from "../core/actions.js";
import { saveFirebaseConfigs, restoreDefaults } from "../core/cloud.js";
import { configToText } from "../core/fbconfig.js";

const $ = (id) => document.getElementById(id);

const isBusy = (key) => (state.cloud.busy || []).includes(key);

function paintDriveBadge() {
  const el = $("gdriveStatusBadge");
  if (!el) return;
  const { drive, detail } = state.cloud;
  let text = state.isLoggedIn ? "已連結帳號" : "訪客模式";
  let cls = state.isLoggedIn ? "text-[10px] text-emerald-600 dark:text-emerald-400 font-bold" : "text-[10px] text-slate-400";
  if (drive === "loading" || isBusy("drive") || (state.cloud.syncing && state.isLoggedIn)) { text = "同步中…"; cls = "text-[10px] text-amber-600 font-bold"; }
  else if (drive === "ok") text = detail.drive || "已同步";
  else if (drive === "error") { text = detail.drive || "同步失敗"; cls = "text-[10px] text-rose-600 font-bold"; }
  el.textContent = text;
  el.className = cls;
}

function paintInputs() {
  // 伺服器：要登入 Google 才能用；私人端：不管有沒有登入都能用
  const rows = [
    ["firebaseServerInput", state.isLoggedIn && state.cloud.mode === "google"],
  ];
  rows.forEach(([i, enabled]) => {
    const input = $(i);
    if (!input) return;
    input.disabled = !enabled;
    input.classList.toggle("bg-white", enabled);
    input.classList.toggle("dark:bg-slate-700", enabled);
    input.classList.toggle("bg-slate-100", !enabled);
    input.classList.toggle("dark:bg-slate-800", !enabled);
  });
  $("firebaseServerInput").placeholder = "貼上伺服器 firebaseConfig...";
}


function paintAll() {
  paintDriveBadge();
  paintInputs();
}

export function mountCloudSettings() {
  registerActions({
    "restore-defaults": () => restoreDefaults(),
    "fb-save": () => saveFirebaseConfigs({
      server: $("firebaseServerInput").disabled ? null : $("firebaseServerInput").value, // 未登入時伺服器框上鎖，略過
    }),
  });

  on("cloud:change", paintAll);
  on("cloud:config", ({ server }) => {
    $("firebaseServerInput").value = configToText(server);
  });
  paintAll();
}
