// 生活圖卡頁的 ︙ 生活圖卡管理視窗：開關、展開動畫，以及「新增圖卡」卡片 + 最底下的使用者 / 登出：
//   新增圖卡（新增、編輯、刪除圖卡都只在這裡做，按下後關閉視窗並由 services/cards 開表單）
// 格式大小、排序方式不再由使用者設定，改由伺服器預設值決定（core/cloud.js 的 applyServerDefaults，資料規則在 core/cards-model.js）。
import { cardsOptionsTemplate } from "./cards-options.template.js";
import { on, emit, state } from "../core/store.js";
import { registerActions } from "../core/actions.js";
import { initAccordion, setAccordionOpen } from "../core/accordion.js";
import { logout } from "../core/auth.js";
import { closeAppsOptions } from "../core/overlay.js";
import { fillAvatar } from "../core/avatar.js";
import { orderedCards, getCardItems } from "../core/cards-model.js";

let wasOpen = false;
let delId = null; // 刪除要按兩次：第一次按下的那張圖卡
let delTimer = null;
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function mountCardsOptions(mountEl) {
  mountEl.innerHTML = cardsOptionsTemplate;
  initAccordion();
  registerActions({
    "cards-add": () => { closeAppsOptions(); emit("cards:add"); }, // 關掉設定視窗，由 services/cards 開新增表單
    "cards-edit": (el) => { const id = el.dataset.id; closeAppsOptions(); emit("cards:edit", id); },
    "cards-del": (el) => {
      const id = el.dataset.id;
      clearTimeout(delTimer);
      if (delId === id) { delId = null; renderManage(); emit("cards:delete", id); return; }
      delId = id; renderManage();
      delTimer = setTimeout(() => { delId = null; renderManage(); }, 4000);
    },
    "cards-logout": async () => { await logout(); closeAppsOptions(); }, // 登入按鈕沿用共用的 open-login-from-settings（叫出登入頁）
  });
  on("overlay:change", ({ apps }) => render(apps === "cards"));
  on("cards:change", renderManage);
  on("cards:items", renderManage); // 圖卡新增 / 刪除 / 改名 / 登入後讀回來
  on("auth:change", renderAccount);
  on("cloud:change", renderAccount);
  renderManage();
  renderAccount();
}

/* ---------- 新增圖卡：既有圖卡的編輯 / 刪除 ---------- */
function renderManage() {
  const box = $("cardsManageList");
  if (!box) return;
  const list = orderedCards(getCardItems(), state.cardsSort.sort);
  if (delId && !list.some((c) => c.id === delId)) delId = null;
  if (!list.length) { box.innerHTML = `<p class="text-[10px] text-slate-400 leading-relaxed">還沒有圖卡。按上面的「新增圖卡」開始。</p>`; return; }
  const btn = "h-8 rounded-lg border flex items-center justify-center shrink-0 active:scale-90 transition ";
  box.innerHTML = list.map((c) => {
    const sure = c.id === delId;
    return `
    <div class="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40 px-3 py-1.5">
      <span class="flex-1 min-w-0">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate">${esc(c.name)}</span>
        <span class="text-[10px] text-slate-400 block truncate">${esc(c.kind)}</span>
      </span>
      <button type="button" data-action="cards-edit" data-id="${esc(c.id)}" aria-label="編輯 ${esc(c.name)}" class="${btn} w-8 bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300"><i class="fa-solid fa-pen text-xs"></i></button>
      <button type="button" data-action="cards-del" data-id="${esc(c.id)}" aria-label="刪除 ${esc(c.name)}" class="${btn} ${sure ? "px-2 bg-rose-600 border-rose-600 text-white text-[10px] font-bold" : "w-8 bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-rose-500"}">${sure ? "再按一次刪除" : '<i class="fa-solid fa-trash text-xs"></i>'}</button>
    </div>`;
  }).join("");
}

/* ---------- 最底下：使用者 / 登出 ---------- */
function renderAccount() {
  const loggedIn = state.isLoggedIn;
  $("cardsLoginBtn")?.classList.toggle("hidden", loggedIn);
  $("cardsUserBox")?.classList.toggle("hidden", !loggedIn);
  if (loggedIn) {
    fillAvatar($("cardsAvatar"), state.account);
    $("cardsUserName").textContent = state.account?.name || "已登入";
    $("cardsUserEmail").textContent = state.account?.email || "";
  }
}

function render(open) {
  const page = $("cardsOptionsPage");
  if (!page) return;
  page.classList.toggle("translate-x-0", open);
  page.classList.toggle("translate-x-full", !open);
  if (open && !wasOpen) setAccordionOpen("cmanage", true); // 打開時展開「新增圖卡」
  wasOpen = open;
}
