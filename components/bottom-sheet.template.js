// 共用 Bottom Sheet（帳號登入）模板
export const bottomSheetTemplate = `
        <div id="bottomSheet" class="bottom-sheet closed absolute bottom-0 left-0 right-0 bg-[#fcfbf9] dark:bg-slate-900 rounded-t-[36px] z-50 flex flex-col justify-between soft-shadow-lg border-t border-slate-200/60 dark:border-slate-800">
            <!-- 共用 Header -->
            <div class="sheet-header pt-3 pb-2 px-5 flex flex-col shrink-0 select-none cursor-ns-resize touch-none border-b border-slate-200/60 dark:border-slate-800">
                <div class="w-full flex justify-center py-1">
                    <div class="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full hover:bg-slate-400 transition-colors"></div>
                </div>
                <div class="w-full flex items-center justify-between mt-1">
                    <div class="w-10 h-10 shrink-0"></div>
                    <div id="sheetHeaderTitle" class="flex items-center gap-2">
                        <i class="fa-solid fa-right-to-bracket text-base theme-text-primary"></i>
                        <span class="text-lg font-black text-slate-800 dark:text-slate-100 tracking-wider">帳號登入</span>
                    </div>
                    <button data-action="close-sheet" title="關閉視窗" class="w-10 h-10 rounded-full bg-slate-200/60 dark:bg-slate-800 hover:bg-rose-100 hover:text-rose-600 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-all active:scale-90">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>
            </div>

            <!-- 帳號登入 (使用 Google 帳號登入) -->
            <div id="sheetContentLogin" class="flex-1 flex flex-col justify-center items-center px-6 py-8 space-y-6">
                <div class="text-center space-y-2">
                    <div class="w-14 h-14 rounded-3xl theme-bg-light theme-text-primary flex items-center justify-center text-2xl mx-auto mb-2 soft-shadow-sm">
                        <i class="fa-solid fa-user-lock"></i>
                    </div>
                    <h3 class="text-base font-bold text-slate-800 dark:text-slate-100">會員帳號登入</h3>
                    <p class="text-xs text-slate-400 dark:text-slate-400">請登入帳號以同步雲端資料與使用完整功能</p>
                </div>

                <!-- 使用 Google 帳號登入按鈕 -->
                <button data-action="login-google" class="w-full max-w-xs py-3.5 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-700 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 soft-shadow-sm transition-all active:scale-95 cursor-pointer">
                    <i class="fa-brands fa-google text-lg text-red-500"></i>
                    <span>使用 Google 帳號登入</span>
                </button>
            </div>

        </div>
`;
