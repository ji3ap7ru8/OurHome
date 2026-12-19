// 雲端總管：Google 雲端硬碟存系統設定與伺服器 firebaseConfig；伺服器 Firebase 存家庭共用資料。
// 值班表的儲存位置：不保存（預設）/ Google 雲端 / Firebase 伺服器。
import { state, on, emit } from "./store.js";
import { availableFeatures, DEFAULT_SHORTCUTS, DEFAULT_OFF_APPS } from "./config.js";
import { isGoogleConfigured, getAccessToken, clearToken, forgetAccount, hasValidToken } from "./google.js";
import { readConfig, writeConfig } from "./drive.js";
import { createDriveBackend, ensureDataFile, resetDriveData } from "./drive-store.js";
import { connect, disconnect } from "./firebase.js";
import { allRepos } from "./repo.js";
import { parseFirebaseConfig } from "./fbconfig.js";
import { applySavedTheme, snapshotTheme, resetTheme } from "./theme.js";
import { snapshotApps, applyApps, resetApps } from "./apps-model.js";
import { snapshotLobby, applyLobby, resetLobby } from "./lobby-model.js";
import { snapshotCalendarIds, applyCalendarIds, resetCalendarIds } from "./calendar-ids.js";
import { snapshotLineBotIds, snapshotLineBotToken, snapshotLineRelayUrl, applyLineBotIds, resetLineBotIds } from "./line-bot-ids.js";
import { bindBowlEmails, cleanBowlEmails } from "./bowl-emails.js";
import { showToast } from "./toast.js";
import { snapshotAutoLogin, applyAutoLogin, resetAutoLogin } from "./autologin.js";

const BLANK = () => ({ version: 1, firebaseServer: null, defaults: null, settings: null });
let cfg = BLANK();
bindBowlEmails(() => cfg.defaults?.bowlEmails); // 換誰洗碗可進入的電子郵件：只看雲端硬碟 default 檔的 bowlEmails（登出後 cfg 清空 = 自動擋住）
let fileId = null;
const conns = { server: null };
let session = 0;        // 每次登入/登出加一，用來丟棄過期的非同步結果
let driveLoaded = false; // 設定檔載入完成前不可寫回（避免用預設值蓋掉雲端設定）
let applying = false;
let saveTimer = null;
let dirty = false;       // 有設定變更還沒寫進雲端硬碟

export const isCloudMode = () => isGoogleConfigured();
state.cloud.mode = isCloudMode() ? "google" : "demo";

/* ---------- 狀態 ---------- */
function setStatus(key, status, detail = "") {
  state.cloud[key] = status;
  state.cloud.detail[key] = detail;
  emit("cloud:change", { ...state.cloud });
}

// 匯出 / 載入等操作進行中時，記錄忙碌的資料來源
const busyCount = {};
async function withBusy(keys, fn) {
  keys.forEach((k) => { busyCount[k] = (busyCount[k] || 0) + 1; });
  state.cloud.busy = Object.keys(busyCount).filter((k) => busyCount[k] > 0);
  emit("cloud:change", { ...state.cloud });
  try { return await fn(); }
  finally {
    keys.forEach((k) => { busyCount[k] -= 1; });
    state.cloud.busy = Object.keys(busyCount).filter((k) => busyCount[k] > 0);
    emit("cloud:change", { ...state.cloud });
  }
}

