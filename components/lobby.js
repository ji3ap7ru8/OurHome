// 大廳：歡迎頁 + 「已選擇要顯示」的服務簡略資訊。
//   - 哪些服務、什麼順序、各自顯示什麼：由伺服器預設值（Firestore default/default 的 lobby，連線後自動套入）決定，資料規則在 core/lobby-model.js
//   - 每個服務只佔一個區塊、一行可水平滑動的小卡；點區塊標題會進入該服務。小卡只顯示資訊
//   - 目前有簡略資訊的服務：家庭公告、家庭日曆、換誰洗碗等（其餘服務暫時不顯示）
//   - 各服務要挑哪幾筆、整理成什麼欄位：core/lobby-feed.js（可用 Node 測試）
import { state, on } from "../core/store.js";
import { showToast } from "../core/toast.js";
import { micErrMsg, ensureMic } from "../core/mic.js";
import { lobbyOrdered, getMode, modeLabelOf, lobbyQuick, lobbyQuickAll, quickItems, QUICK_ID, ledgerParts } from "../core/lobby-model.js";
import { openBrowserWindow } from "../core/browser-window.js";
import { appIcon, fixAppIcons } from "../core/app-icon.js";
import { noteItems, memoItems, calendarItems, calendarFetchRange, CAL_EMPTY, bowlItems } from "../core/lobby-feed.js";
import { notesApi, PALETTE as NOTE_PALETTE } from "../services/notes/data.js";
import { calendarApi, COLOR_MAP, DEFAULT_COLOR } from "../services/calendar/data.js";
import { gcalApi } from "../core/gcal.js";
import { memoApi, catStyle } from "../services/memo/data.js";
import { bowlApi } from "../services/bowl/data.js";
import { ledgerApi } from "../services/ledger/data.js";
import { summarize, monthKey } from "../services/ledger/engine.js";
import { translatorApi } from "../services/translator/data.js";
import { canEnterBowl } from "../core/bowl-emails.js";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeImg = (u) => (/^https:\/\//i.test(u || "") ? u : "");
const GCAL_PALETTE = ["#039BE5", "#33B679", "#8E24AA", "#F4511E", "#F6BF26", "#3F51B5", "#E67C73", "#0B8043"]; // 與家庭日曆頁各 Google 日曆的代表色一致

const CHIP = "shrink-0 snap-start w-40 min-h-[3.5rem] rounded-xl px-3 py-2 text-left border";
const PLAIN = `${CHIP} bg-white/60 dark:bg-slate-800/60 border-white/70 dark:border-slate-700/70`;
const BIG = "shrink-0 snap-start w-56 min-h-[4.5rem] rounded-2xl px-3.5 py-3 text-left border-2 border-dashed border-slate-300 dark:border-slate-500 bg-white/60 dark:bg-slate-800/60"; // 大一點的小卡
const nav = (id) => `data-action="nav" data-feature="${esc(id)}"`;
const msg = (t) => `<p class="shrink-0 w-full text-xs font-semibold text-slate-400 dark:text-slate-500 py-3">${esc(t)}</p>`;

const TASK = { 收碗: { icon: "fa-bowl-food", color: "#ea580c" }, 洗碗: { icon: "fa-hands-bubbles", color: "#2563eb" } }; // 換誰洗碗：小標題的圖示

/* ---------- 各服務：讀資料 + 畫小卡 ---------- */
const SECTIONS = {
  家庭公告: {
    login: true,
    load: () => notesApi.list(),
    build(raw, id) {
      const mode = getMode(id);
      const items = noteItems(raw, mode);
      if (!items.length) return msg("目前沒有公告");
      return items.map((n) => {
        const c = n.expired ? NOTE_PALETTE.expired : NOTE_PALETTE[n.color] || NOTE_PALETTE.gray; // 已過期的跟公告頁一樣變灰、排在最後
        return `<div class="relative shrink-0 snap-start w-44 rounded-b-lg border-t-[6px] px-3 pt-4 pb-3 text-left shadow-md" style="background:${c.bg};color:${c.text};border-color:${c.border}">
          <span class="absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3.5 bg-white/70 border border-dashed border-black/20"></span>
          <span class="flex items-center gap-1.5 mb-1.5">
            <span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded border-2 border-current leading-none">${esc(n.tag)}</span>
            ${n.pinned ? '<span class="text-[10px] font-extrabold text-red-600 whitespace-nowrap"><i class="fa-solid fa-thumbtack"></i> 已置頂</span>' : ""}
          </span>
          <span class="block text-sm font-black truncate">${esc(n.title)}</span>
        </div>`;
      }).join("");
    },
  },
  個人記事本: {
    // 我的筆記：只顯示標題（不顯示內容）；沒登入也能看（資料依「儲存位置」設定，不保存時就是畫面上暫存的）
    load: () => memoApi.list(),
    build(raw, id) {
      const mode = getMode(id);
      const items = memoItems(raw, mode);
      if (!items.length) return msg(mode === "pinned" ? "目前沒有釘選的筆記" : "目前沒有符合的筆記");
      // 筆記風格：橫線紙 + 左側分類色條 + 膠帶，只放分類與標題
      return items.map((m, i) => `<div class="lob-memo" style="--memo-accent:${catStyle(m.category).accent};transform:rotate(${i % 2 ? .5 : -.5}deg)">
          <span class="lob-memo-tape"></span>
          <span class="lob-memo-meta"><span class="truncate">${esc(m.category)}</span>${m.pinned ? '<i class="fa-solid fa-thumbtack text-rose-500"></i>' : ""}</span>
          <span class="lob-memo-title">${esc(m.title)}</span>
        </div>`).join("");
    },
  },
  記帳: {
    // 記帳本：跟記帳頁的「本月結餘」卡同樣式；依伺服器預設值（lobby.mode）顯示 本月結餘 / 收入 / 支出（全部 = 三個都顯示）。沒登入也能看（資料依「儲存位置」設定）
    load: () => ledgerApi.list(),
    build(raw, id) {
      const parts = ledgerParts(getMode(id));
      const sum = summarize(raw || [], monthKey());
      const money = (n) => "$" + Number(n).toLocaleString("zh-TW", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
      const flow = sum.income + sum.expense;
      const inPct = flow ? Math.round((sum.income / flow) * 100) : 50;
      const mm = monthKey().slice(5);
      const top = parts.includes("balance")
        ? `<div class="lg-sum-top"><div class="lg-label">本月結餘 <span class="lg-stamp">${mm}月</span></div>
            <div class="lg-balance ${sum.balance < 0 ? "neg" : ""}">${sum.balance < 0 ? "-" : ""}${money(Math.abs(sum.balance))}</div>
            ${parts.length === 3 ? `<div class="lg-ratio"><i style="width:${inPct}%"></i></div>` : ""}</div>` : "";
      const cols = [];
      if (parts.includes("income")) cols.push(`<div><span class="lg-label">${parts.includes("balance") ? "收入" : `本月收入 <span class="lg-stamp">${mm}月</span>`}</span><b class="lg-in">${money(sum.income)}</b></div>`);
      if (parts.includes("expense")) cols.push(`<div><span class="lg-label">${parts.includes("balance") ? "支出" : `本月支出 <span class="lg-stamp">${mm}月</span>`}</span><b class="lg-out">${money(sum.expense)}</b></div>`);
      const colsHtml = cols.length ? `<div class="lg-cols" style="grid-template-columns:repeat(${cols.length},1fr);${top ? "" : "border-top:0"}">${cols.join("")}</div>` : "";
      return `<div class="lg-card lg-book lob-lg">${'<div class="lg-spine"></div>'}${top}${colsHtml}</div>`;
    },
  },
  家庭日曆: {
    // 一次抓「這個月 + 未來 14 天」涵蓋的範圍，四種顯示方式（今日 / 未來7天 / 未來14天 / 這個月）共用同一份資料。跟家庭日曆頁一樣：有新增 Google 日曆就讀它們，否則讀 App 內行程
    async load() {
      const { from, to } = calendarFetchRange();
      const gcals = state.calendarIds || [];
      if (!gcals.length) {
        const last = new Date(to.getTime() - 864e5);
        const months = []; // 範圍內每一個月（可能橫跨 2 個月）
        for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d <= last; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push([d.getFullYear(), d.getMonth()]);
        return (await Promise.all(months.map(([y, m]) => calendarApi.getMonthEvents(y, m)))).flat();
      }
      const res = await Promise.allSettled(gcals.map((c, i) => gcalApi.list(c.calId, from, to, { name: c.name || c.calId, hex: GCAL_PALETTE[i % GCAL_PALETTE.length] })));
      if (res.every((r) => r.status === "rejected")) throw res[0].reason;
      return res.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    },
    build(raw, id) {
      const mode = getMode(id);
      const items = calendarItems(raw, mode);
      if (!items.length) return msg(CAL_EMPTY[mode] || "沒有行程");
      // 跟家庭日曆「點行程」的浮動視窗同款：上方日曆環 + 主色頁首 + 月/日白色日期牌，下方只放標題
      return items.map((e) => `<div class="lob-cal relative shrink-0 snap-start w-44 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 shadow-md">
          <div class="cal-rings" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="cal-head lob-cal-head"><div class="cal-head-main" style="justify-content:flex-start"><span class="lob-cal-date">${e.month}/${e.day}</span></div></div>
          <h4 class="mx-3 mt-3 mb-3.5 pl-3 text-base font-black leading-snug text-slate-800 dark:text-slate-100 break-words line-clamp-2" style="border-left:5px solid ${esc(COLOR_MAP[e.colorId] || e.hex || DEFAULT_COLOR)}">${esc(e.title)}</h4>
        </div>`).join("");
    },
  },
  換誰洗碗: {
    login: true,
    // 只有「可進入的電子郵件」名單內的帳號才讀（跟換誰洗碗頁相同的限制）
    load: async () => (canEnterBowl(state.account?.email) ? await bowlApi.load() : { locked: true }),
    build(raw, id) {
      if (raw?.locked) return msg("這個帳號沒有查看權限");
      const items = bowlItems(raw);
      const one = items[0];
      const box = "shrink-0 snap-start w-full rounded-xl px-3 py-3 border-2 border-dashed border-slate-300 dark:border-slate-500 bg-white/60 dark:bg-slate-800/60"; // 收碗 / 洗碗並排在同一張卡，中間一條分隔線
      if (items.length === 1) { // 休假 / 還沒排班
        return one.emoji
          ? `<div class="${box} flex flex-col items-center gap-1"><span class="text-3xl leading-none">${esc(one.emoji)}</span><span class="text-sm font-black text-slate-600 dark:text-slate-300">今天${esc(one.name)}</span></div>`
          : msg("今天還沒排班");
      }
      const cell = (b) => {
        const t = TASK[b.label] || {};
        const col = b.color || "#94a3b8"; // 沒安排：灰色
        return `<span class="flex-1 min-w-0 flex flex-col items-center gap-1.5">
          <span class="flex items-center gap-1 text-xs font-black text-slate-500 dark:text-slate-400"><i class="fa-solid ${t.icon || "fa-circle"} text-[11px]" style="color:${t.color || "#94a3b8"}"></i>${esc(b.label)}</span>
          <span class="w-14 h-14 rounded-full flex items-center justify-center bg-white dark:bg-slate-700" style="border:3px solid ${esc(col)}">${b.emoji ? `<span class="text-3xl leading-none">${esc(b.emoji)}</span>` : '<i class="fa-solid fa-minus text-slate-300"></i>'}</span>
          <span class="max-w-full truncate text-base font-black" style="color:${esc(col)}">${esc(b.name)}</span>
        </span>`;
      };
      return `<div class="${box} flex items-stretch gap-2">${cell(items[0])}<span class="w-px bg-slate-200 dark:bg-slate-700 my-1"></span>${cell(items[1])}</div>`;
    },
  },
  翻譯機: {
    // 大廳的翻譯機：依伺服器預設值（lobby.mode）選的方式顯示。中翻英 / 英翻中 = 直接在大廳輸入、翻譯；即時翻譯 = 一鍵進入翻譯機並開啟即時翻譯
    load: async () => null,
    build(_raw, id) {
      const mode = getMode(id);
      if (mode === "live") {
        return `<button type="button" ${nav(id)} data-live="1" class="${BIG} w-full flex items-center gap-3 active:scale-95 transition">
          <span class="w-12 h-12 rounded-xl theme-bg-primary text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-microphone text-xl"></i></span>
          <span class="min-w-0"><span class="block text-base font-black text-slate-800 dark:text-slate-100">開始即時翻譯</span><span class="block text-xs font-semibold text-slate-400">邊說邊翻，也可以打字</span></span>
        </button>`;
      }
      const zh = mode === "zh-en";
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const canSpeak = "speechSynthesis" in window;
      return `<div data-lob-tr="${zh ? "zh-en" : "en-zh"}" class="shrink-0 w-full space-y-2">
        <div class="flex items-end gap-2 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-white/70 dark:border-slate-700/70 p-2.5">
          <textarea data-lob-tr-in rows="2" maxlength="500" placeholder="${zh ? "輸入中文，翻成英文…" : "Type English, translate to 中文…"}" class="flex-1 min-w-0 bg-transparent resize-none outline-none text-base font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"></textarea>
          ${SR ? `<button type="button" data-lob-tr-mic aria-label="語音輸入" class="w-10 h-10 rounded-full theme-bg-light theme-text-primary shrink-0 flex items-center justify-center active:scale-90 transition"><i class="fa-solid fa-microphone"></i></button>` : ""}
          <button type="button" data-lob-tr-go class="h-10 px-4 rounded-xl theme-bg-primary text-white font-black text-sm shrink-0 active:scale-95 transition"><i class="fa-solid fa-language"></i> 翻譯</button>
        </div>
        <div data-lob-tr-box class="hidden flex items-start gap-2 rounded-2xl border-2 theme-border-primary bg-white/80 dark:bg-slate-800/80 px-3 py-2.5">
          <p data-lob-tr-out class="flex-1 min-w-0 text-lg font-black text-slate-900 dark:text-white break-words select-text"></p>
          ${canSpeak ? `<button type="button" data-lob-tr-speak aria-label="朗讀" class="hidden w-10 h-10 rounded-full theme-bg-light theme-text-primary shrink-0 flex items-center justify-center active:scale-90 transition"><i class="fa-solid fa-volume-high"></i></button>` : ""}
        </div>
      </div>`;
    },
  },
};

/* ---------- 擴充插件：外部選單（擴充插件）集中在一張可左右滑動的圖卡 ---------- */
SECTIONS[QUICK_ID] = {
  load: async () => null,
  build() {
    const items = quickItems();
    if (!items.length) return msg("還沒有外部選單（所有應用 ︙ 設定 → 擴充插件）");
    // 懸浮視窗的插件：攔截點擊在站內開視窗（見下方 click 監聽）；否則就是一般連結，開新分頁
    return items.map((p) => `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" data-lob-quick="${esc(p.id)}" title="${esc(p.url)}" class="shrink-0 snap-start w-[5.5rem] rounded-2xl px-1.5 py-1.5 flex flex-col items-center gap-1 bg-white/60 dark:bg-slate-800/60 border border-white/70 dark:border-slate-700/70 active:scale-95 transition">
        <span class="w-14 h-14 rounded-2xl theme-bg-light overflow-hidden flex items-center justify-center shrink-0">${appIcon(p, "text-2xl")}</span>
        <span class="w-full text-center text-xs font-black leading-tight text-slate-800 dark:text-slate-100 break-all line-clamp-2">${esc(p.name)}</span>
      </a>`).join("");
  },
};

/* ---------- 畫面 ---------- */
let raw = {};      // 這次進大廳讀回來的原始資料（伺服器預設值改了大廳設定時直接用，不重讀）
let seq = 0;       // 每次重畫 +1：舊的非同步結果不會蓋掉新畫面
let wired = false;

const modeLabel = (a) => (a.id === QUICK_ID ? (lobbyQuickAll() ? "全部" : `已選 ${lobbyQuick().length} 個`) : modeLabelOf(a.id));

function shell(a) {
  // 除了翻譯機（區塊內有操作），其餘服務點區塊任何地方都跳到該服務頁
  const goto = a.id === QUICK_ID ? "應用程式" : a.id; // 擴充插件沒有自己的頁面，標題點了去「所有應用」
  const whole = a.id === QUICK_ID || a.id === "翻譯機" ? "" : `${nav(a.id)} role="link" tabindex="-1"`;
  return `<section id="lobbySec-${esc(a.id)}" ${whole} class="glass-card rounded-3xl ${a.id === QUICK_ID ? "py-2" : "py-3"}${whole ? " cursor-pointer" : ""}">
    <button type="button" ${nav(goto)} class="w-full flex items-center gap-2 px-4 text-left">
      <span class="w-7 h-7 rounded-lg theme-bg-light overflow-hidden flex items-center justify-center shrink-0">${appIcon(a, "text-xs")}</span>
      <span class="text-sm font-black text-slate-800 dark:text-slate-100 truncate">${esc(a.name)}</span>
      <span class="text-[11px] font-semibold text-slate-400 dark:text-slate-500 truncate">${esc(modeLabel(a))}</span>
      <i class="fa-solid fa-chevron-right text-[10px] text-slate-300 dark:text-slate-600 ml-auto shrink-0"></i>
    </button>
    <div data-strip class="flex gap-2 overflow-x-auto no-scrollbar snap-x px-4 ${a.id === QUICK_ID ? "lob-center pt-1 pb-0.5" : `${a.id === "家庭日曆" ? "pt-5" : "pt-2"} pb-1`}">${msg("讀取中…")}</div>
  </section>`;
}

async function fill(a, my, refetch) {
  const S = SECTIONS[a.id];
  const strip = () => (my === seq ? document.getElementById("lobbySec-" + a.id)?.querySelector("[data-strip]") : null);
  const show = (html) => {
    const el = strip();
    if (!el) return;
    el.innerHTML = html;
    el.querySelectorAll("img[data-icon]").forEach((im) => im.addEventListener("error", () => { const i = document.createElement("i"); i.className = im.dataset.fb; im.replaceWith(i); }, { once: true }));
  };
  if (S.login && !state.isLoggedIn) return show(msg("登入後才能查看"));
  try {
    if (refetch || !(a.id in raw)) raw[a.id] = await S.load();
    show(S.build(raw[a.id], a.id));
    S.after?.();
  } catch (e) {
    show(msg("讀取失敗：" + (e?.message || "請稍後再試")));
  }
}

function draw(refetch) {
  const feed = document.getElementById("lobbyFeed");
  if (!feed) return;
  const list = lobbyOrdered().filter((a) => SECTIONS[a.id]); // 其餘服務暫時沒有簡略資訊
  const my = ++seq;
  if (refetch) raw = {};
  feed.innerHTML = list.map(shell).join("");
  fixAppIcons(feed);
  list.forEach((a) => fill(a, my, refetch));
}

export function renderLobby(el /* , services */) {
  el.innerHTML = `
    <div class="px-5 pt-2 pb-6">
      <div class="flex items-center justify-between gap-3 mb-5">
        <h2 class="lobby-brand min-w-0 truncate">我們の家</h2>
        <button type="button" data-action="nav" data-feature="應用程式" class="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-800/90 soft-shadow-sm px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 active:scale-95 transition">所有應用<i class="fa-solid fa-chevron-right text-[10px] text-slate-400 dark:text-slate-500"></i></button>
      </div>
      <div id="lobbyFeed" class="space-y-4"></div>
    </div>`;
  if (!wired) { // 大廳設定（伺服器預設值套入）、啟用/停用應用改變時，用已讀回來的資料重畫（不重新連線）
    wired = true;
    const again = () => { if (state.route === "大廳") draw(false); };
    on("lobby:change", again);
    // 大廳的翻譯機（中翻英 / 英翻中）：翻譯、麥克風語音輸入、朗讀譯文
    const dirOf = (box) => (box.dataset.lobTr === "zh-en" ? { from: "zh-TW", to: "en", fromSpeech: "zh-TW", toSpeech: "en-US" } : { from: "en", to: "zh-TW", fromSpeech: "en-US", toSpeech: "zh-TW" });
    let lobRec = null;
    const micState = (btn, on) => {
      if (!btn) return;
      btn.classList.toggle("theme-bg-primary", on); btn.classList.toggle("text-white", on); btn.classList.toggle("animate-pulse", on);
      btn.classList.toggle("theme-bg-light", !on); btn.classList.toggle("theme-text-primary", !on);
      btn.innerHTML = `<i class="fa-solid ${on ? "fa-stop" : "fa-microphone"}"></i>`;
    };
    const doTranslate = async (box) => {
      const text = box.querySelector("[data-lob-tr-in]").value.trim();
      const out = box.querySelector("[data-lob-tr-out]");
      const outBox = box.querySelector("[data-lob-tr-box]");
      const spk = box.querySelector("[data-lob-tr-speak]");
      if (!text) return;
      window.speechSynthesis?.cancel();
      const { from, to } = dirOf(box);
      outBox.classList.remove("hidden");
      spk?.classList.add("hidden");
      out.textContent = "翻譯中…";
      try { out.textContent = (await translatorApi.translate(text, from, to)).text; spk?.classList.remove("hidden"); }
      catch { out.textContent = "目前無法連線翻譯，請稍後再試"; }
    };
    document.addEventListener("click", async (e) => {
      const quick = e.target.closest?.("[data-lob-quick]"); // 擴充插件：懸浮視窗插件在站內開視窗
      if (quick) {
        const p = quickItems().find((x) => x.id === quick.dataset.lobQuick);
        if (p?.inApp) { e.preventDefault(); openBrowserWindow({ title: p.name, url: p.url }); }
        return;
      }
      const go = e.target.closest?.("[data-lob-tr-go]");
      if (go) return doTranslate(go.closest("[data-lob-tr]"));

      const mic = e.target.closest?.("[data-lob-tr-mic]");
      if (mic) {
        const box = mic.closest("[data-lob-tr]");
        if (lobRec || mic.dataset.busy) { lobRec?.stop(); return; }
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return showToast("此瀏覽器不支援語音辨識，請直接打字");
        window.speechSynthesis?.cancel();
        mic.dataset.busy = "1"; // 等待權限詢問期間，避免連按
        const why = await ensureMic();
        delete mic.dataset.busy;
        if (why) return showToast(why, 5500);
        const rec = new SR();
        rec.lang = dirOf(box).fromSpeech;
        rec.interimResults = false;
        let said = "";
        rec.onresult = (ev) => { said = ev.results?.[0]?.[0]?.transcript || ""; };
        rec.onerror = (ev) => { const m = micErrMsg(ev.error); if (m) showToast(m, 5000); };
        rec.onend = () => {
          lobRec = null; micState(mic, false);
          if (said && box.isConnected) {
            const input = box.querySelector("[data-lob-tr-in]");
            input.value = (input.value.trim() ? input.value.trim() + " " : "") + said;
            doTranslate(box); // 說完直接翻譯
          }
        };
        try { rec.start(); lobRec = rec; micState(mic, true); } catch { lobRec = null; micState(mic, false); }
        return;
      }

      const spk = e.target.closest?.("[data-lob-tr-speak]");
      if (spk && "speechSynthesis" in window) {
        const box = spk.closest("[data-lob-tr]");
        const synth = window.speechSynthesis;
        if (synth.speaking) { synth.cancel(); return; } // 唸到一半再按 = 停止
        const text = box.querySelector("[data-lob-tr-out]").textContent;
        if (!text) return;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = dirOf(box).toSpeech; u.rate = 0.9;
        synth.speak(u);
      }
    });
    on("apps:change", again);
  }
  draw(true);
}
