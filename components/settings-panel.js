// 右側滑出式系統設定視窗：個人化 / 資料管理
import { settingsPanelTemplate } from "./settings-panel.template.js";
import { state, on } from "../core/store.js";
import { registerActions, registerInputActions } from "../core/actions.js";
import { fillAvatar } from "../core/avatar.js";
import { initAccordion, setAccordionOpen } from "../core/accordion.js";
import { setNickname, effectiveNickname } from "../core/nickname.js";
import { mountLineBotIds } from "./line-bot-ids.js";

const $ = (id) => document.getElementById(id);


export function mountSettingsPanel(mountEl) {
  mountEl.innerHTML = settingsPanelTemplate;
  initAccordion();

  registerActions({
    "nickname-reset": () => { setNickname(""); renderNickname(true); }, // 回到預設：Google 帳號名稱
  });
  registerInputActions({
    nickname: (el) => setNickname(el.value),
  });

  mountLineBotIds();
  on("overlay:change", ({ settings }) => renderOpenState(settings));
  on("auth:change", renderAuth);
  on("nickname:change", () => renderNickname(false));

  renderAuth({ isLoggedIn: state.isLoggedIn });
  renderNickname(true);
}

/* ---------- 開關與顯示模式 ---------- */
let lastMode = null;
function renderOpenState(mode) {
  const page = $("settingsPage");
  if (!page) return;
  if (mode === lastMode) return; // 登入視窗開關也會觸發 overlay:change，設定視窗沒變就不要重畫（卡片會被收合）
  lastMode = mode;
  

  if (!mode) {
    page.classList.remove("translate-x-0");
    page.classList.add("translate-x-full");
    return;
  }

  $("settingsLogoutBox").classList.toggle("hidden", !state.isLoggedIn);
  $("settingsHeaderTitle").innerText = "系統設定";
  $("settingsHeaderIcon").className = "fa-solid fa-gear text-base theme-text-primary";
  setAccordionOpen("personal", false);
  setAccordionOpen("data", false);

  page.classList.remove("translate-x-full");
  page.classList.add("translate-x-0");
}

/* ---------- 暱稱 ---------- */
// 輸入框顯示「目前生效的暱稱」；沒自訂時就是 Google 帳號名稱。正在輸入時不覆寫，避免游標跳掉。
function renderNickname(force) {
  const input = $("nicknameInput");
  const btn = $("nicknameResetBtn");
  if (!input || !btn) return;
  const on = state.isLoggedIn;
  input.disabled = false; // 訪客也能改暱稱：私人端依暱稱分區，用同一個暱稱就能讀回資料
  btn.disabled = on ? !effectiveNickname() : false;
  btn.textContent = on ? "預設Google名稱" : "重新隨機";
  input.placeholder = on ? "" : "訪客暱稱";
  const note = $("nicknameNote");
  if (note) note.textContent = on
    ? "大廳會顯示「Google帳號(暱稱)」，設定會同步儲存到你的 Google 雲端硬碟。"
    : "訪客暱稱每次進入會隨機產生；訪客的設定與資料只暫存在這個畫面。";
  if (force || document.activeElement !== input) input.value = on ? (effectiveNickname() || state.account?.name || "") : state.nickname;
}

/* ---------- 登入狀態連動 ---------- */
function renderAuth({ isLoggedIn, account }) {
  const gStatus = $("gdriveStatusBadge");
  $("gdriveGuestBox").classList.toggle("hidden", isLoggedIn);
  $("gdriveUserBox").classList.toggle("hidden", !isLoggedIn);
  $("settingsLogoutBox").classList.toggle("hidden", !isLoggedIn);

  if (account) {
    fillAvatar($("gdriveAvatar"), account);
    $("gdriveName").innerText = account.name || "";
    $("gdriveEmail").innerText = account.email || "";
  } else {
    $("gdriveAvatar").innerHTML = '<i class="fa-solid fa-circle-check text-xs"></i>';
    $("gdriveName").innerText = "";
    $("gdriveEmail").innerText = "";
  }
  renderNickname(true);
  gStatus.innerText = isLoggedIn ? "已連結帳號" : "訪客模式"; // 雲端同步中的文字由 cloud-settings.js 接手覆蓋
  gStatus.className = isLoggedIn
    ? "text-[10px] text-emerald-600 dark:text-emerald-400 font-bold"
    : "text-[10px] text-slate-400";


  const lock = $("firebaseServerBadge");
  lock.innerHTML = isLoggedIn
    ? '<i class="fa-solid fa-lock-open text-[9px] text-emerald-500"></i> 已解鎖'
    : '<i class="fa-solid fa-lock text-[9px]"></i> 需登入帳號';
  lock.className = isLoggedIn
    ? "text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1"
    : "text-[10px] text-slate-400 font-bold flex items-center gap-1";
}