export function friendlyError(e, scope = "") {
  const code = String(e?.code || "");
  const msg = String(e?.message || e || "");
  if (code.includes("permission-denied") || /insufficient permissions/i.test(msg)) return "沒有權限：請確認 Firestore 規則" + (scope === "server" ? "，且你的 Google 帳號在允許名單內" : "");
  if (code.includes("operation-not-allowed") || code.includes("configuration-not-found")) {
    return `家庭共用 Firebase 專案尚未啟用「匿名」登入（Authentication → Sign-in method → Anonymous）`;
  }
  if (code.includes("invalid-api-key") || code.includes("api-key-not-valid")) return "apiKey 不正確，請重新貼上 firebaseConfig";
  if (code.includes("unauthorized-domain")) return "網站網域未加入 Firebase 的「已授權網域」";
  if (code.includes("network") || /Failed to fetch|NetworkError/i.test(msg)) return "網路連線失敗";
  const detail = String(e?.detail || "");
  if (/has not been used|is disabled|accessNotConfigured/i.test(detail)) return "Google Cloud 專案尚未啟用 Google Drive API（API 和服務 → 程式庫 → Google Drive API → 啟用）";
  if (/insufficient/i.test(detail) || e?.code === "scope") return "沒有授權雲端硬碟存取：請登出後重新登入，並勾選雲端硬碟（應用程式專屬資料）的權限";
  if (e?.status === 403) return "Google 雲端硬碟拒絕存取" + (detail ? `（${detail}）` : "");
  if (e?.status === 401) return "Google 授權已過期，請重新登入";
  return msg || "發生未知錯誤";
}

/* ---------- 設定快照 / 套用 ---------- */
const snapshotSettings = () => keepSaved({ theme: snapshotTheme(), shortcuts: [...state.shortcuts], dockVisible: state.dockVisible !== false, apps: snapshotApps(), lobby: snapshotLobby(), nickname: state.nickname || "", storage: { ...state.storage }, calendarIds: snapshotCalendarIds(), lineBotToken: snapshotLineBotToken(), lineRelayUrl: snapshotLineRelayUrl(), lineBotIds: snapshotLineBotIds(), autoLogin: snapshotAutoLogin() });
// 已移除功能的設定值（提示說明、帳密庫、私人端）原樣寫回，不刪除、不改寫
function keepSaved(next) {
  const old = cfg.settings || {};
  const storage = { ...(old.storage || {}), ...next.storage };
  for (const k of Object.keys(next.storage)) if (old.storage?.[k] === "private" && next.storage[k] === "none") storage[k] = "private";
  return { ...old, ...next, storage };
}

function applySettings(s) {
  if (!s) return;
  applying = true;
  try {
    applySavedTheme(s.theme);
    if (typeof s.nickname === "string") { state.nickname = s.nickname.trim().slice(0, 20); emit("nickname:change", state.nickname); }
    if (Array.isArray(s.shortcuts)) s.shortcuts = s.shortcuts.map((id) => id === "帳密庫" || id === "最新提醒" || id === "生活圖卡" || id === "菜單" || id === "個人記事本" || id === "記帳" || id === "網頁狀態" ? DEFAULT_SHORTCUTS.find((d) => !s.shortcuts.includes(d)) || id : id); // 帳密庫、最新提醒、生活圖卡、菜單、我的筆記、記帳本、網頁狀態已移除
    const ok = Array.isArray(s.shortcuts) && s.shortcuts.length === 5 &&
      s.shortcuts.every((id) => availableFeatures.some((f) => f.id === id));
    if (ok) { // 舊資料若沒有「大廳」，補在中間（第 3 格），符合「至少一個大廳」規則
      state.shortcuts = [...s.shortcuts];
      if (!state.shortcuts.includes("大廳")) state.shortcuts[2] = "大廳";
      emit("dock:change", [...state.shortcuts]);
    }
    if (typeof s.dockVisible === "boolean") { state.dockVisible = s.dockVisible; emit("dock:change", [...state.shortcuts]); } // 快捷列開關（舊設定檔沒有這欄時不動）
    if (s.storage && typeof s.storage === "object") {
      const ok = (v) => (v === "google" || v === "server" ? v : "none");
      state.storage = { duty: ok(s.storage.duty) };
      emit("storage:sync", { ...state.storage });
    }
    applyLineBotIds(s.lineBotIds, s.lineBotToken, s.lineRelayUrl); // LINE Bot：Token 與接收對象（舊設定檔沒有這欄時不動）
    applyCalendarIds(s.calendarIds); // 家庭日曆 ID設定（舊設定檔沒有這欄時不動）
    applyAutoLogin(s.autoLogin); // 自動登入開關（舊設定檔沒有這欄 = 關閉）
    applyApps(s.apps); // 所有應用頁：排序方式、自訂編號、擴充插件（之後會被伺服器預設值覆蓋；舊設定檔沒有 apps 時不動）
    applyLobby(s.lobby); // 大廳：顯示/隱藏、大廳順序（之後會被伺服器預設值覆蓋；舊設定檔沒有 lobby 時不動；要在 applyApps 之後，才認得插件 id）
  } finally { applying = false; }
}

