'use strict';
// Display-only Taiwan Traditional Chinese; keep model IDs, dates and filter values canonical.
(()=>{
const pairs=[
  ["Earlier design review retained as supporting evidence.", "保留先前設計審查作為參考紀錄。"],
  ["Published marketing content; remaining claims review belongs to website maintenance.", "行銷內容已發布；剩餘宣稱審查歸入官網維護。"],
  ["Reviewed on 4 Dec; outstanding claims remain subject to verification.", "12/4 已檢視；其餘宣稱仍須確認依據。"],
  ["Published website privacy wording; hosting and handling follow-up remains open.", "網站隱私文案已發布；主機與資料處理後續待確認。"],
  ["Reviewed on 4 Dec; legal and infrastructure follow-up remains separate.", "12/4 已檢視；法務與基礎設施後續另行追蹤。"],
  ["Early access is live; automated enquiry delivery remains open.", "搶先體驗已上線；自動詢問寄送待完成。"],
  ["Enquiry service readiness remains part of website maintenance.", "詢問寄送服務就緒納入官網維護。"],
  ["Website stabilisation and monitoring", "官網維護與監測"],
  ["Hosting, enquiry delivery, search and analytics follow-up.", "主機、詢問寄送、搜尋與分析後續。"],
  ["Ongoing maintenance; no additional delivery date assigned.", "持續維護；未另訂交付日期。"],
  ["Official website live", "官網已上線"],
  ["Marketing website, privacy and early access published. Reviewed 4 Dec.", "官網、隱私告知及搶先體驗已發布，12/4 已檢視。"],
  ["Marketing website publication is separate from portal acceptance.", "官網發布與登入入口驗收分開。"],
  ["Current public website reviewed.", "已檢視現行公開官網。"],
  ["Marketing website published.", "官網已發布。"],
  ["Public delivery tracking and QR access", "公開配送查件與 QR 入口"],
  ["Tracking number and QR lookup, delivery status, ETA and history.", "配送單號與 QR 查件、配送狀態、ETA 與歷程。"],
  ["Role-based portal entry", "依角色進入服務"],
  ["Carrier, Shipper and Consignee entry with role-specific access.", "Carrier、Shipper 與 Consignee 入口及各角色存取權限。"],
  ["Customer portal workflows", "客戶端服務功能"],
  ["Order creation, Excel import, order history, billing and received deliveries.", "建立訂單、Excel 匯入、訂單歷程、帳務及收貨配送查詢。"],
  ["Customer website features", "客戶端網站功能"],
  ["Future scope; capacity and acceptance remain open.", "後續範圍；產能與驗收待確認。"],
  ["Parked", "暫緩"],
  ["Released", "已上線"],
  ["In progress", "進行中"],
  ["Warehouse return and GPS continuity", "回倉與定位連續性"],
  ["Driver sign-in continuity", "司機登入狀態延續"],
  ["Manually completed order visibility", "手動完成訂單的顯示規則"],
  ["Sign-off after itinerary changes", "行程異動後的簽收復原"],
  ["Multi-order driver reporting", "多筆訂單司機回報"],
  ["Complete the remaining warehouse return and navigation continuity checks.", "完成剩餘回倉與導航連續性驗證。"],
  ["Verify sign-in continuity after shift changes.", "驗證換班後登入狀態延續。"],
  ["Keep completed orders out of active driver work.", "將已完成訂單排除於司機待辦作業。"],
  ["Recover sign-off safely after route changes.", "行程異動後安全恢復簽收流程。"],
  ["Support eligible order selection and independent reporting receipts.", "支援符合資格的訂單選取及逐筆回報回執。"],
  ["In progress", "進行中"],
  ["Conditional", "有條件"],
  ["Awaiting decision", "待決策"],
  ["Conditional release forecast; readiness, acceptance and release approval are required.", "條件式上線預估，須確認就緒、通過驗收並取得上線核准。"],
  ["Additional driver workflow scope is shown as conditional forecasts. Existing targets remain unchanged; capacity validation is open.", "新增司機作業範圍以條件式預估呈現，原定目標不變，產能仍待確認。"],
  [
    "SenditGo · Current roadmap",
    "SenditGo · 交付路線圖"
  ],
  [
    "Archived roadmaps · HOLIEN",
    "HOLIEN · 歷史交付路線圖"
  ],
  [
    "Current work",
    "目前工作"
  ],
  [
    "Fit chart",
    "縮放至視窗"
  ],
  [
    "Monthly",
    "月檢視"
  ],
  [
    "Weekly",
    "週檢視"
  ],
  [
    "Release / target",
    "上線／目標"
  ],
  [
    "Release",
    "上線"
  ],
  [
    "Feature details",
    "功能詳細資訊"
  ],
  [
    "Full-size chart ↗",
    "完整尺寸甘特圖 ↗"
  ],
  [
    "Archived roadmaps",
    "歷史路線圖"
  ],
  [
    "Next agreed delivery target",
    "下一個交付目標"
  ],
  [
    "Web V2 prototype, future-date assignment, fleet notifications and GA4",
    "Web V2 原型、未來配送日期指派、依車隊篩選通知及 GA4"
  ],
  [
    "Every two weeks · 24 Dec exception for this cycle",
    "每兩週一次 · 本次調整為 12 月 24 日"
  ],
  [
    "Web V2 theme and aesthetics",
    "Web V2 主題與外觀更新"
  ],
  [
    "Order Management, order details, proof of delivery and lists",
    "訂單管理、訂單明細、簽收證明及清單"
  ],
  [
    "Create Order and manager-controlled order redistribution",
    "建立訂單與管理端訂單重新分配"
  ],
  [
    "Full delivery calendar",
    "完整交付時程"
  ],
  [
    "Scope requires acceptance and release approval.",
    "功能須通過驗收並取得上線核准。"
  ],
  [
    "Workstream",
    "工作項目"
  ],
  [
    "Platform",
    "平台"
  ],
  [
    "Status",
    "狀態"
  ],
  [
    "Find a feature",
    "搜尋功能"
  ],
  [
    "Clear",
    "清除篩選"
  ],
  [
    "Full identified V2 scope: conditional base forecast",
    "目前規劃的 V2 完整範圍：基準情境預估"
  ],
  [
    "business target is unchanged.",
    "的營運目標維持不變。"
  ],
  [
    "Forecasts are provisional planning estimates. Agreed targets remain visible when the forecast differs. Dates require readiness, acceptance and release approval.",
    "預估日期僅供規劃。若與原定目標不同，仍保留原定日期。實際上線須確認開發進度、通過驗收並取得核准。"
  ],
  [
    "Design / scope",
    "設計／範圍"
  ],
  [
    "Implementation",
    "開發"
  ],
  [
    "Testing",
    "測試"
  ],
  [
    "Solid = evidenced / confirmed · Dashed = forecast · Blank dates remain open",
    "實線＝已有紀錄或已確認 · 虛線＝預估 · 空白＝日期未定"
  ],
  [
    "One row per delivery feature. Agreed targets and provisional stage dates are shown separately.",
    "每列呈現一項功能，分別顯示原定目標與各階段預估日期。"
  ],
  [
    "Agreed delivery targets:",
    "原定交付目標："
  ],
  [
    "One feature per row · Design / API / implementation / testing / release · Unknown dates stay open",
    "每列一項功能 · 設計／API／開發／測試／上線 · 未確認日期留空"
  ],
  [
    "Solid = evidenced / confirmed · Dashed = forecast · Agreed targets remain visible when the forecast differs",
    "實線＝已有紀錄或已確認 · 虛線＝預估 · 原定目標與預估分開呈現"
  ],
  [
    "Feature",
    "功能"
  ],
  [
    "Start",
    "開始"
  ],
  [
    "◆ Delivery and decision checkpoints",
    "◆ 交付與決策檢查點"
  ],
  [
    "Target · 12-11",
    "目標 · 12/11"
  ],
  [
    "Target · 12-24",
    "目標 · 12/24"
  ],
  [
    "Target · 01-08",
    "目標 · 1/8"
  ],
  [
    "Target · 01-22",
    "目標 · 1/22"
  ],
  [
    "Full V2 forecast",
    "完整 V2 預估"
  ],
  [
    "Official Website",
    "官方網站"
  ],
  [
    "Web visual migration",
    "Web 外觀更新"
  ],
  [
    "Web V2",
    "Web V2"
  ],
  [
    "Driver App V2",
    "司機 App V2"
  ],
  [
    "Operational enhancements",
    "營運功能強化"
  ],
  [
    "Analytics and rollout",
    "數據分析與上線"
  ],
  [
    "Theme and prototype",
    "主題與原型"
  ],
  [
    "Order operations",
    "訂單作業"
  ],
  [
    "Analytics",
    "數據分析"
  ],
  [
    "Verification follow-up",
    "後續驗證"
  ],
  [
    "Order Management",
    "訂單管理"
  ],
  [
    "Order creation and dispatch",
    "建單與派送"
  ],
  [
    "Driver journey",
    "司機操作流程"
  ],
  [
    "Driver recovery",
    "司機操作復原"
  ],
  [
    "Route and roster",
    "路線與班表"
  ],
  [
    "Driver guidance",
    "司機操作引導"
  ],
  [
    "Navigation and lists",
    "導覽與清單"
  ],
  [
    "Permissions",
    "權限"
  ],
  [
    "Rollout",
    "上線"
  ],
  [
    "Website launch readiness",
    "官網上線準備"
  ],
  [
    "Planned",
    "已規劃"
  ],
  [
    "Review recorded",
    "已記錄審查結果"
  ],
  [
    "Date open",
    "時程未定"
  ],
  [
    "Forecast",
    "預估"
  ],
  [
    "Actual",
    "實際紀錄"
  ],
  [
    "Confirmed",
    "已確認"
  ],
  [
    "Target",
    "目標"
  ],
  [
    "TBD",
    "待確認"
  ],
  [
    "Not required",
    "無須安排"
  ],
  [
    "Not dated",
    "日期未定"
  ],
  [
    "Web",
    "Web"
  ],
  [
    "Android",
    "Android"
  ],
  [
    "iOS",
    "iOS"
  ],
  [
    "Website",
    "網站"
  ],
  [
    "Web V2 prototype",
    "Web V2 原型"
  ],
  [
    "A reviewable prototype for the Web V2 design.",
    "提供 Web V2 設計原型供審查。"
  ],
  [
    "Shared Web components",
    "Web 共用元件"
  ],
  [
    "Apply the new visual system to shared controls while preserving existing behaviour.",
    "將新版視覺設計套用至共用元件，保留現有操作行為。"
  ],
  [
    "Web V2 theme across existing pages",
    "既有頁面套用 Web V2 主題"
  ],
  [
    "Complete the visual update across existing Web pages.",
    "完成既有 Web 頁面的外觀更新。"
  ],
  [
    "Future-date order assignment",
    "未來配送日期指派"
  ],
  [
    "Assign eligible orders to a future delivery date.",
    "將符合條件的訂單指派至未來的配送日期。"
  ],
  [
    "Notifications filtered by fleet",
    "依車隊篩選通知"
  ],
  [
    "Filter notifications by authorised fleet.",
    "依使用者具備權限的車隊篩選通知。"
  ],
  [
    "GA4 for Web and Driver Apps",
    "Web 與司機 App 的 GA4"
  ],
  [
    "Verify analytics across Web, Android and iOS.",
    "驗證 Web、Android 與 iOS 的數據追蹤。"
  ],
  [
    "Delivery reporting verification",
    "配送報表驗證"
  ],
  [
    "Verify delivery reporting behaviour.",
    "確認配送報表的功能及資料呈現。"
  ],
  [
    "Driver reporting verification",
    "司機問題回報驗證"
  ],
  [
    "Verify driver reporting and recovery behaviour.",
    "驗證司機問題回報及後續復原流程。"
  ],
  [
    "Order Management List and Map",
    "訂單管理清單與地圖"
  ],
  [
    "Deliver the next Order Management workflow across list and map views.",
    "完成新版訂單管理在清單與地圖檢視中的操作流程。"
  ],
  [
    "Order Details and direct proof of delivery",
    "訂單明細與直接查閱簽收證明"
  ],
  [
    "Provide eligible order edits and direct access to proof of delivery from Orders.",
    "支援符合條件的訂單編輯，並可從訂單直接查閱簽收證明。"
  ],
  [
    "Order Details and direct proof of",
    "訂單明細與直接查閱"
  ],
  [
    "delivery",
    "交付"
  ],
  [
    "Orders and Run Sheets lists",
    "訂單與運送計劃清單"
  ],
  [
    "Apply shared list behaviours to Orders and Run Sheets.",
    "統一訂單與運送計劃的清單操作行為。"
  ],
  [
    "Future Shift planning",
    "未來班次安排"
  ],
  [
    "Support the planned workflow for arranging future orders.",
    "支援未來日期訂單的班次安排流程。"
  ],
  [
    "Return-order address display",
    "退貨訂單地址顯示"
  ],
  [
    "Complete address presentation for return orders.",
    "完成退貨訂單的地址顯示功能。"
  ],
  [
    "Empty Run Sheet handling",
    "空運送計劃處理"
  ],
  [
    "Complete the remaining empty Run Sheet workflow checks.",
    "完成空運送計劃的剩餘流程驗證。"
  ],
  [
    "Create Order and import",
    "建立與匯入訂單"
  ],
  [
    "Create and import delivery orders.",
    "支援建立及匯入配送訂單。"
  ],
  [
    "Manager-controlled order redistribution",
    "管理端訂單重新分配"
  ],
  [
    "Redistribute orders through the manager-controlled dispatch workflow.",
    "由管理端透過派送流程重新分配訂單。"
  ],
  [
    "Manager-controlled order",
    "管理端訂單"
  ],
  [
    "redistribution",
    "重新分配"
  ],
  [
    "Product scan feedback",
    "商品掃描結果提示"
  ],
  [
    "Present clear feedback after product scans.",
    "在商品掃描後清楚顯示結果提示。"
  ],
  [
    "Driver support contacts",
    "司機聯絡支援"
  ],
  [
    "Provide driver access to operational support contacts.",
    "讓司機可直接取得營運支援的聯絡方式。"
  ],
  [
    "Core driver journey",
    "司機核心操作流程"
  ],
  [
    "Update the core driver workflow.",
    "更新司機的核心操作流程。"
  ],
  [
    "Scanning and proof recovery",
    "掃描與簽收證明復原"
  ],
  [
    "Support scanning and proof-of-delivery recovery.",
    "支援掃描及簽收證明相關的復原流程。"
  ],
  [
    "Driver navigation and location",
    "司機導航與定位"
  ],
  [
    "Enhance navigation recovery after address changes and optimise location visibility.",
    "強化地址變更後的導航復原，並最佳化定位資訊顯示。"
  ],
  [
    "Route Planning and Roster Management",
    "路線規劃與班表管理"
  ],
  [
    "Update route planning and roster workflows.",
    "更新路線規劃與班表操作流程。"
  ],
  [
    "Route Planning and Roster",
    "路線規劃與班表"
  ],
  [
    "Management",
    "管理"
  ],
  [
    "Continue at another eligible stop",
    "繼續至其他符合條件的站點"
  ],
  [
    "Support continuation at another eligible stop on the same run.",
    "支援在同一趟配送中，繼續前往其他符合條件的站點。"
  ],
  [
    "Operational completion indicators",
    "配送作業完成狀態指標"
  ],
  [
    "Show progress and completion indicators.",
    "顯示作業進度及完成狀態。"
  ],
  [
    "Driver tutorial and guided practice",
    "司機操作教學與練習"
  ],
  [
    "Provide guided practice for the driver workflow.",
    "提供司機操作流程的引導式練習。"
  ],
  [
    "Fleet Web navigation",
    "Fleet Web 導覽"
  ],
  [
    "Complete the remaining navigation and information-architecture changes.",
    "完成其餘導覽及資訊架構調整。"
  ],
  [
    "Continuous lists",
    "連續清單"
  ],
  [
    "Optimise continuous list navigation.",
    "最佳化連續清單的瀏覽操作。"
  ],
  [
    "Management list sorting and filtering",
    "管理清單排序與篩選"
  ],
  [
    "Apply sorting and filtering to management lists.",
    "在管理清單提供排序與篩選功能。"
  ],
  [
    "Management list sorting and",
    "管理清單排序與"
  ],
  [
    "filtering",
    "篩選"
  ],
  [
    "Role templates and permissions",
    "角色範本與權限"
  ],
  [
    "Provide predefined role templates and permissions.",
    "提供預先設定的角色範本與權限。"
  ],
  [
    "Integrated V2 rollout",
    "V2 整合驗收與上線"
  ],
  [
    "Complete cross-feature validation and rollout of the identified scope.",
    "完成目前規劃範圍的跨功能驗收及上線。"
  ],
  [
    "Website design and accessibility review",
    "官網設計與無障礙審查"
  ],
  [
    "Website design and accessibility",
    "官網設計與無障礙"
  ],
  [
    "review",
    "審查"
  ],
  [
    "Recorded design and accessibility review. Further review dates remain open.",
    "已記錄設計及無障礙審查，後續審查日期尚未安排。"
  ],
  [
    "Website content approval",
    "官網文案確認"
  ],
  [
    "Review website content and product claims before launch.",
    "上線前確認官網內容與產品相關描述。"
  ],
  [
    "Website privacy notice",
    "官網隱私權聲明"
  ],
  [
    "Complete the privacy notice review before launch.",
    "上線前完成隱私權聲明審查。"
  ],
  [
    "Website enquiry delivery",
    "官網詢問表單寄送"
  ],
  [
    "Verify successful delivery of website enquiries.",
    "驗證官網詢問表單能成功送達。"
  ],
  [
    "Search, performance and analytics",
    "搜尋曝光、效能與數據分析"
  ],
  [
    "Verify website discovery, performance and analytics.",
    "驗證官網搜尋曝光、效能及數據追蹤。"
  ],
  [
    "Website launch approval",
    "官網上線核准"
  ],
  [
    "Launch after the required website checks and approval.",
    "完成官網必要檢查並取得核准後上線。"
  ],
  [
    "Stage dates are provisional. The agreed target remains visible when the forecast differs.",
    "各階段日期為暫定預估；若與原定目標不同，仍保留原定日期。"
  ],
  [
    "Provisional start of the remaining work.",
    "剩餘工作的預計開始日期。"
  ],
  [
    "Provisional design and scope checkpoint.",
    "預計完成設計與範圍確認的日期。"
  ],
  [
    "Not required for this feature.",
    "此功能無須安排此階段。"
  ],
  [
    "Provisional implementation start.",
    "預計開始開發的日期。"
  ],
  [
    "Provisional code-readiness checkpoint; acceptance testing follows.",
    "預計開發完成日期，後續仍須進行驗收測試。"
  ],
  [
    "Provisional completion of the feature acceptance checks.",
    "預計完成功能驗收測試的日期。"
  ],
  [
    "Conditional release forecast, subject to feature acceptance and release approval.",
    "預估上線日期，仍須通過功能驗收及取得上線核准。"
  ],
  [
    "Agreed target retained separately from the forecast.",
    "原定目標與預估日期分開保留。"
  ],
  [
    "Date not confirmed.",
    "日期尚未確認。"
  ],
  [
    "Conditional date by which the API is needed; this is not a readiness confirmation.",
    "整合所需的 API 最晚提供日期，不代表 API 已就緒。"
  ],
  [
    "Readiness recorded as of this date; original completion date is not established.",
    "截至此日已有開發就緒紀錄，原始完成日期尚未確認。"
  ],
  [
    "Existing website review checkpoint; no start or launch date inferred.",
    "既有官網審查紀錄，不據此推定開發開始或上線日期。"
  ],
  [
    "Recorded review",
    "審查紀錄"
  ],
  [
    "Provisional stage dates; release approval remains required.",
    "階段日期為暫定預估，仍須取得上線核准。"
  ],
  [
    "Design / scope ready",
    "設計／範圍確認"
  ],
  [
    "API required by",
    "API 最晚須就緒日期"
  ],
  [
    "API ready",
    "API 就緒"
  ],
  [
    "API due",
    "API 需求日"
  ],
  [
    "Implementation start",
    "開始開發"
  ],
  [
    "Build starts",
    "開發開始"
  ],
  [
    "Web/App ready",
    "Web／App 開發就緒"
  ],
  [
    "Web/App",
    "Web／App"
  ],
  [
    "Testing finish",
    "測試完成"
  ],
  [
    "Tests finish",
    "測試完成"
  ],
  [
    "Agreed release target",
    "原定上線目標"
  ],
  [
    "Agreed target",
    "原定目標"
  ],
  [
    "Forecast release",
    "預估上線"
  ],
  [
    "Decision review",
    "決策審查"
  ],
  [
    "Design",
    "設計"
  ],
  [
    "As of",
    "截至"
  ],
  [
    "Today",
    "今天"
  ],
  [
    "Updated",
    "更新日期"
  ],
  [
    "Taipei · One row per delivery feature. Select a row or checkpoint for all stage dates, target/forecast differences and dependencies.",
    "台北時間 · 每列一項功能，點選功能或檢查點可查看各階段日期、目標與預估差異及相依項目。"
  ],
  [
    "No current delivery feature matches. Adjust the filters or open Feature details.",
    "找不到符合條件的功能。請調整篩選條件或開啟功能詳細資訊。"
  ],
  [
    "Undated scope and decisions",
    "尚未排程的功能與決策"
  ],
  [
    "These records remain visible while dates or scope are unresolved. Review checkpoints do not imply an implementation start or release.",
    "尚未確認範圍或日期的項目仍會保留。審查日期不代表已開始開發或已上線。"
  ],
  [
    "Scope",
    "範圍"
  ],
  [
    "Planned delivery",
    "預計交付"
  ],
  [
    "Next checkpoint",
    "下個檢查點"
  ],
  [
    "What is needed",
    "待確認事項"
  ],
  [
    "Open a feature for its design, API, implementation, testing and release dates. This public summary shares the current schedule; detailed operational records are maintained privately.",
    "展開功能即可查看設計、API、開發、測試及上線日期。此公開摘要呈現目前時程，詳細營運紀錄另於內部維護。"
  ],
  [
    "Enable JavaScript for filtering and feature details, or open the full-size chart above.",
    "請啟用 JavaScript 以使用篩選及功能詳細資訊，或開啟上方的完整尺寸甘特圖。"
  ],
  [
    "Release outlook",
    "上線時程概覽"
  ],
  [
    "The conditional forecast remains 11 December. Feature acceptance and release approval are required.",
    "目前仍預估於 12 月 11 日交付，須通過功能驗收及取得上線核准。"
  ],
  [
    "Agreed target: 24 December. Conditional forecast: shared controls on 8 January and page coverage on 19 February.",
    "原定目標為 12 月 24 日。依目前條件，預估 1 月 8 日完成共用元件交付，2 月 19 日完成既有頁面的外觀更新。"
  ],
  [
    "Agreed target: 8 January. Conditional forecast: core packages on 19 February, with remaining follow-ups on 5 March.",
    "原定目標為 1 月 8 日。依目前條件，預估 2 月 19 日交付核心功能，3 月 5 日交付其餘後續項目。"
  ],
  [
    "Agreed target: 22 January. Conditional forecast: 19 March.",
    "原定目標為 1 月 22 日，依目前條件預估為 3 月 19 日。"
  ],
  [
    "Business target",
    "營運目標"
  ],
  [
    "Integrated V2 programme",
    "V2 整合計畫"
  ],
  [
    "Forecast confidence",
    "預估日期依據"
  ],
  [
    "Provisional dates",
    "暫定日期"
  ],
  [
    "Dates are planning estimates. Confirm readiness before treating them as release commitments.",
    "日期僅供規劃估算，須確認各階段就緒後才可承諾上線日期。"
  ],
  [
    "Delivery calendar · every two weeks",
    "雙週交付時程"
  ],
  [
    "Agreed targets remain 11 December, 24 December, 8 January for OM and 22 January for Create Order / Order Redistribution. The later base forecast is shown separately and does not change those targets. Each release still needs readiness, accepted scope and approval.",
    "原定交付目標維持 12 月 11 日、12 月 24 日、1 月 8 日（訂單管理）及 1 月 22 日（建立訂單／訂單重新分配）。較晚的基準預估另行呈現，不變更原定目標。各版本仍須確認開發就緒、完成範圍驗收及取得上線核准。"
  ],
  [
    "Forecast cycle",
    "預估上線週期"
  ],
  [
    "Release checkpoint",
    "上線檢查點"
  ],
  [
    "Conditional planning window. Dates remain subject to readiness, acceptance and release approval.",
    "條件式規劃時段，實際日期仍須確認開發就緒、驗收結果及上線核准。"
  ],
  [
    "Release milestones",
    "上線里程碑"
  ],
  [
    "V2 business target",
    "V2 營運目標"
  ],
  [
    "The agreed business target remains visible.",
    "保留原定營運目標。"
  ],
  [
    "Conditional forecast",
    "條件式預估"
  ],
  [
    "Current provisional forecast; subject to readiness and acceptance.",
    "目前的暫定預估，仍須確認開發就緒並通過驗收。"
  ],
  [
    "Path to release",
    "上線規劃"
  ],
  [
    "The Web V2 prototype, aesthetic update and functional increments are separate deliveries.",
    "Web V2 原型、外觀更新與後續功能分批交付。"
  ],
  [
    "Each feature shows its remaining-work start, design checkpoint, API readiness or required-by date, implementation, code readiness, testing finish and conditional release.",
    "各功能分別記錄剩餘工作開始日期、設計確認、API 就緒或需求日期、開發、程式就緒、測試完成及預估上線日期。"
  ],
  [
    "Blank readiness dates remain open. A required-by date is a dependency forecast, not evidence that the API is ready.",
    "尚未確認的就緒日期留空。API 需求日期是相依項目的預估日期，不代表 API 已就緒。"
  ],
  [
    "Testing belongs to its feature. Separate QA session reservations are not presented as feature delivery bars.",
    "測試時間納入各功能，不將獨立 QA 預留時段列為功能交付進度。"
  ],
  [
    "Agreed targets and forecasts are distinct. Later forecasts do not approve changes to the agreed dates.",
    "原定目標與預估日期分開呈現；較晚的預估不代表已核准變更原定日期。"
  ],
  [
    "The delivery cadence is every two weeks from 11 December, with the explicit 24 December exception.",
    "自 12 月 11 日起採雙週交付，本次明確調整為 12 月 24 日。"
  ],
  [
    "Agreed business target retained.",
    "保留原定營運目標。"
  ],
  [
    "Conditional forecast of the identified feature scope.",
    "目前規劃功能範圍的條件式預估。"
  ],
  [
    "Roadmap controls",
    "路線圖操作"
  ],
  [
    "Timeline scale",
    "時間軸刻度"
  ],
  [
    "Previous weeks",
    "前幾週"
  ],
  [
    "Next weeks",
    "後幾週"
  ],
  [
    "Previous four weeks",
    "前四週"
  ],
  [
    "Next four weeks",
    "後四週"
  ],
  [
    "Search delivery features",
    "搜尋交付功能"
  ],
  [
    "Scrollable current SenditGo Gantt",
    "SenditGo 目前交付甘特圖，可捲動查看"
  ],
  [
    "All workstreams",
    "所有工作項目"
  ],
  [
    "All platforms",
    "所有平台"
  ],
  [
    "All statuses",
    "所有狀態"
  ],
  [
    "All releases",
    "所有上線日期"
  ],
  [
    "Unscheduled",
    "尚未排程"
  ],
  [
    "Visible:",
    "顯示區間："
  ],
  [
    "Not scheduled",
    "尚未排程"
  ],
  [
    "Recorded work/checkpoint:",
    "工作／檢查點紀錄："
  ],
  [
    "Release candidate:",
    "候選上線版本："
  ],
  [
    "Not assigned",
    "尚未安排"
  ],
  [
    "Not booked",
    "尚未預約"
  ],
  [
    "Capacity:",
    "產能："
  ],
  [
    "Stage:",
    "階段："
  ],
  [
    "Recorded window:",
    "紀錄區間："
  ],
  [
    "Delivery reference:",
    "交付參考日期："
  ],
  [
    "Stage",
    "階段"
  ],
  [
    "Date",
    "日期"
  ],
  [
    "Confidence",
    "日期依據"
  ],
  [
    "Condition",
    "條件"
  ],
  [
    "Roadmap ID",
    "路線圖編號"
  ],
  [
    "Surface",
    "系統平台"
  ],
  [
    "Concurrent stream slots",
    "並行工作時段"
  ],
  [
    "Recorded work stage",
    "工作階段紀錄"
  ],
  [
    "Readiness",
    "就緒狀態"
  ],
  [
    "Planned feature window",
    "功能規劃時程"
  ],
  [
    "Earlier supporting window",
    "功能規劃時程"
  ],
  [
    "Recorded work window",
    "工作時程紀錄"
  ],
  [
    "Recorded date confidence",
    "日期紀錄依據"
  ],
  [
    "Scheduling basis",
    "排程依據"
  ],
  [
    "Delivery reference",
    "交付參考日期"
  ],
  [
    "Scheduled through",
    "所屬排程"
  ],
  [
    "Actual date",
    "實際日期"
  ],
  [
    "Supporting records",
    "相關紀錄"
  ],
  [
    "Depends on",
    "相依項目"
  ],
  [
    "Current delivery features",
    "目前交付功能"
  ],
  [
    "Deferred or undated scope",
    "延後或尚未排程的功能"
  ],
  [
    "Supporting evidence and checks",
    "相關證據及驗證"
  ],
  [
    "Completed and historical records",
    "已完成與歷史紀錄"
  ],
  [
    "No records match these filters.",
    "找不到符合篩選條件的紀錄。"
  ],
  [
    "Decision",
    "決策"
  ],
  [
    "Blocked",
    "受阻"
  ],
  [
    "Awaiting",
    "等待確認"
  ],
  [
    "Released",
    "已上線"
  ],
  [
    "Resolved",
    "已解決"
  ],
  [
    "Historical",
    "歷史紀錄"
  ],
  [
    "Archived",
    "已封存"
  ],
  [
    "Cancelled",
    "已取消"
  ],
  [
    "Complete",
    "已完成"
  ],
  [
    "Done",
    "已完成"
  ],
  [
    "Language",
    "語言"
  ],
  [
    "Current SenditGo roadmap",
    "目前 SenditGo 交付路線圖"
  ],
  [
    "These snapshots preserve earlier planning scope and dates. The current SenditGo roadmap is maintained at one stable link; archived dates are not current delivery commitments.",
    "此處保留歷史規劃的範圍與日期。目前的 SenditGo 交付路線圖使用固定網址維護；歷史日期不代表目前的交付承諾。"
  ],
  [
    "archived planning snapshot",
    "歷史規劃快照"
  ],
  [
    "legacy alias",
    "舊版連結"
  ],
  [
    "Archived snapshots retain their original language.",
    "歷史快照保留原始語言。"
  ],
  [
    "Private ticket register",
    "內部工單清單"
  ],
  [
    "Next checkpoint:",
    "下個檢查點："
  ],
  [
    "The",
    "原定"
  ],
  [
    "Start / Design / Build starts /…",
    "開始／設計／開始開發…"
  ],
  [
    "Start / Design / Build starts",
    "開始／設計／開發"
  ],
  [
    "Start / Build starts / Web/App…",
    "開始／開始開發／Web／App 就緒…"
  ],
  [
    "Design / API due / Build starts…",
    "設計／API 需求日／開始開發…"
  ],
  [
    "API due / Web/App ready",
    "API 需求／程式就緒"
  ],
  [
    "Design / Build starts",
    "設計／開發開始"
  ],
  [
    "Start / Build starts",
    "開始／開發開始"
  ],
  [
    "Start / Design",
    "開始／設計"
  ],
  [
    "Tests finish / Release",
    "測試完成／上線"
  ],
  [
    "Web/App…",
    "Web／App…"
  ],
  [
    "of",
    "／"
  ],
  [
    "records",
    "筆紀錄"
  ],
  [
    "April completion target",
    "四月底完成目標"
  ],
  [
    "V2 completion target",
    "V2 完成目標"
  ],
  [
    "Completion target",
    "完成目標"
  ],
  [
    "V2 completion target:",
    "V2 完成目標："
  ],
  [
    "Current uncalibrated full-scope forecast:",
    "目前尚待校準的完整範圍預估："
  ],
  [
    "V2 completion target: 30 Apr 2027. Current uncalibrated full-scope forecast: 9 Jul 2027.",
    "V2 完成目標：2027 年 4 月 30 日。目前尚待校準的完整範圍預估：2027 年 7 月 9 日。"
  ],
  [
    "Web and Driver App V2 completion target.",
    "Web 與司機 App V2 的完成目標。"
  ],
  [
    "Agreed targets",
    "原定目標"
  ],
  [
    "Agreed target phase",
    "已確認目標階段"
  ],
  [
    "New Fleet Web development follows V2; existing compatibility and rollback remain until retirement is approved.",
    "Fleet Web 後續開發以 V2 為主；退場核准前保留既有相容與回復機制。"
  ],
  [
    "Update route planning and roster workflows with weekly shift-based driver allocation, draft suggestions and manual adjustment.",
    "更新路線規劃與班表流程，支援每週依班別分配司機、建議草稿與手動調整。"
  ],
  [
    "Proposed target phase",
    "建議交付階段"
  ],
  [
    "Proposed target",
    "建議目標"
  ],
  [
    "Readiness checkpoint",
    "就緒檢查"
  ],
  [
    "Forecast beyond target",
    "超出目標的預估"
  ],
  [
    "Target delivery plan · December to April",
    "目標交付計畫 · 12 月至 4 月"
  ],
  [
    "Visual migration and prototype validation",
    "外觀更新與原型驗證"
  ],
  [
    "Core operational workflows",
    "核心營運流程"
  ],
  [
    "Operational optimisation",
    "營運流程最佳化"
  ],
  [
    "Final integration and rollout",
    "整合驗收與上線"
  ],
  [
    "11 December: Web V2 prototype, future-date assignment, fleet notifications and GA4. 24 December: Web V2 theme and aesthetics. Individual operational usability reviews, followed by Driver App information-architecture review.",
    "12 月 11 日：Web V2 原型、未來配送日期指派、依車隊篩選通知及 GA4。12 月 24 日：Web V2 主題與外觀更新。與營運主管進行個別操作測試，接著檢視司機 App 資訊架構。"
  ],
  [
    "8 January: Order Management, order details and direct proof of delivery. 22 January: Create Order and import; manager-controlled order redistribution.",
    "1 月 8 日：訂單管理、訂單明細與直接查閱簽收證明。1 月 22 日：建立與匯入訂單、管理端訂單重新分配。"
  ],
  [
    "Remaining V2 enhancements, end-to-end testing, operational acceptance and staged rollout by 30 April.",
    "4 月 30 日前完成其餘 V2 功能、端對端測試、營運驗收及分階段上線。"
  ],
  [
    "Readiness checkpoint only; no feature release is assumed.",
    "僅檢查是否就緒，本週期不預設功能上線。"
  ],
  [
    "Proposed allocation, not a release commitment. Base forecast in this cycle:",
    "建議排程，不代表已承諾上線。本週期基準預估："
  ],
  [
    "Web and Driver App V2 completion target. Readiness, testing and release approval are required; the separate base forecast is 9 July 2027.",
    "Web 與司機 App V2 完成目標。仍須確認各階段就緒、完成測試並取得上線核准；基準預估另列為 2027 年 7 月 9 日。"
  ],
  [
    "February to April target allocations are proposed, not booked releases. The detailed Gantt retains the current uncalibrated forecast until remaining effort is recalibrated.",
    "2 月至 4 月為建議交付順序，尚未確認各版本上線日期。詳細甘特圖暫保留現行預估，待重新估算剩餘工作後再調整。"
  ],
  [
    "Agreed targets remain 11 December, 24 December, 8 January for OM and 22 January for Create Order / Order Redistribution. The completion target is 30 April. Later forecast cycles show the current estimated gap, not revised commitments. Each release still needs readiness, accepted scope and approval.",
    "原定目標維持 12 月 11 日、12 月 24 日、1 月 8 日（訂單管理）及 1 月 22 日（建立訂單／訂單重新分配）。完成目標為 4 月 30 日。其後的預估週期呈現目前時程差距，不代表已變更原定承諾。各版本仍須確認開發就緒、完成驗收及取得核准。"
  ],
  [
    "February to April target allocations are proposed. Recalibrate the remaining work before treating them as release commitments.",
    "2 月至 4 月為建議交付順序，須重新估算剩餘工作後，才能確認各版本上線日期。"
  ],
  [
    "Target allocation; remaining effort and readiness must be confirmed.",
    "目標排程；仍須確認剩餘工作量及各階段是否就緒。"
  ],
  [
    "Planned release target; acceptance and release approval required.",
    "預計上線目標；須通過驗收並取得上線核准。"
  ],
  [
    "API required by this date; readiness is not confirmed.",
    "API 最晚須於此日就緒，目前尚未確認。"
  ],
  [
    "Verification first; implementation only if a remaining gap is confirmed.",
    "先進行驗證，確認仍有問題才安排開發。"
  ],
  [
    "Target allocation; readiness, testing and release approval required.",
    "目標排程；須確認各階段就緒、完成測試並取得上線核准。"
  ],
  [
    "Feature acceptance and release approval are required.",
    "須完成功能驗收並取得上線核准。"
  ],
  [
    "Complete the visual update while preserving existing behaviour.",
    "完成外觀更新，保留既有操作行為。"
  ],
  [
    "Complete the remaining Order Management workflows and acceptance checks.",
    "完成剩餘的訂單管理流程及驗收測試。"
  ],
  [
    "Deliver both features with their existing integration and acceptance checks.",
    "完成兩項功能的整合、驗收及交付。"
  ],
  [
    "Complete integrated acceptance, staged rollout and production verification by 30 April.",
    "4 月 30 日前完成整合驗收、分階段上線及正式環境驗證。"
  ],
  [
    "Order Management, order details, proof of delivery, lists and future planning",
    "訂單管理、訂單明細、簽收證明、清單與未來班次安排"
  ],
  [
    "Create Order and import; manager-controlled order redistribution",
    "建立與匯入訂單、管理端訂單重新分配"
  ],
  [
    "Readiness · 02-05",
    "就緒檢查 · 2/5"
  ],
  [
    "Planned release",
    "預計上線"
  ],
  [
    "Each feature shows its remaining-work start, design checkpoint, API readiness or required-by date, implementation, code readiness, testing finish and planned release.",
    "各功能分別記錄剩餘工作開始日期、設計確認、API 就緒或需求日期、開發、程式就緒、測試完成及預計上線日期。"
  ],
  [
    "All planned Web and Driver App V2 features target completion by 30 April 2027. The dates are accelerated target allocations, not capacity-validated commitments.",
    "Web 與司機 App V2 已規劃的功能均以 2027 年 4 月 30 日前完成為目標。各階段為加速交付的目標排程，尚未完成產能評估。"
  ],
  [
    "Remaining work must be recalibrated against the target windows. Readiness and release approval remain required.",
    "須依目標時程重新估算剩餘工作，各版本仍須確認就緒並取得上線核准。"
  ],
  [
    "All dated V2 features are planned within the April deadline. Target allocations require capacity validation, readiness and acceptance.",
    "所有已排程的 V2 功能均以四月底前完成為目標。須確認產能、各階段就緒及驗收結果。"
  ],
  [
    "V2 completion target: 30 Apr 2027. Feature dates are target allocations; capacity validation remains open.",
    "V2 完成目標：2027 年 4 月 30 日。各功能日期為目標排程，尚待確認產能。"
  ],
  [
    "Feature dates are target allocations; capacity validation remains open.",
    "各功能日期為目標排程，尚待確認產能。"
  ],
  [
    "The Gantt shows the accelerated feature-level target schedule. February to April allocations are not booked releases; readiness and capacity must be confirmed.",
    "甘特圖呈現各功能的加速交付目標時程。2 月至 4 月的交付安排尚未確認上線，仍須確認各階段就緒及產能。"
  ],
  [
    "Agreed targets remain 11 December, 24 December, 8 January for OM and 22 January for Create Order / Order Redistribution. All planned V2 work targets completion by 30 April. Each release still needs readiness, accepted scope and approval.",
    "原定目標維持 12 月 11 日、12 月 24 日、1 月 8 日（訂單管理）及 1 月 22 日（建立訂單／訂單重新分配）。所有已規劃的 V2 工作均以 4 月 30 日前完成為目標。各版本仍須確認就緒、通過驗收並取得核准。"
  ],
  [
    "One row per delivery feature. Target stage dates and verified checkpoints are shown separately.",
    "每列呈現一項功能，分別標示目標日期及已有紀錄的檢查點。"
  ],
  [
    "Solid = evidenced / confirmed · Dashed = target / forecast · Readiness and acceptance required",
    "實線＝已有紀錄或已確認 · 虛線＝目標／預估 · 須確認就緒及驗收"
  ],
  [
    "Solid = evidenced / confirmed · Dashed = target / forecast · Blank dates remain open",
    "實線＝已有紀錄或已確認 · 虛線＝目標／預估 · 空白＝日期未定"
  ],
  [
    "Target · 02-19",
    "目標 · 2/19"
  ],
  [
    "Target · 03-05",
    "目標 · 3/5"
  ],
  [
    "Target · 03-19",
    "目標 · 3/19"
  ],
  [
    "Target · 04-02",
    "目標 · 4/2"
  ],
  [
    "Target · 04-16",
    "目標 · 4/16"
  ],
  [
    "API due / Build starts / Web/Ap…",
    "API 需求日／開始開發／Web／App 就緒…"
  ]
];
const makeTranslator=function makeTranslator(pairs) {
  const dict=new Map(pairs.map(([en,zh])=>[en.toLowerCase(),zh]));
  const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const keys=[...dict.keys()].sort((a,b)=>b.length-a.length);
  const pattern=new RegExp("(?<![A-Za-z0-9])(?:"+keys.map(escapeRE).join("|")+")(?![A-Za-z0-9])","gi");
  const months=["January","February","March","April","May","June","July","August","September","October","November","December"];
  const monthsRE=months.flatMap(m=>m.length===3?[m]:[m,m.slice(0,3)]).sort((a,b)=>b.length-a.length).join("|");
  const mon=s=>months.findIndex(m=>m.toLowerCase().startsWith(s.toLowerCase()))+1;
  const week={Sun:"日",Mon:"一",Tue:"二",Wed:"三",Thu:"四",Fri:"五",Sat:"六"};
  return function zh(value) {
    const s=String(value??"");
    if(!s) return s;
    const count=s.match(/^(\d+) delivery features? · (\d+) of (\d+) records$/);
    if(count)return `${count[1]} 項交付功能 · 顯示 ${count[2]}／${count[3]} 筆紀錄`;
    let result=s.replace(pattern,m=>dict.get(m.toLowerCase()));
    result=result.replace(new RegExp("\\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat),\\s*(\\d{1,2})\\s+("+monthsRE+")\\s+(\\d{4})\\b","g"),(_,w,d,m,y)=>`${y} 年 ${mon(m)} 月 ${Number(d)} 日（週${week[w]}）`);
    result=result.replace(new RegExp("\\b(\\d{1,2})\\s+("+monthsRE+")\\s+(\\d{4})\\b","g"),(_,d,m,y)=>`${y}/${String(mon(m)).padStart(2,"0")}/${d.padStart(2,"0")}`);
    result=result.replace(new RegExp("\\b("+monthsRE+")\\s+(\\d{4})\\b","g"),(_,m,y)=>`${y} 年 ${mon(m)} 月`);
    result=result.replace(new RegExp("\\b(\\d{1,2})\\s+("+monthsRE+")\\b","g"),(_,d,m)=>`${mon(m)}/${Number(d)}`);
    result=result.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,"$1/$2/$3");
    return result.replace(/([^\x00-\x7F]):\s*/g,"$1：").replace(/;\s*/g,"；").replace(/。\.?/g,"。");
  };
};
const zh=makeTranslator(pairs);
if(typeof module==='object'&&module.exports){module.exports={zh,pairs};return;}
(function initRoadmapLocale(zh) {
  const preferenceKey="senditgo-roadmap-language";
  const stateKey="senditgo-roadmap-switch-state";
  const query=new URL(location.href).searchParams.get("lang");
  let saved=null;
  try{saved=localStorage.getItem(preferenceKey);}catch{}
  const lang=query==="zh-TW"||query==="en"?query:saved==="zh-TW"?"zh-TW":"en";
  const isZh=lang==="zh-TW";
  const tx=value=>isZh?zh(value):String(value??"");
  const filterIds=["release","lane","surface","status","query"];
  function selectLanguage(next) {
    if(next===lang)return;
    if(document.getElementById("filters")){
      const state=Object.fromEntries(filterIds.map(id=>[id,document.getElementById(id)?.value||""]));
      state.weekly=document.getElementById("weekly")?.getAttribute("aria-pressed")==="true";
      try{sessionStorage.setItem(stateKey,JSON.stringify(state));}catch{}
    }
    try{localStorage.setItem(preferenceKey,next);}catch{}
    const url=new URL(location.href);
    url.searchParams.set("lang",next);
    location.assign(url.href);
  }
  function restore() {
    let state=null;
    try {
      state=JSON.parse(sessionStorage.getItem(stateKey)||"null");
      sessionStorage.removeItem(stateKey);
    }catch{}
    if(!state)return false;
    for(const id of filterIds){
      const field=document.getElementById(id);
      if(field&&typeof state[id]==="string"){
        if(field.tagName==="SELECT"&&![...field.options].some(o=>o.value===state[id]))continue;
        field.value=state[id];
      }
    }
    return state.weekly===true;
  }
  function apply(root) {
    if(!isZh||!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(n){return n.parentElement?.closest("script,style,[data-no-translate]")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}
    });
    let n;
    while((n=walker.nextNode())){
      if(n.nodeValue.trim())n.nodeValue=tx(n.nodeValue);
    }
    for(const el of root.querySelectorAll("[aria-label],[title],[placeholder]")){
      for(const attr of ["aria-label","title","placeholder"]){
        if(el.hasAttribute(attr))el.setAttribute(attr,tx(el.getAttribute(attr)));
      }
    }
  }
  try{localStorage.setItem(preferenceKey,lang);}catch{}
  document.documentElement.lang=lang;
  document.title=tx(document.title);
  const controls=document.querySelectorAll("[data-roadmap-lang]");
  for(const button of controls){
    button.setAttribute("aria-pressed",String(button.dataset.roadmapLang===lang));
    button.addEventListener("click",()=>selectLanguage(button.dataset.roadmapLang));
  }
  const svg=document.querySelector("#portfolio-chart svg");
  if(isZh&&svg){
    const data=document.getElementById("data");
    if(data){
      const features=JSON.parse(data.textContent).features;
      const byId=new Map(features.map(f=>[f.id,f.title]));
      for(const row of svg.querySelectorAll("[data-feature-id]")){
        const title=byId.get(row.getAttribute("data-feature-id"));
        const labels=[...row.querySelectorAll("text.work-label")];
        if(!title||!labels.length)continue;
        // Replace wrapped English fragments with a short complete Taiwan Chinese label.
        labels[0].textContent=zh(title);
        labels.slice(1).forEach(label=>label.remove());
      }
    }
    svg.setAttribute("font-family","ui-sans-serif, Inter, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif");
    document.body.style.fontFamily="ui-sans-serif, Inter, 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans TC', sans-serif";
  }
  apply(document.body);
  const full=document.getElementById("full-size-chart");
  if(isZh&&svg&&full){
    const snapshot=svg.cloneNode(true);
    snapshot.setAttribute("xmlns","http://www.w3.org/2000/svg");
    const xml=new XMLSerializer().serializeToString(snapshot);
    full.href=URL.createObjectURL(new Blob([xml],{type:"image/svg+xml;charset=utf-8"}));
    full.target="_blank";
    full.rel="noopener";
  }
  window.roadmapLocale={lang,zh,tx,apply,restore};
})(zh);
})();

