// 共用 Bottom Sheet：帳號登入
import { bottomSheetTemplate } from "./bottom-sheet.template.js";
import { on } from "../core/store.js";
import { closeSheet } from "../core/overlay.js";

export function mountBottomSheet(mountEl) {
  mountEl.innerHTML = bottomSheetTemplate;
  on("overlay:change", ({ sheet }) => { render(sheet); });
  initResize();
}

function render(type) {
  const sheet = document.getElementById("bottomSheet");
  if (!sheet) return;

  if (!type) {
    sheet.classList.remove("open-default", "open-expanded");
    sheet.classList.add("closed");
    return;
  }

  if (sheet.classList.contains("closed")) {
    sheet.style.height = "";
    sheet.classList.remove("open-expanded");
  }
  sheet.classList.remove("closed");
  sheet.classList.add("open-default");
}

/* ---------- 壓著頂端長條上下拖曳調整高度 ---------- */
// 拖曳：高度跟著手指走（最小 25%、最大 92%）；往下拖到很矮再放開 = 關閉。
// 輕點長條：在預設高度與展開高度之間切換。
const MIN_RATIO = 0.25, MAX_RATIO = 0.92, CLOSE_RATIO = 0.3, TAP_PX = 6;

function initResize() {
  attachSheetResize(document.getElementById("bottomSheet"), closeSheet);
}

// 讓任何「.bottom-sheet + .sheet-header」結構的視窗都能壓著頂端長條拖曳（家庭公告的新增/編輯表單也共用）
export function attachSheetResize(sheet, onClose) {
  const header = sheet?.querySelector(".sheet-header");
  if (!sheet || !header) return;

  let drag = null;

  header.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest("button, select")) return; // 關閉鈕、下拉選單照常運作
    const box = sheet.offsetParent || sheet.parentElement;
    drag = { id: e.pointerId, y0: e.clientY, h0: sheet.offsetHeight, box: box.clientHeight, moved: false, h: sheet.offsetHeight };
    header.setPointerCapture?.(e.pointerId);
    sheet.classList.add("dragging");
  });

  header.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = drag.y0 - e.clientY; // 往上拖 = 變高
    if (Math.abs(dy) > TAP_PX) drag.moved = true;
    if (!drag.moved) return;
    drag.h = Math.min(drag.box * MAX_RATIO, Math.max(drag.box * 0.12, drag.h0 + dy));
    sheet.style.height = drag.h + "px";
  });

  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    sheet.classList.remove("dragging");
    header.releasePointerCapture?.(d.id);
    if (!d.moved) { // 輕點：預設 ⇄ 展開
      sheet.style.height = "";
      const expand = !sheet.classList.contains("open-expanded");
      sheet.classList.toggle("open-expanded", expand);
      sheet.classList.toggle("open-default", !expand);
      return;
    }
    if (d.h < d.box * CLOSE_RATIO) { sheet.style.height = ""; onClose(); return; }
    d.h = Math.max(d.h, d.box * MIN_RATIO);
    sheet.style.height = d.h + "px";
  };
  header.addEventListener("pointerup", end);
  header.addEventListener("pointercancel", end);
}