// 系統設定是否已填寫 firebaseConfig（scope：server / private）
export const isFirebaseConfigured = () => !!cfg.firebaseServer;

const configForUi = () => ({ server: cfg.firebaseServer });

/* ---------- 伺服器預設值：自動套入 ---------- */
// 大廳 / 所有應用的設定值不再由使用者設定，改由伺服器 Firestore 的 default/default 文件決定，
// 連上伺服器（登入、立即同步）後自動套入。文件欄位（都是選填，沒填的欄位維持目前的值）：
//   lobby ：{ shown, order, mode, quick }
//   apps  ：{ view, sort, order, disabled, plugins }（頂層的 plugins 也可以，等同 apps.plugins）
// 讀不到（沒有文件、沒有權限、逾時）就略過：沿用雲端硬碟裡上次的值，不影響連線狀態。
const isPlainObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
async function applyServerDefaults(conn) {
  let d = null;
  try {
    const snap = await timeout(conn.sdk.getDoc(conn.sdk.doc(conn.db, "default", "default")), 8000);
    d = snap.exists() ? snap.data() : null;
  } catch { return; }
  if (!isPlainObj(d)) return;
  applying = true; // 套入伺服器的值不算使用者改設定，不觸發存檔
  try {
    if (isPlainObj(d.apps) || Array.isArray(d.plugins)) {
      const a = isPlainObj(d.apps) ? d.apps : {};
      const cur = snapshotApps();
      // defaultsApplied：伺服器的 disabled 清單就是最終結果，不要再把「預設關閉」的應用補關一次
      applyApps({ ...cur, ...a, plugins: a.plugins ?? d.plugins ?? cur.plugins, defaultsApplied: a.defaultsApplied ?? [...DEFAULT_OFF_APPS] });
    }
    if (isPlainObj(d.lobby)) applyLobby({ ...snapshotLobby(), ...d.lobby }); // 要在 applyApps 之後，才認得插件 id
  } finally { applying = false; }
}

/* ---------- Firebase 連線 ---------- */
const reposOf = (scope) => allRepos().filter((r) => (r.choosable ? state.storage[r.name] === scope : r.scope === scope));
const choosables = () => allRepos().filter((r) => r.choosable);
const STORE_LABEL = { duty: "值班表" };

// 把某個資料集切到指定儲存位置。carry = 從「不保存」切走時，是否把畫面上已有的資料一起帶過去
const ownerFor = () => (state.account?.email || "").toLowerCase();

async function setRepoMode(r, want, carry) {
  const wantOwner = want === "server" ? ownerFor(want) : null;
  if (r.mode() === want && (r.owner() || null) === wantOwner) return; // 位置與分區都沒變才略過（改暱稱要重新綁）
  const keep = carry && r.mode() === "none" ? await r.list() : [];
  await r.flush(); // 舊的 Google 雲端資料先寫完
  r.unbind();       // 回到記憶體（舊位置的資料不會被刪除）
  try {
    if (want === "google") {
      await r.bindDrive(createDriveBackend(r.name, { label: STORE_LABEL[r.name], onError: (e) => friendlyError(e) }));
    } else if (want === "server") {
      if (!conns.server) throw new Error("伺服器尚未連線");
      await r.bind(conns.server, { owner: wantOwner }); // 依使用者信箱分區
    }
    if (keep.length && want !== "none") await r.importMany(keep);
  } catch (e) {
    r.unbind();
    throw e;
  }
}

