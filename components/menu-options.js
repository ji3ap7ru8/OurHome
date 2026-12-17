// 菜單頁的 ︙ 菜單管理視窗：開關、展開動畫，以及「新增菜單」卡片 + 最底下的使用者 / 登出：
//   新增菜單（新增、編輯、刪除菜單都只在這裡做，按下後關閉視窗並由 services/menu 開表單）
// 格式大小、排序方式不再由使用者設定，改由伺服器預設值決定（core/cloud.js 的 applyServerDefaults，資料規則在 core/menu-model.js）。
import { menuOptionsTemplate } from "./menu-options.template.js";
import { on, emit, state } from "../core/store.js";
import { registerActions } from "../core/actions.js";
import { initAccordion, setAccordionOpen } from "../core/accordion.js";
import { logout } from "../core/auth.js";
import { closeAppsOptions } from "../core/overlay.js";
import { fillAvatar } from "../core/avatar.js";
import { orderedMenus, getMenuItems } from "../core/menu-model.js";

let wasOpen = false;
let delId = null; // 刪除要按兩次：第一次按下的那張菜單
let delTimer = null;
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function mountMenuOptions(mountEl) {
  mountEl.innerHTML = menuOptionsTemplate;
  initAccordion();
  registerActions({
    "menu-add": () => { closeAppsOptions(); emit("menu:add"); }, // 關掉設定視窗，由 services/menu 開新增表單
    "menu-edit": (el) => { const id = el.dataset.id; closeAppsOptions(); emit("menu:edit", id); },
    "menu-del": (el) => {
      const id = el.dataset.id;
      clearTimeout(delTimer);
      if (delId === id) { delId = null; renderManage(); emit("menu:delete", id); return; }
      delId = id; renderManage();
      delTimer = setTimeout(() => { delId = null; renderManage(); }, 4000);
    },
    "menu-logout": async () => { await logout(); closeAppsOptions(); }, // 登入按鈕沿用共用的 open-login-from-settings（叫出登入頁）
  });
  on("overlay:change", ({ apps }) => render(apps === "menu"));
  on("menu:change", renderManage);
  on("menu:items", renderManage); // 菜單新增 / 刪除 / 改名 / 登入後讀回來
  on("auth:change", renderAccount);
  on("cloud:change", renderAccount);
  renderManage();
  renderAccount();
}

/* ---------- 新增菜單：既有菜單的編輯 / 刪除 ---------- */
function renderManage() {
  const box = $("menuManageList");
  if (!box) return;
  const list = orderedMenus(getMenuItems(), state.menuSort.sort);
  if (delId && !list.some((c) => c.id === delId)) delId = null;
  if (!list.length) { box.innerHTML = `<p class="text-[10px] text-slate-400 leading-relaxed">還沒有菜單。按上面的「新增菜單」開始。</p>`; return; }
  const btn = "h-8 rounded-lg border flex items-center justify-center shrink-0 active:scale-90 transition ";
  box.innerHTML = list.map((c) => {
    const sure = c.id === delId;
    return `
    <div class="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40 px-3 py-1.5">
      <span class="flex-1 min-w-0">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate">${esc(c.name)}</span>
        <span class="text-[10px] text-slate-400 block truncate">${esc(c.kind)}</span>
      </span>
      <button type="button" data-action="menu-edit" data-id="${esc(c.id)}" aria-label="編輯 ${esc(c.name)}" class="${btn} w-8 bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300"><i class="fa-solid fa-pen text-xs"></i></button>
      <button type="button" data-action="menu-del" data-id="${esc(c.id)}" aria-label="刪除 ${esc(c.name)}" class="${btn} ${sure ? "px-2 bg-rose-600 border-rose-600 text-white text-[10px] font-bold" : "w-8 bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-rose-500"}">${sure ? "再按一次刪除" : '<i class="fa-solid fa-trash text-xs"></i>'}</button>
    </div>`;
  }).join("");
}

/* ---------- 最底下：使用者 / 登出 ---------- */
function renderAccount() {
  const loggedIn = state.isLoggedIn;
  $("menuLoginBtn")?.classList.toggle("hidden", loggedIn);
  $("menuUserBox")?.classList.toggle("hidden", !loggedIn);
  if (loggedIn) {
    fillAvatar($("menuAvatar"), state.account);
    $("menuUserName").textContent = state.account?.name || "已登入";
    $("menuUserEmail").textContent = state.account?.email || "";
  }
}

function render(open) {
  const page = $("menuOptionsPage");
  if (!page) return;
  page.classList.toggle("translate-x-0", open);
  page.classList.toggle("translate-x-full", !open);
  if (open && !wasOpen) setAccordionOpen("mmanage", true); // 打開時展開「新增菜單」
  wasOpen = open;
}
