// 頂部列：帳號徽章、系統設定按鈕（各服務頁再依頁面換成標題或 ︙ 按鈕）
import { headerTemplate } from "./header.template.js";
import { on, emit, state } from "../core/store.js";
import { fillAvatar } from "../core/avatar.js";
import { displayName } from "../core/nickname.js";
import { registerActions } from "../core/actions.js";
import { openCalendarId } from "../core/overlay.js";

export function mountHeader(mountEl) {
  mountEl.innerHTML = headerTemplate;
  registerActions({ "open-calendar-id": () => openCalendarId(), "calendar-today": () => emit("calendar:today"), "bowl-overwrite": () => emit("bowl:overwrite") }); // 家庭日曆的 ︙ ID設定、回到今天
  on("auth:change", renderAccount);
  on("nickname:change", () => renderAccount({ isLoggedIn: state.isLoggedIn, account: state.account }));
  on("route:change", renderRoute);
  renderAccount({ isLoggedIn: state.isLoggedIn, account: state.account });
  renderRoute(state.route);
}

// 「應用程式」頁：不顯示訪客/使用者與系統設定按鈕，左側改放「所有應用」標題
function renderRoute(id) {
  const apps = id === "應用程式";
  const notes = id === "家庭公告";
  const cal = id === "家庭日曆"; // 家庭日曆頁：不顯示大頭貼 / 名稱 / 信箱，右側換成 ︙ ID設定
  const bowl = id === "換誰洗碗"; // 換誰洗碗頁：不顯示大頭貼 / 名稱 / 信箱，個人化（調色盤）換成 ︙ 換誰洗碗設定
  const line = id === "LINE推播"; // LINE推播頁：不顯示大頭貼 / 名稱 / 信箱與調色盤，左側改放「LINE推播」標題
  document.getElementById("headerUser")?.classList.toggle("hidden", apps || notes || cal || bowl || line);
  document.getElementById("headerPaletteBtn")?.classList.toggle("hidden", apps || notes || cal || bowl || line);
  const lnt = document.getElementById("headerLineTitle");
  lnt?.classList.toggle("hidden", !line);
  lnt?.classList.toggle("flex", line);
  const bb = document.getElementById("headerBowlBtn");
  bb?.classList.toggle("hidden", !bowl);
  bb?.classList.toggle("flex", bowl);
  const bs = document.getElementById("headerBowlSaveBtn");
  bs?.classList.toggle("hidden", !bowl);
  bs?.classList.toggle("flex", bowl);
  const bt = document.getElementById("headerBowlTitle");
  bt?.classList.toggle("hidden", !bowl);
  bt?.classList.toggle("flex", bowl);
  const idb = document.getElementById("headerIdBtn");
  idb?.classList.toggle("hidden", !cal);
  idb?.classList.toggle("flex", cal);
  const cs = document.getElementById("headerCalSlot");
  cs?.classList.toggle("hidden", !cal);
  cs?.classList.toggle("flex", cal);
  const tb = document.getElementById("headerTodayBtn");
  tb?.classList.toggle("hidden", !cal);
  tb?.classList.toggle("flex", cal);
  const nt = document.getElementById("headerNotesTitle");
  nt?.classList.toggle("hidden", !notes);
  nt?.classList.toggle("flex", notes);
  const manage = notes && state.isLoggedIn; // 訪客看不到公告，也就不顯示管理
  const mb = document.getElementById("headerManageBtn");
  mb?.classList.toggle("hidden", !manage);
  mb?.classList.toggle("flex", manage);
  const title = document.getElementById("headerTitle");
  title?.classList.toggle("hidden", !apps);
  title?.classList.toggle("flex", apps);
}

function renderAccount({ isLoggedIn, account }) {
  const avatar = document.getElementById("userAvatar");
  const name = document.getElementById("userName");
  const status = document.getElementById("userStatus");
  if (!avatar || !name || !status) return;

  if (isLoggedIn) {
    if (account) fillAvatar(avatar, account);
    else avatar.innerHTML = '<i class="fa-solid fa-user-check text-emerald-400"></i>';
    name.innerText = displayName(account);
    status.innerText = account ? account.email : "";
  } else {
    avatar.replaceChildren();
    avatar.innerHTML = '<i class="fa-solid fa-user-large"></i>';
    name.innerText = "訪客";
    status.innerText = "未登入 Google 帳號";
  }
}