// 依 state.storage 讓各資料集切到對應位置（登入載入設定後呼叫；不帶走訪客在畫面上輸入的資料）
async function applyStorage(my = session) {
  for (const r of choosables()) {
    // 依已儲存的設定：server 維持伺服器；其他（含舊的「不保存」）登入後一律存 Google 雲端
    const want = state.storage[r.name] || "none"; // 完全照已儲存的值
    if (want === "google" && !(state.isLoggedIn && isCloudMode())) continue;
    try { await setRepoMode(r, want, false); }
    catch (e) { if (my === session) { showToast(`${STORE_LABEL[r.name]}無法連到${want === "google" ? " Google 雲端" : "伺服器"}：${friendlyError(e)}`, 5000) } }
  }
  emit("storage:sync", { ...state.storage });
}

// 設定頁按〔儲存並同步〕：套用使用者選的儲存位置。回傳要顯示的訊息陣列
async function teardownScope(scope) {
  reposOf(scope).forEach((r) => r.unbind());
  const c = conns[scope];
  conns[scope] = null;
  await disconnect(c);
}

async function connectScope(scope, accessToken, my = session) {
  await teardownScope(scope);
  const raw = cfg.firebaseServer;
  if (!raw) return setStatus(scope, "unset");
  setStatus(scope, "loading");
  try {
    const conn = await connect(scope, raw, accessToken);
    if (my !== session) { disconnect(conn); return; }
    conns[scope] = conn;
    if (scope === "server") { await applyServerDefaults(conn); if (my !== session) return; } // 大廳 / 所有應用的設定值：由伺服器預設值自動套入
    const repos = reposOf(scope);
    const results = await Promise.allSettled(repos.map((r) => (r.choosable ? r.bind(conn, { owner: ownerFor(scope) }) : r.bind(conn))));
    if (my !== session) return;
    const bad = results.findIndex((r) => r.status === "rejected");
    if (bad >= 0) setStatus(scope, "error", friendlyError(results[bad].reason, scope));
    else setStatus(scope, "ok", conn.email || "");
  } catch (e) {
    if (my === session) setStatus(scope, "error", friendlyError(e, scope));
  }
}

/* ---------- 登入後自動載入 ---------- */
// 1) 讀雲端硬碟：系統設定 + 兩組 firebaseConfig（沒有資料 = 全部用預設）
// 2) 套用系統設定
// 3) 立刻連線兩個 Firebase 並同步資料
export async function afterLogin(accessToken) {
  if (!isCloudMode()) return;
  const my = ++session;
  state.storage = { duty: "none" };
  cfg = BLANK(); fileId = null; driveLoaded = false;
  setStatus("drive", "loading");
  let migrate = false;
  try {
    const r = await readConfig(accessToken);
    if (my !== session) return;
    fileId = r.fileId;
    migrate = !!r.legacy; // 舊版單一設定檔：連線完成後寫成 default / settings / notify 三個新檔
    cfg = { ...BLANK(), ...(r.data || {}) };
    driveLoaded = true;
    setStatus("drive", "ok", r.data ? "已載入雲端設定" : "尚未建立設定檔（使用預設值）");
  } catch (e) {
    if (my !== session) return;
    setStatus("drive", "error", friendlyError(e));
    setStatus("server", "unset");
    return;
  }
  if (!cfg.settings?.storage) state.storage = { duty: "google" }; // 從未儲存過位置的新使用者
  applySettings(cfg.settings);
  emit("cloud:config", configForUi());
  await connectScope("server", accessToken, my);
  if (my !== session) return;
  await applyStorage(my); // 依設定檔裡選的儲存位置載入資料
  if (my !== session) return;
  if (migrate) { try { await pushDrive(accessToken); } catch (e) { markPending(e); } } // 舊版設定檔寫成新格式
  ensureDataFile(); // data 檔不存在時先建一個空白的
  state.cloud.ready = true;
  emit("cloud:ready");
}

