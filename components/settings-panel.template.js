// 右側滑出式系統設定視窗模板
export const settingsPanelTemplate = `
        <div id="settingsPage" class="translate-x-full absolute top-0 bottom-0 right-0 w-[91%] bg-[#fcfbf9] dark:bg-slate-900 rounded-l-[36px] z-50 flex flex-col soft-shadow-lg border-l border-slate-200/60 dark:border-slate-800 transition-transform duration-300 ease-out overflow-hidden">
            
            <!-- Top Sticky Navigation Bar -->
            <div class="pt-5 pb-3 px-5 border-b border-slate-200/60 dark:border-slate-800 flex items-center justify-between shrink-0 select-none">
                <div class="flex items-center gap-2">
                    <i id="settingsHeaderIcon" class="fa-solid fa-gear text-base theme-text-primary"></i>
                    <h1 id="settingsHeaderTitle" class="text-base font-black text-slate-800 dark:text-slate-100 tracking-wider">系統設定</h1>
                </div>
                <div class="flex items-center gap-2">
                <button data-action="close-settings" title="關閉設定" class="w-9 h-9 rounded-full bg-slate-200/60 dark:bg-slate-800 hover:bg-rose-100 hover:text-rose-600 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-all active:scale-90">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
                </div>
            </div>

            <!-- Scrollable Settings List -->
            <div class="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar pb-12">

                <!-- 隱私與安全聲明橫幅 (移至系統設定最上方) -->
                <div id="privacyNotice" class="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-2.5 flex items-start gap-2">
                    <i class="fa-solid fa-shield-halved text-amber-600 dark:text-amber-400 text-xs mt-0.5 shrink-0"></i>
                    <div class="text-[10px] text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                        <span class="font-bold">無痕隱私機制：</span>本網頁不保存個人資料，離開網頁或登入/登出後將立刻自動清除所有暫存數據。
                    </div>
                </div>

                <!-- 2. 圖卡二：個人化 (預設收合) -->
                <div id="cardPersonal" class="setting-card bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 soft-shadow-sm overflow-hidden transition-all">
                    <button data-accordion-trigger="personal" aria-expanded="false" aria-controls="contentPersonal" class="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl theme-bg-light theme-text-primary flex items-center justify-center text-base font-bold shrink-0">
                                <i class="fa-solid fa-palette"></i>
                            </div>
                            <div>
                                <h3 id="personalTitle" class="text-xs font-bold text-slate-800 dark:text-slate-100">個人化</h3>
                                <p id="personalDesc" class="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5">暱稱與介面設定</p>
                            </div>
                        </div>
                        <i id="arrowPersonal" class="fa-solid fa-chevron-down text-xs text-slate-400 acc-arrow"></i>
                    </button>
                    <!-- 詳細內容 (預設 hidden 收合) -->
                    <div id="contentPersonal" class="acc-body" data-accordion-body="personal">
                        <div class="acc-inner">
                            <div class="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-700/60 space-y-4">
                        
                        <div data-only="system" class="space-y-4">
<!-- 0. 暱稱（預設為 Google 帳號名稱，登入後存到 Google 雲端硬碟） -->
                        <div class="space-y-2">
                            <div class="flex items-center gap-3">
                                <i class="fa-regular fa-id-badge text-slate-400 text-sm w-4 text-center"></i>
                                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">暱稱</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <input id="nicknameInput" data-input="nickname" type="text" maxlength="20" autocomplete="off" placeholder="暱稱"
                                    class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:theme-border-primary disabled:opacity-50">
                                <button id="nicknameResetBtn" data-action="nickname-reset" disabled
                                    class="shrink-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100">
                                    預設Google名稱
                                </button>
                            </div>
                            <p id="nicknameNote" class="text-[10px] text-slate-400 pl-7">大廳會顯示「Google帳號(暱稱)」，設定會同步儲存到你的 Google 雲端硬碟。</p>
                        </div>

                        <hr class="border-slate-100 dark:border-slate-700/60">

                        </div>

                    </div>
                </div>
            </div>
                </div>

                <!-- 3. 圖卡三：資料管理 (預設收合) -->
                <div id="cardData" class="setting-card bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 soft-shadow-sm overflow-hidden transition-all">
                    <button data-accordion-trigger="data" aria-expanded="false" aria-controls="contentData" class="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl theme-bg-light theme-text-primary flex items-center justify-center text-base font-bold shrink-0">
                                <i class="fa-solid fa-database"></i>
                            </div>
                            <div>
                                <h3 class="text-xs font-bold text-slate-800 dark:text-slate-100">資料管理</h3>
                                <p class="text-[10px] text-slate-400 dark:text-slate-400 mt-0.5">Google 雲端硬碟與 Firestore 設定</p>
                            </div>
                        </div>
                        <i id="arrowData" class="fa-solid fa-chevron-down text-xs text-slate-400 acc-arrow"></i>
                    </button>
                    <!-- 詳細內容 (預設 hidden 收合) -->
                    <div id="contentData" class="acc-body" data-accordion-body="data">
                        <div class="acc-inner">
                            <div class="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-700/60 space-y-4">
                        <!-- 1. Google 雲端硬碟 -->
                        <div class="space-y-2">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-2.5">
                                    <i class="fa-brands fa-google-drive text-amber-500 text-lg"></i>
                                    <span class="text-xs font-bold text-slate-700 dark:text-slate-200">Google 雲端硬碟</span>
                                </div>
                                <span id="gdriveStatusBadge" class="text-[10px] text-slate-400">訪客模式</span>
                            </div>

                            <div id="gdriveGuestBox" class="bg-slate-50 dark:bg-slate-700/40 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                                <div class="text-[11px] text-slate-500 dark:text-slate-400">
                                    需登入會員帳號方可使用雲端同步
                                </div>
                                <button data-action="open-login-from-settings" class="px-3 py-1.5 theme-bg-primary text-white text-xs font-bold rounded-xl soft-shadow-sm hover:opacity-90 active:scale-95 transition-all flex items-center gap-1">
                                    <i class="fa-solid fa-right-to-bracket text-xs"></i>
                                    <span>帳號登入</span>
                                </button>
                            </div>

                            <div id="gdriveUserBox" class="hidden space-y-2">
                                <div class="flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl p-2.5 px-3">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span id="gdriveAvatar" class="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-emerald-600 text-white flex items-center justify-center text-xs font-black">
                                            <i class="fa-solid fa-circle-check text-xs"></i>
                                        </span>
                                        <div class="flex flex-col min-w-0">
                                            <span id="gdriveName" class="text-[11px] font-black text-emerald-900 dark:text-emerald-200 truncate"></span>
                                            <span id="gdriveEmail" class="text-[10px] font-bold text-emerald-800/80 dark:text-emerald-300/80 truncate"></span>
                                        </div>
                                    </div>
                                    <button data-action="logout" class="text-[10px] text-slate-400 hover:text-slate-600 underline">登出</button>
                                </div>
                            </div>
                        </div>

                        <hr class="border-slate-100 dark:border-slate-700/60">

                        <!-- 2. firebase Firestore 資料庫 -->
                        <div class="space-y-3">
                            <div class="flex items-center gap-2.5">
                                <i class="fa-solid fa-fire text-orange-500 text-lg"></i>
                                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">firebase Firestore 資料庫</span>
                            </div>

                            <!-- 伺服器 Server 功能區塊：未登入預設上鎖；內容預設收合，避免直接顯示 config -->
                            <div class="bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-200/80 dark:border-slate-700">
                                <button type="button" data-fold-trigger="fbServer" aria-expanded="false" class="w-full p-3 flex items-center justify-between gap-2 text-left">
                                    <span class="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <i class="fa-solid fa-server text-xs text-orange-500"></i>
                                        <span>firebaseConfig (伺服器 Server)</span>
                                    </span>
                                    <span class="flex items-center gap-2">
                                        <span id="firebaseServerBadge" class="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                            <i class="fa-solid fa-lock text-[9px]"></i> 需登入帳號
                                        </span>
                                        <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 acc-arrow"></i>
                                    </span>
                                </button>
                                <div class="acc-body" data-fold-body="fbServer">
                                    <div class="acc-inner">
                                        <div class="px-3 pb-3 space-y-2">
                                            <textarea id="firebaseServerInput" rows="2" disabled placeholder="貼上伺服器 firebaseConfig..." class="w-full px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-[11px] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-orange-500 disabled:opacity-50 disabled:cursor-not-allowed resize-none"></textarea>
                                            <p class="text-[10px] text-slate-400 leading-relaxed">需登入 Google 帳號才能使用；設定存在你的雲端硬碟。</p>
                                        </div>
                                    </div>
                                </div>
                            </div>


                            <button id="firebaseSaveBtn" data-action="fb-save" class="w-full py-2.5 rounded-xl theme-bg-primary text-white text-xs font-bold soft-shadow-sm hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-1.5">
                                <i class="fa-solid fa-floppy-disk"></i> 儲存並同步
                            </button>
                        </div>

                        <hr class="border-slate-100 dark:border-slate-700/60">

                        <!-- 3. LINE Notify：標題在收合外面（同 firebase），底下三個各自可收合：Apps Script、Bot Token、接收對象 -->
                        <div class="space-y-3">
                            <div class="flex items-center gap-2.5">
                                <i class="fa-brands fa-line text-emerald-500 text-lg"></i>
                                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">LINE Notify</span>
                                <span id="lineBotCount" class="text-[10px] font-medium text-slate-400"></span>
                            </div>
                            <div class="bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-200/80 dark:border-slate-700">
                                <button type="button" data-fold-trigger="lineRelay" aria-expanded="false" class="w-full p-3 flex items-center justify-between gap-2 text-left">
                                    <span class="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <i class="fa-solid fa-code text-xs text-emerald-500"></i>
                                        <span>Apps Script</span>
                                    </span>
                                    <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 acc-arrow"></i>
                                </button>
                                <div class="acc-body" data-fold-body="lineRelay">
                                    <div class="acc-inner">
                                        <div class="px-3 pb-3 space-y-3">
                                        <div class="space-y-2">
                                            <label for="lineRelayUrl" class="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">中繼站 URL<span class="text-[10px] font-medium text-slate-400 ml-1">（Google Apps Script 網址）</span></label>
                                            <input id="lineRelayUrl" type="text" inputmode="url" data-lpignore="true" data-1p-ignore data-form-type="other" name="x-line-relay-url" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" class="select-text w-full min-w-0 px-3 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none theme-focus-border">
                                            <p id="lineRelayUrlState" class="text-[10px] text-slate-400"></p>
                                        </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-200/80 dark:border-slate-700">
                                <button type="button" data-fold-trigger="lineToken" aria-expanded="false" class="w-full p-3 flex items-center justify-between gap-2 text-left">
                                    <span class="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <i class="fa-solid fa-key text-xs text-emerald-500"></i>
                                        <span>Bot Token</span>
                                    </span>
                                    <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 acc-arrow"></i>
                                </button>
                                <div class="acc-body" data-fold-body="lineToken">
                                    <div class="acc-inner">
                                        <div class="px-3 pb-3 space-y-3">
                                        <div class="space-y-2">
                                            <label for="lineBotToken" class="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">Bot Token<span class="text-[10px] font-medium text-slate-400 ml-1">（Channel access token）</span></label>
                                            <div class="flex items-center gap-2">
                                                <input id="lineBotToken" type="text" data-mask="on" data-lpignore="true" data-1p-ignore data-form-type="other" name="x-line-bot-token" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="貼上 Bot Token" class="select-text flex-1 min-w-0 px-3 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none theme-focus-border">
                                                <button type="button" data-action="linebot-token-eye" aria-label="顯示或隱藏 Bot Token" class="shrink-0 w-10 h-10 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-400 flex items-center justify-center active:scale-90 transition"><i id="lineBotTokenEye" class="fa-solid fa-eye text-sm"></i></button>
                                            </div>
                                            <p id="lineBotTokenState" class="text-[10px] text-slate-400"></p>
                                        </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-200/80 dark:border-slate-700">
                                <button type="button" data-fold-trigger="lineTargets" aria-expanded="false" class="w-full p-3 flex items-center justify-between gap-2 text-left">
                                    <span class="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                        <i class="fa-solid fa-user-group text-xs text-emerald-500"></i>
                                        <span>接收對象</span>
                                    </span>
                                    <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 acc-arrow"></i>
                                </button>
                                <div class="acc-body" data-fold-body="lineTargets">
                                    <div class="acc-inner">
                                        <div class="px-3 pb-3 space-y-3">
                                        <div class="space-y-2">
                                            <label for="lineBotName" class="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">名稱<span class="text-[10px] font-medium text-slate-400 ml-1">（可不填，最多 20 字）</span></label>
                                            <input id="lineBotName" type="text" maxlength="20" autocomplete="off" enterkeyhint="next" placeholder="例如：媽媽" class="select-text w-full px-3 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none theme-focus-border">
                                            <label for="lineBotValue" class="text-[11px] font-bold text-slate-700 dark:text-slate-200 block pt-1">User ID</label>
                                            <input id="lineBotValue" type="text" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="例如：U1234abcd…" class="select-text w-full px-3 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none theme-focus-border">
                                            <button type="button" data-action="linebot-add" class="w-full py-2.5 rounded-xl theme-bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fa-solid fa-plus"></i> 新增 User ID</button>
                                        </div>
                                        <div id="lineBotList" class="space-y-2"></div>
                                        <p class="text-[10px] text-slate-400 leading-relaxed">Bot Token 只有一組，底下的 User ID 可新增多個、數量不限；登入 Google 後會自動存到你的雲端硬碟，換手機也會帶著走。</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
                </div>

                <!-- 登出按鈕 (右側視窗最下方，僅在已登入 Google 帳號時顯示) -->
                <div id="settingsLogoutBox" class="hidden pt-2 pb-4">
                    <button data-action="logout" class="w-full py-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95">
                        <i class="fa-solid fa-right-from-bracket"></i>
                        <span>登出帳號</span>
                    </button>
                </div>

            </div>
        </div>
`;