export async function afterLogout(onStep = () => {}) {
  // 登出前把還沒存的設定（例如剛改的主色調）寫進雲端硬碟，不然 1.5 秒內登出會遺失
  if (dirty && driveLoaded && state.isLoggedIn) {
    onStep("正在儲存設定...");
    clearTimeout(saveTimer);
    try { await pushDrive(await getAccessToken()); }
    catch (e) { showToast("登出前設定沒能存到雲端：" + friendlyError(e)); }
  }
  onStep("正在儲存資料...");
  await Promise.allSettled(choosables().map((r) => r.flush())); // Google 雲端的資料先寫完，再清空
  onStep("正在清除資料...");
  session++;
  clearTimeout(saveTimer);
  driveLoaded = false; fileId = null; cfg = BLANK(); dirty = false;
  resetLineBotIds(); // LINE Bot Token 與接收對象不留在共用手機上
  resetCalendarIds(); // 日曆 ID 不留在共用手機上
  resetLobby(); // 大廳回到預設（全部關閉、順序跟所有應用相同）
  resetApps(); // 插件網址與自訂編號不留在共用手機上（driveLoaded 已為 false，不會觸發存檔）
  resetTheme(); // 主色調、字體大小、深淺色也回到預設
  state.shortcuts = [...DEFAULT_SHORTCUTS]; state.dockVisible = true; emit("dock:change", [...state.shortcuts]); // 底欄快捷回到預設
  await teardownScope("server");
  choosables().forEach((r) => r.unbind()); // 含 Google 雲端模式：資料不留在共用裝置上
  resetDriveData();
  state.storage = { duty: "none" };
  emit("storage:sync", { ...state.storage });
  clearToken(); forgetAccount(); resetAutoLogin(); pending = false;
  document.removeEventListener?.("click", flushOnTap, true);
  state.cloud.ready = false;
  setStatus("drive", "off"); setStatus("server", "off");
  emit("cloud:config", configForUi());
  emit("cloud:ready"); // 通知畫面重新整理（資料已清空）
}

/* ---------- 寫回雲端硬碟 ---------- */
// 授權過期（401）時換新 token 重試一次。換新 token 可能需要彈窗，所以只在「使用者點擊」時才一定成功。
// 平常只寫 settings 檔；withDefault = true 才連 default 檔一起寫（只有〔API 資料更新〕會這樣用，default 不讓使用者改寫）
async function pushDrive(token, withDefault = false) {
  cfg.settings = snapshotSettings();
  fileId ||= {};
  try {
    fileId = await writeConfig(token, fileId, cfg, withDefault);
  } catch (e) {
    if (e?.status !== 401) throw e;
    clearToken();
    fileId = await writeConfig(await getAccessToken(), fileId, cfg, withDefault);
  }
  dirty = false;
}

// 「待補存」：背景存檔失敗時不丟掉，記下來；使用者下一次點擊畫面時，在點擊動作內換 token 並補存。
let pending = false;
const flushOnTap = () => {
  if (!pending) return;
  pending = false;
  document.removeEventListener?.("click", flushOnTap, true);
  pushDrive(getAccessToken()).then(
    () => setStatus("drive", "ok", "已補存到雲端"),
    (e) => { markPending(e); }
  );
};
function markPending(e) {
  if (!pending) showToast("設定尚未存到雲端：" + friendlyError(e));
  pending = true;
  setStatus("drive", "error", "設定尚未存到雲端：" + friendlyError(e) + "（點一下畫面任何地方會自動補存）");
  document.removeEventListener?.("click", flushOnTap, true);
  document.addEventListener?.("click", flushOnTap, true);
}
window.addEventListener?.("beforeunload", (ev) => { if (pending) { ev.preventDefault(); ev.returnValue = ""; } });

function scheduleSettingsSave() {
  if (!state.isLoggedIn) return; // 訪客：設定只留在畫面
  if (applying || !isCloudMode() || !driveLoaded) return;
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      // token 已過期時，背景換新通常會被瀏覽器擋彈窗 → 直接記成「待補存」，等使用者下一次點擊
      if (!hasValidToken()) throw Object.assign(new Error("Google 授權已過期"), { status: 401 });
      await pushDrive(await getAccessToken());
      pending = false;
      setStatus("drive", "ok", "已儲存到雲端");
    } catch (e) { markPending(e); }
  }, 1500);
}
on("theme:change", scheduleSettingsSave);
on("dock:change", scheduleSettingsSave);
on("nickname:change", scheduleSettingsSave);
on("apps:change", scheduleSettingsSave);
on("lobby:change", scheduleSettingsSave); // 大廳顯示/隱藏與順序（現在只有伺服器預設值會改它，套入時不會觸發存檔）
on("apps:view", scheduleSettingsSave); // 格式大小（圖卡/清單、大小、每行數量）
on("storage:change", scheduleSettingsSave);
on("autologin:change", scheduleSettingsSave);
on("linebotids:change", scheduleSettingsSave); // LINE Bot（Token、接收對象）
on("calendarids:change", scheduleSettingsSave); // 家庭日曆 ID設定 // 儲存位置

/* ---------- 設定頁按鈕呼叫的動作 ---------- */
function needCloud() {
  if (!isCloudMode()) { showToast("尚未設定 Google 用戶端 ID（core/config.js 的 GOOGLE_CLIENT_ID）"); return false; }
  if (!state.isLoggedIn) { showToast("請先登入 Google 帳號"); return false; }
  if (!driveLoaded) { showToast("雲端設定還在載入，請稍候"); return false; }
  return true;
}

// 儲存輸入框內的 firebaseConfig 並立即連線。text 空白 = 移除該設定
//   伺服器：一定要登入，存進雲端硬碟。
//   私人端：登入時存進雲端硬碟；未登入時只存在記憶體（登出 / 重新整理就消失），但一樣能連線使用。

// 設定頁唯一的〔儲存並同步〕：一次處理兩個輸入框（texts.server / texts.private，null = 該框不可用，略過）＋儲存位置（storageSel）
//   有變更 → 存進雲端硬碟（登入時）→ 立刻連線 Firebase 並同步資料；沒變更但還沒連上 → 重新連線
let savingFb = false;
export async function saveFirebaseConfigs(texts) {
  if (savingFb) return;
  const viaDrive = state.isLoggedIn && isCloudMode();
  const scopes = ["server"].filter((s) => texts[s] != null);
  if (scopes.length && !needCloud()) return;
  if (viaDrive && !driveLoaded) return showToast("雲端設定還在載入，請稍候");
  const label = { server: "伺服器" };
  const jobs = [];
  for (const scope of scopes) {
    const parsed = parseFirebaseConfig(texts[scope]);
    if (parsed.error) return showToast(`${label[scope]}：${parsed.error}`);
    const key = "firebaseServer";
    const next = parsed.empty ? null : parsed.config;
    const same = JSON.stringify(next) === JSON.stringify(cfg[key]);
    if (same && (next === null || state.cloud[scope] === "ok")) continue;
    jobs.push({ scope, key, next, changed: !same, remove: next === null });
  }
  if (!jobs.length) return showToast("沒有變更");
  if (jobs.some((j) => j.remove) && !confirm("確定移除這組 firebaseConfig？（雲端資料不會被刪除）")) return;
  savingFb = true;
  try {
    const parts = [];
    const token = viaDrive ? await getAccessToken() : null; // 在點擊動作內先取得授權，之後寫雲端硬碟才不會被擋彈窗
    if (jobs.length) {
      jobs.forEach((j) => { if (j.changed) cfg[j.key] = j.next; });
      if (viaDrive && jobs.some((j) => j.changed)) await pushDrive(token);
      showToast(viaDrive ? "已儲存到雲端硬碟，連線中…" : "連線中…");
      await Promise.all(jobs.map((j) => connectScope(j.scope, token)));
      jobs.forEach((j) => {
        const st = state.cloud[j.scope];
        parts.push(`${label[j.scope]}${j.remove ? "已移除" : st === "ok" ? "已連線" : "連線失敗（" + (state.cloud.detail[j.scope] || "未知原因") + "）"}`);
      });
    }
    state.cloud.ready = true;
    emit("cloud:ready");
    showToast((viaDrive && jobs.length ? "已儲存｜" : "") + (parts.join("｜") || "已儲存"), 5000);
  } catch (e) { showToast("儲存失敗：" + friendlyError(e), 5000); }
  finally { savingFb = false; }
}

// 從雲端硬碟重新讀取（設定 + 兩組 firebaseConfig），並重新連線。scopes 預設兩個都重連
export const pullFromDrive = (scopes) => withBusy(["drive", "server"], () => _pullFromDrive(scopes));
async function _pullFromDrive(scopes = ["server"]) {
  if (!needCloud()) return;
  try {
    const token = await getAccessToken();
    const r = await readConfig(token);
    fileId = r.fileId;
    if (!r.data) { setStatus("drive", "ok", "尚未建立設定檔"); return showToast("雲端硬碟還沒有設定檔"); }
    cfg = { ...BLANK(), ...r.data };
    setStatus("drive", "ok", "已載入雲端設定");
    applySettings(cfg.settings);
    emit("cloud:config", configForUi());
    for (const s of scopes) await connectScope(s, token);
    state.cloud.ready = true;
    emit("cloud:ready");
    showToast("已從雲端硬碟載入");
  } catch (e) { showToast("載入失敗：" + friendlyError(e)); }
}

const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("讀取逾時，請檢查網路")), ms))]);

// 〔還原預設參數〕：不連 Firestore，直接讀雲端硬碟 default 檔的預設參數（日曆 ID、LINE Bot、擴充插件）套用到目前設定。
// 使用者自己改過的會被取代；settings 檔裡對應的項目會一併移除，之後就是「沒改過 = 用 default」。
export const restoreDefaults = () => withBusy(["drive"], _restoreDefaults);
async function _restoreDefaults() {
  if (!needCloud()) return;
  try {
    const token = await getAccessToken();
    const r = await readConfig(token);
    fileId = r.fileId;
    const d = r.data?.defaults;
    if (!d) return showToast("雲端硬碟的 default 還沒有預設參數，目前沒有可還原的資料");
    if (!confirm("要用雲端硬碟 default 的預設參數還原嗎？\n日曆 ID、LINE Bot、擴充插件會回到預設值（你自己改過的會被取代）。")) return;
    cfg.defaults = d;
    const serverChanged = !!d.firebaseServer && JSON.stringify(d.firebaseServer) !== JSON.stringify(cfg.firebaseServer);
    if (serverChanged) cfg.firebaseServer = d.firebaseServer;
    applying = true;
    try {
      if (Array.isArray(d.calendarIds)) applyCalendarIds(d.calendarIds);
      if (typeof d.lineBotToken === "string" || typeof d.lineRelayUrl === "string" || Array.isArray(d.lineBotIds)) applyLineBotIds(d.lineBotIds, d.lineBotToken, d.lineRelayUrl);
      if (Array.isArray(d.plugins)) applyApps({ ...snapshotApps(), plugins: d.plugins });
    } finally { applying = false; }
    clearTimeout(saveTimer);
    await pushDrive(token);
    pending = false;
    if (serverChanged) { emit("cloud:config", configForUi()); await connectScope("server", token); }
    emit("api:refresh");
    showToast("已還原成雲端硬碟 default 的預設參數");
  } catch (e) { showToast("還原失敗：" + friendlyError(e), 5000); }
}

// 把目前設定 + firebaseConfig 立即寫到雲端硬碟
export const pushToDrive = () => withBusy(["drive"], _pushToDrive);
async function _pushToDrive() {
  if (!needCloud()) return;
  try { await pushDrive(await getAccessToken()); pending = false; setStatus("drive", "ok", "已儲存到雲端"); showToast("已匯出至雲端硬碟"); }
  catch (e) { showToast("匯出失敗：" + friendlyError(e)); }
}
