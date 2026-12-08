// 身分自我檢查：幫不確定自己是「一般役男／出境就學役男／僑民役男」的使用者，
// 用幾個問題對照官方公布的條件，建議一個身分選項。
// 全部在瀏覽器執行：答案不送到伺服器、不保存；結果只是初步對照，不是資格認定（僑民身分由僑委會核發證明書認定）。
// 依據：歸化我國國籍者及歸國僑民服役辦法（114.9.8）、僑委會役政用華僑身分證明書申請須知、移民署役男出境須知。
// Loaded before app.js; app.js merges IDCHECK.i18n into I18N and calls IDCHECK.init().

const IDCHECK_SRC = {
  ocac: { title: "僑務委員會 役政用華僑身分證明書 申請須知", url: "https://www.ocac.gov.tw/OCAC/Pages/Detail.aspx?nodeid=8051&pid=9429" },
  imm: { title: "內政部移民署 役男赴國外或大陸地區就學(再)出國(境)申請須知", url: "https://www.immigration.gov.tw/5385/7244/7250/7254/16054/16487/" },
  immOverseas: { title: "內政部移民署 僑民役男申請出國(境)核准", url: "https://www.immigration.gov.tw/5385/7244/7250/7254/16054/16490/" },
  imm18: { title: "內政部移民署 常見問題：18歲未服役男子，出國需至移民署辦理出境核准嗎？", url: "https://www.immigration.gov.tw/5385/12162/12191/15797/" },
  immAge: { title: "內政部移民署 常見問題：何謂役男？", url: "https://www.immigration.gov.tw/5385/12162/12191/55587/" },
  law: { title: "歸化我國國籍者及歸國僑民服役辦法（114年9月8日施行）", url: "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0040005" },
  reform: { title: "臺北市政府兵役局 114年9月8日修正施行服役辦法重點", url: "https://docms.gov.taipei/News_Content.aspx?n=5FF8E40F7248D43F&sms=D1598541AFD21BC9&s=92A5FB07A78136E1" },
  nohh: { title: "僑務委員會 答客問：護照上面沒有身分證字號，有服兵役的義務嗎？", url: "https://www.ocac.gov.tw/OCAC/Pages/Detail.aspx?nodeid=8005&pid=80403602" },
  dual: { title: "臺北市政府兵役局 常見問答：具有雙重國籍是否還要服役？", url: "https://docms.gov.taipei/News_Content.aspx?n=03317D8229965B64&sms=87415A8B9CE81B16&s=C6D15A025E512B93" },
};

// Questions with their own answer buttons; any other question is yes / no / not sure.
const IDCHECK_OPTS = {
  age: ["young", "adult", "old"],
  origin: ["born", "nat", "firstreg", "unsure"],
  where: ["foreign", "cn"],
  live: ["foreign", "hkmo", "tw", "cn", "unsure"],
  entered: ["before", "after", "unsure"],
};

const IDCHECK = {
  i18n: {
    zh: {
      icOpen: "不確定自己是哪一種身分？做個 1 分鐘自我檢查",
      icTitle: "身分自我檢查",
      icHint: "依官方公布的條件做初步對照，答案只在你的瀏覽器使用、不會送出或保存。結果不代表資格認定：僑民身分由僑務委員會核發證明書認定，兵役由戶籍地公所兵役課認定。",
      icYes: "是", icNo: "否", icUnsure: "不確定", icBack: "上一題", icRestart: "重新檢查", icClose: "關閉",
      icApply: "套用到「你的情況」", icApplied: "已套用", icGuide: "看申辦導覽", icSources: "依據", icStep: "第 {n} 題",
      icResult: "檢查結果",
      icQ: {
        household: "你是否曾在臺灣設有戶籍？（國民身分證或中華民國護照上有「國民身分證統一編號」）",
        age: "你今年幾歲？（用「今年 − 出生年」計算，例如 115 年 − 96 年次 = 19 歲）",
        origin: "你的戶籍是怎麼來的？",
        study: "你目前在國外、香港、澳門或大陸地區的學校就讀，或已拿到入學許可準備出國就讀？",
        where: "學校在哪裡？",
        live: "你平常主要住在哪裡？（這次回臺之前）",
        pr: "你在當地有永久居留權嗎？（當地沒有永久居留制度或很難取得時：是否已連續居留滿 4 年，而且還能繼續延長居留？）",
        y4: "你在國外累計住滿 4 年了嗎？",
        m6: "你在當地連續住滿 6 個月，或最近 2 年每年在當地累計住滿 8 個月以上？",
        stay183: "這次回臺後，你是否已連續住滿 183 天，或今年（1/1–12/31）在臺累計住滿 183 天？（本國與外國護照入境合併計算）",
        entered: "你這次是什麼時候回臺入境的？",
      },
      icOpt: {
        age: { young: "18 歲以下", adult: "19–36 歲", old: "37 歲以上" },
        origin: { born: "一般情況（出生後就在臺設籍）", nat: "外國人歸化取得中華民國國籍", firstreg: "原本是無戶籍國民（有中華民國護照但沒有身分證字號），回臺後才初設戶籍", unsure: "不確定" },
        where: { foreign: "國外（含香港、澳門）", cn: "大陸地區" },
        live: { foreign: "國外", hkmo: "香港或澳門", tw: "臺灣", cn: "大陸地區", unsure: "不確定" },
        entered: { before: "114 年 9 月 7 日（含）以前，之後沒有再出境", after: "114 年 9 月 8 日以後", unsure: "不確定" },
      },
      icR: {
        nohh: ["在臺未曾設戶籍，就不是徵兵對象", "在臺未曾設戶籍（沒有國民身分證統一編號），依僑委會說明不是徵兵對象。若之後在臺初設戶籍，規定會不同，請先洽詢。"],
        hhUnsure: ["請先確認是否曾在臺設籍", "是否曾在臺設籍會決定有沒有兵役義務。可查看護照或身分證上是否有統一編號，或洽戶籍地戶政事務所、公所兵役課確認。"],
        young: ["你還沒到役齡，出國不需申請核准", "18 歲當年 12 月 31 日以前屬役齡前，出國不需向移民署申請核准；19 歲當年 1 月 1 日起才需要。18 歲那年 10 月起，公所會寄兵籍調查通知。"],
        old: ["你已超過役齡", "役男是指 19 歲當年 1 月 1 日起至 36 歲當年 12 月 31 日止的男子。37 歲當年起已不屬役男，不需再辦役男出境核准。"],
        nat: ["歸化取得國籍：初設戶籍滿 1 年後辦理徵兵處理", "歸化我國國籍的役齡男子，自初設戶籍登記的翌日起屆滿 1 年時，依法辦理徵兵處理。出境等其他事項請洽戶籍地公所兵役課。"],
        firstreg: ["原為無戶籍國民、回臺後初設戶籍", "如具僑民身分（以僑委會核發的役政用華僑身分證明書認定），自初設戶籍登記的翌日起，連續居住或任一年度累計居住達 183 日時，依法辦理徵兵處理。是否具僑民身分請洽僑務委員會。"],
        hkmo: ["住在香港或澳門：一般不算僑居「國外」", "僑民條件的「國外」不含香港、澳門。原具港澳僑民身分者，須符合下列其一並由僑委會出具證明，才適用歸國僑民規定：一、於 86 年 7 月 1 日前自香港、或 88 年 12 月 20 日前自澳門以僑民身分返國初設戶籍，並取得當地永久居留資格；二、在臺出生設籍，於上述日期前在港澳住滿 4 年以上，並取得當地永久居留資格。都不符合時屬一般役男（在港澳就學可辦出境就學）。"],
        overseas: ["你可能符合「僑民役男」的申請條件", "你的回答符合僑委會公布的居留條件。僑民身分要向僑務委員會臨櫃申請「役政用華僑身分證明書」，由僑委會認定；只有雙重國籍或外國護照，不等於僑民。"],
        overseasStudy: ["另外：你也在國外就學", "出境就學與僑民役男只能擇一辦理出境。兩者條件與限制不同，選哪一種請先洽公所兵役課或僑委會。"],
        overseasUnsure: ["是否符合僑民條件，需要再確認", "僑民條件要同時符合：取得僑居地永久居留權（或連續居留 4 年且能延長）、在國外累計住滿 4 年、在當地連續住滿 6 個月或最近 2 年每年住滿 8 個月。不確定的部分請洽僑務委員會（02-2327-2929）。"],
        notOverseas: ["你目前看起來不符合僑民條件", "僑民條件三項要同時符合，你有一項以上不符合。單純有雙重國籍或外國護照，不會因此成為僑民；在國外念書通常是「出境就學役男」。"],
        stay183: ["你已在臺住滿 183 天，依法要辦理徵兵處理", "僑民役男返國後連續居住達 183 日，或任一年度累計居住達 183 日，依法辦理徵兵處理，不能再以僑民身分出境。部分期間可能不列入計算（例如就學、疫情），請盡快洽戶籍地公所兵役課。"],
        stayUnsure: ["請先確認在臺住了幾天", "連續居住或任一年度累計居住達 183 日，就要辦理徵兵處理。可向移民署服務站申請「入出國日期證明書」查自己的入出境紀錄。"],
        newRule: ["出境前要先完成文件審查", "114 年 9 月 8 日以後入境者，出境前須把本國護照、外國護照（或永久居留證）、效期內的役政用華僑身分證明書，以及返國前 4 個月住在僑居地的證明，上傳到「僑民役男申請出境文件審查平臺」，通過後再向移民署申請出境。"],
        oldRule: ["你適用 114 年 9 月 8 日修正前的規定", "114 年 9 月 7 日以前入境、之後沒有再出境的僑民役男，適用原規定，可持護照上的僑居身分加簽向移民署申請出境。"],
        enteredUnsure: ["入境日期決定適用新制或舊制", "114 年 9 月 7 日以前入境且之後沒有再出境：可持僑居身分加簽申請出境。114 年 9 月 8 日以後入境：須先上傳「僑民役男申請出境文件審查平臺」審查。可用護照入境章或入出國日期證明書確認。"],
        study: ["你屬於「出境就學役男（國外）」", "在國外（含香港、澳門）經當地教育主管機關立案的高中以上學校就讀，可申請出境就學。最高就學年齡：大學以下至 24 歲、碩士至 27 歲、博士至 30 歲（算到當年 12 月 31 日）。"],
        studyCn: ["你屬於「出境就學役男（大陸地區）」", "赴大陸地區就學，限就讀教育部採認的學校與科系（臺商子女另有規定）。最高就學年齡同國外：大學以下至 24 歲、碩士至 27 歲、博士至 30 歲。"],
        general: ["你屬於「一般役男」", "沒有在國外就學、也不符合僑民條件時，就依一般役男的流程辦理（兵籍調查、體檢、抽籤、入營；出國觀光等短期出境另有規定）。"],
      },
      icContact: "個案請洽戶籍地區公所兵役課（信義區公所 02-2723-9777）；僑民身分請洽僑務委員會（02-2327-2929）。",
    },
    en: {
      icOpen: "Not sure which group you're in? Take a 1-minute self-check",
      icTitle: "Self-check: which group am I in?",
      icHint: "A first comparison against the official criteria. Your answers stay in your browser and are not sent or saved. This is not an official decision: overseas Chinese status is decided by the Overseas Community Affairs Council (OCAC), military service by your district office.",
      icYes: "Yes", icNo: "No", icUnsure: "Not sure", icBack: "Back", icRestart: "Start over", icClose: "Close",
      icApply: "Use this in “Your situation”", icApplied: "Applied", icGuide: "Open the guide", icSources: "Based on", icStep: "Question {n}",
      icResult: "Result",
      icQ: {
        household: "Have you ever had household registration in Taiwan? (Your ID card or ROC passport shows a national ID number)",
        age: "How old are you this year? (This year minus your birth year)",
        origin: "How did you get your household registration?",
        study: "Are you studying at a school abroad, in Hong Kong, Macau or mainland China, or admitted and about to go?",
        where: "Where is the school?",
        live: "Where do you normally live (before this return to Taiwan)?",
        pr: "Do you have permanent residency there? (If the country has no permanent residency or it is hard to get: have you held residence for 4 consecutive years, renewable?)",
        y4: "Have you lived abroad for a total of 4 years or more?",
        m6: "Have you lived there for 6 months in a row, or at least 8 months in each of the last 2 years?",
        stay183: "Since this return, have you stayed in Taiwan 183 days in a row, or 183 days in total this calendar year? (Entries on your ROC and foreign passports both count)",
        entered: "When did you enter Taiwan this time?",
      },
      icOpt: {
        age: { young: "18 or under", adult: "19–36", old: "37 or over" },
        origin: { born: "The usual way (registered since birth)", nat: "Naturalised as an ROC citizen", firstreg: "Was an unregistered national (ROC passport, no ID number), registered after returning", unsure: "Not sure" },
        where: { foreign: "Abroad (incl. Hong Kong, Macau)", cn: "Mainland China" },
        live: { foreign: "Abroad", hkmo: "Hong Kong or Macau", tw: "Taiwan", cn: "Mainland China", unsure: "Not sure" },
        entered: { before: "On or before 7 Sep 2025, and have not left since", after: "On or after 8 Sep 2025", unsure: "Not sure" },
      },
      icR: {
        nohh: ["Never registered in Taiwan: not subject to conscription", "Without household registration in Taiwan (no national ID number), OCAC states you are not subject to conscription. Rules change if you later register; ask first."],
        hhUnsure: ["First check whether you were ever registered in Taiwan", "This decides whether you have a service obligation. Check for a national ID number on your passport or ID card, or ask your district office."],
        young: ["Below draft age: no exit permit needed", "Until 31 December of the year you turn 18 you can travel abroad without a permit; from 1 January of the year you turn 19 you need one. The district office sends a registration survey from October of the year you turn 18."],
        old: ["Past draft age", "Draft age runs from 1 January of the year you turn 19 to 31 December of the year you turn 36. From the year you turn 37 you no longer need a conscript's exit permit."],
        nat: ["Naturalised: conscription processing after 1 year of registration", "A naturalised man of draft age is processed for conscription 1 year after the day following his first household registration. Ask your district office about leaving the country."],
        firstreg: ["Formerly unregistered, registered after returning", "If you hold overseas Chinese status (OCAC certificate), you are processed for conscription once you stay 183 days in a row, or 183 days in a calendar year, counted from the day after first registration. Ask OCAC about the status."],
        hkmo: ["Living in Hong Kong or Macau does not count as “abroad”", "The overseas Chinese criteria exclude Hong Kong and Macau. Former Hong Kong/Macau overseas Chinese qualify only with an OCAC certificate and either: (1) returned and registered as overseas Chinese before 1 Jul 1997 (HK) or 20 Dec 1999 (Macau) with permanent residency there; or (2) born and registered in Taiwan, lived 4+ years in HK/Macau before those dates with permanent residency. Otherwise you are a general conscript (students there can use the student route)."],
        overseas: ["You may meet the criteria for overseas Chinese status", "Your answers match OCAC's residence criteria. The status is granted only when OCAC issues the certificate (apply in person at OCAC). Dual nationality or a foreign passport alone does not make you an overseas Chinese."],
        overseasStudy: ["Also: you study abroad", "You can leave either as a student abroad or as an overseas Chinese, not both. Ask your district office or OCAC which applies."],
        overseasUnsure: ["Your overseas Chinese status needs checking", "All of these must hold: permanent residency (or 4 consecutive renewable years), 4 years abroad in total, and 6 months in a row or 8 months in each of the last 2 years. Ask OCAC (02-2327-2929)."],
        notOverseas: ["You do not seem to meet the overseas Chinese criteria", "All three criteria must hold and at least one does not. Dual nationality or a foreign passport alone does not count; studying abroad usually means the student-abroad route."],
        stay183: ["You have stayed 183 days: conscription processing applies", "An overseas Chinese conscript who stays 183 days in a row, or 183 days in a calendar year, is processed for conscription and can no longer leave as an overseas Chinese. Some periods (e.g. study, the pandemic) may not count; contact your district office soon."],
        stayUnsure: ["Check how many days you have stayed", "183 days in a row, or 183 days in a calendar year, triggers conscription processing. An immigration office can issue a certificate of your entry/exit dates."],
        newRule: ["Documents must be reviewed before you leave", "If you entered on or after 8 Sep 2025, upload your ROC passport, foreign passport (or permanent residence card), valid OCAC certificate and proof of living abroad in the 4 months before returning to the document review platform, then apply to the National Immigration Agency."],
        oldRule: ["The rules before 8 Sep 2025 apply to you", "Overseas Chinese conscripts who entered on or before 7 Sep 2025 and have not left since follow the old rules and can apply to leave with the overseas residence endorsement in their passport."],
        enteredUnsure: ["Your entry date decides old or new rules", "Entered on or before 7 Sep 2025 and not left since: apply with the passport endorsement. Entered on or after 8 Sep 2025: documents go through the review platform first. Check your passport stamp or an entry/exit certificate."],
        study: ["Student abroad (incl. Hong Kong, Macau)", "Studying at a recognised high school or above abroad lets you apply to leave as a student. Age limits: up to 24 for bachelor's, 27 for master's, 30 for PhD (until 31 December of that year)."],
        studyCn: ["Student in mainland China", "Only schools and programs recognised by Taiwan's Ministry of Education qualify (special rules for children of Taiwanese investors). Same age limits: 24 / 27 / 30."],
        general: ["General conscript", "If you are not studying abroad and not an overseas Chinese, the general process applies (registration survey, medical exam, draw, enlistment; short trips abroad have their own rules)."],
      },
      icContact: "For your case, contact your district office's military service section (Xinyi: 02-2723-9777); for overseas Chinese status, OCAC (02-2327-2929).",
    },
    vi: {
      icOpen: "Không chắc mình thuộc diện nào? Tự kiểm tra 1 phút",
      icTitle: "Tự kiểm tra diện của bạn",
      icHint: "So sánh sơ bộ với điều kiện chính thức. Câu trả lời chỉ dùng trên trình duyệt, không gửi đi hay lưu lại. Kết quả không phải là quyết định chính thức: thân phận Hoa kiều do Ủy ban Kiều vụ (OCAC) công nhận, nghĩa vụ quân sự do văn phòng quận xác định.",
      icYes: "Có", icNo: "Không", icUnsure: "Không chắc", icBack: "Quay lại", icRestart: "Làm lại", icClose: "Đóng",
      icApply: "Áp dụng vào “Tình huống của bạn”", icApplied: "Đã áp dụng", icGuide: "Xem hướng dẫn", icSources: "Căn cứ", icStep: "Câu {n}",
      icResult: "Kết quả",
      icQ: {
        household: "Bạn đã từng có hộ khẩu ở Đài Loan chưa? (CMND hoặc hộ chiếu Trung Hoa Dân Quốc có số căn cước)",
        age: "Năm nay bạn bao nhiêu tuổi? (Năm nay trừ năm sinh)",
        origin: "Hộ khẩu của bạn có được bằng cách nào?",
        study: "Bạn đang học ở nước ngoài, Hồng Kông, Ma Cao hoặc Trung Quốc đại lục, hoặc đã có giấy nhập học sắp đi?",
        where: "Trường ở đâu?",
        live: "Bình thường bạn sống ở đâu (trước lần về Đài Loan này)?",
        pr: "Bạn có quyền thường trú ở đó không? (Nếu nước đó không có hoặc khó xin thường trú: bạn đã cư trú liên tục 4 năm và còn được gia hạn chưa?)",
        y4: "Tổng thời gian bạn sống ở nước ngoài đã đủ 4 năm chưa?",
        m6: "Bạn đã sống ở đó liên tục 6 tháng, hoặc mỗi năm ít nhất 8 tháng trong 2 năm gần nhất?",
        stay183: "Từ lần về này, bạn đã ở Đài Loan liên tục 183 ngày, hoặc tổng cộng 183 ngày trong năm nay chưa? (Tính cả nhập cảnh bằng hộ chiếu Đài Loan và nước ngoài)",
        entered: "Lần này bạn nhập cảnh Đài Loan khi nào?",
      },
      icOpt: {
        age: { young: "18 tuổi trở xuống", adult: "19–36 tuổi", old: "37 tuổi trở lên" },
        origin: { born: "Thông thường (đăng ký từ khi sinh)", nat: "Nhập quốc tịch Trung Hoa Dân Quốc", firstreg: "Trước là công dân không hộ khẩu (có hộ chiếu, không có số căn cước), về nước mới đăng ký", unsure: "Không chắc" },
        where: { foreign: "Nước ngoài (gồm Hồng Kông, Ma Cao)", cn: "Trung Quốc đại lục" },
        live: { foreign: "Nước ngoài", hkmo: "Hồng Kông hoặc Ma Cao", tw: "Đài Loan", cn: "Trung Quốc đại lục", unsure: "Không chắc" },
        entered: { before: "Trước hoặc vào ngày 7/9/2025 và chưa xuất cảnh lại", after: "Từ ngày 8/9/2025", unsure: "Không chắc" },
      },
      icR: {
        nohh: ["Chưa từng có hộ khẩu ở Đài Loan: không thuộc diện gọi nhập ngũ", "Không có hộ khẩu (không có số căn cước) thì theo OCAC không thuộc diện gọi nhập ngũ. Nếu sau này đăng ký hộ khẩu, quy định sẽ khác; hãy hỏi trước."],
        hhUnsure: ["Hãy kiểm tra bạn đã từng có hộ khẩu ở Đài Loan chưa", "Điều này quyết định bạn có nghĩa vụ quân sự hay không. Xem số căn cước trên hộ chiếu/CMND hoặc hỏi văn phòng quận."],
        young: ["Chưa đến tuổi nghĩa vụ: xuất cảnh không cần xin phép", "Đến 31/12 năm tròn 18 tuổi thì xuất cảnh không cần xin phép; từ 1/1 năm tròn 19 tuổi mới cần. Từ tháng 10 năm 18 tuổi, văn phòng quận gửi thông báo điều tra quân tịch."],
        old: ["Đã quá tuổi nghĩa vụ", "Tuổi nghĩa vụ từ 1/1 năm tròn 19 đến 31/12 năm tròn 36. Từ năm 37 tuổi không còn cần giấy phép xuất cảnh dành cho nam thanh niên."],
        nat: ["Nhập quốc tịch: xử lý nghĩa vụ sau 1 năm đăng ký hộ khẩu", "Nam giới trong tuổi nghĩa vụ nhập quốc tịch sẽ được xử lý gọi nhập ngũ khi tròn 1 năm kể từ ngày sau lần đăng ký hộ khẩu đầu tiên. Hỏi văn phòng quận về việc xuất cảnh."],
        firstreg: ["Trước không có hộ khẩu, về nước mới đăng ký", "Nếu có thân phận Hoa kiều (giấy chứng nhận OCAC), bạn sẽ được xử lý gọi nhập ngũ khi ở liên tục 183 ngày hoặc tổng 183 ngày trong một năm, tính từ ngày sau lần đăng ký đầu tiên. Hỏi OCAC về thân phận."],
        hkmo: ["Sống ở Hồng Kông hoặc Ma Cao không tính là “nước ngoài”", "Điều kiện Hoa kiều không tính Hồng Kông, Ma Cao. Người trước là Hoa kiều Hồng Kông/Ma Cao chỉ được áp dụng khi có giấy chứng nhận OCAC và: (1) về nước đăng ký hộ khẩu với thân phận Hoa kiều trước 1/7/1997 (HK) hoặc 20/12/1999 (Ma Cao) và có thường trú ở đó; hoặc (2) sinh và có hộ khẩu ở Đài Loan, sống 4 năm trở lên ở HK/Ma Cao trước các ngày đó và có thường trú. Nếu không, bạn thuộc diện thông thường (du học ở đó thì theo diện du học)."],
        overseas: ["Bạn có thể đủ điều kiện thân phận Hoa kiều", "Câu trả lời phù hợp điều kiện cư trú của OCAC. Thân phận chỉ được công nhận khi OCAC cấp giấy chứng nhận (nộp trực tiếp tại OCAC). Chỉ có hai quốc tịch hoặc hộ chiếu nước ngoài thì không phải là Hoa kiều."],
        overseasStudy: ["Ngoài ra: bạn đang du học", "Chỉ được chọn một: xuất cảnh du học hoặc thân phận Hoa kiều. Hãy hỏi văn phòng quận hoặc OCAC."],
        overseasUnsure: ["Cần kiểm tra thêm điều kiện Hoa kiều", "Phải đủ cả ba: quyền thường trú (hoặc 4 năm liên tục được gia hạn), tổng 4 năm ở nước ngoài, và 6 tháng liên tục hoặc mỗi năm 8 tháng trong 2 năm gần nhất. Hỏi OCAC (02-2327-2929)."],
        notOverseas: ["Bạn có vẻ chưa đủ điều kiện Hoa kiều", "Phải đủ cả ba điều kiện. Chỉ có hai quốc tịch hoặc hộ chiếu nước ngoài thì không tính; du học thường theo diện xuất cảnh du học."],
        stay183: ["Bạn đã ở đủ 183 ngày: phải xử lý gọi nhập ngũ", "Hoa kiều trong tuổi nghĩa vụ ở liên tục 183 ngày, hoặc tổng 183 ngày trong một năm, sẽ được xử lý gọi nhập ngũ và không thể xuất cảnh với thân phận Hoa kiều nữa. Một số thời gian (ví dụ đi học, dịch bệnh) có thể không tính; hãy liên hệ văn phòng quận sớm."],
        stayUnsure: ["Hãy kiểm tra số ngày bạn đã ở", "Ở liên tục 183 ngày hoặc tổng 183 ngày trong một năm thì phải xử lý gọi nhập ngũ. Trạm di trú có thể cấp giấy chứng nhận ngày xuất nhập cảnh."],
        newRule: ["Phải được duyệt hồ sơ trước khi xuất cảnh", "Nhập cảnh từ 8/9/2025: tải hộ chiếu Đài Loan, hộ chiếu nước ngoài (hoặc thẻ thường trú), giấy chứng nhận OCAC còn hạn và bằng chứng sống ở nơi cư trú trong 4 tháng trước khi về lên nền tảng duyệt hồ sơ, sau đó xin phép Sở Di trú."],
        oldRule: ["Bạn áp dụng quy định trước ngày 8/9/2025", "Hoa kiều nhập cảnh trước hoặc vào 7/9/2025 và chưa xuất cảnh lại áp dụng quy định cũ, có thể xin xuất cảnh bằng dấu xác nhận cư trú ở nước ngoài trên hộ chiếu."],
        enteredUnsure: ["Ngày nhập cảnh quyết định quy định cũ hay mới", "Nhập cảnh trước hoặc vào 7/9/2025 và chưa xuất cảnh lại: dùng dấu xác nhận trên hộ chiếu. Từ 8/9/2025: phải qua nền tảng duyệt hồ sơ trước. Xem dấu nhập cảnh hoặc giấy chứng nhận xuất nhập cảnh."],
        study: ["Diện du học nước ngoài (gồm Hồng Kông, Ma Cao)", "Học tại trường trung học trở lên được công nhận ở nước ngoài thì xin xuất cảnh du học. Tuổi tối đa: đại học 24, thạc sĩ 27, tiến sĩ 30 (tính đến 31/12 năm đó)."],
        studyCn: ["Diện du học Trung Quốc đại lục", "Chỉ trường và ngành được Bộ Giáo dục Đài Loan công nhận (con em doanh nhân Đài Loan có quy định riêng). Tuổi tối đa như trên: 24 / 27 / 30."],
        general: ["Diện nam thanh niên thông thường", "Không du học và không phải Hoa kiều thì theo quy trình chung (điều tra quân tịch, khám sức khỏe, bốc thăm, nhập ngũ; xuất cảnh ngắn hạn có quy định riêng)."],
      },
      icContact: "Trường hợp cá nhân, liên hệ ban nghĩa vụ quân sự văn phòng quận (Tín Nghĩa: 02-2723-9777); thân phận Hoa kiều, liên hệ OCAC (02-2327-2929).",
    },
  },

  // Each question: next(answer, state) → next question id or "done".
  flow: {
    household: (a) => (a === "yes" ? "age" : "done"),
    age: (a) => (a === "adult" ? "origin" : "done"),
    origin: (a) => (a === "nat" || a === "firstreg" ? "done" : "study"),
    study: (a) => (a === "yes" ? "where" : "live"),
    where: () => "live",
    live: (a) => (a === "foreign" ? "pr" : "done"),
    pr: () => "y4",
    y4: () => "m6",
    m6: (a, s) => (s.pr === "yes" && s.y4 === "yes" && a === "yes" ? "stay183" : "done"),
    stay183: (a) => (a === "yes" ? "done" : "entered"),
    entered: () => "done",
  },

  /** Picks the result blocks, the sources, the identity to suggest and the guide to offer. */
  decide(s) {
    const out = [], src = [];
    let apply = null, guide = null;
    const add = (key, ...sources) => { out.push(key); for (const x of sources) if (!src.includes(x)) src.push(x); };
    if (s.household === "no") { add("nohh", IDCHECK_SRC.nohh); return { out, src, apply, guide }; }
    if (s.household === "unsure") { add("hhUnsure"); return { out, src, apply, guide }; }
    if (s.age === "young") { add("young", IDCHECK_SRC.imm18); return { out, src, apply, guide }; }
    if (s.age === "old") { add("old", IDCHECK_SRC.immAge); return { out, src, apply, guide }; }
    if (s.origin === "nat") { add("nat", IDCHECK_SRC.law); return { out, src, apply, guide }; }
    if (s.origin === "firstreg") { add("firstreg", IDCHECK_SRC.law); return { out, src, apply, guide }; }

    const studying = s.study === "yes";
    const cn = s.where === "cn";
    const studyResult = () => { add(cn ? "studyCn" : "study", IDCHECK_SRC.imm); };
    const studyApply = () => { apply = cn ? "study_cn" : "study"; guide = cn ? "study_cn" : "study_abroad"; };

    if (s.live === "hkmo") {
      add("hkmo", IDCHECK_SRC.law);
      if (studying) { studyResult(); studyApply(); }
      return { out, src, apply, guide };
    }
    if (s.live === "foreign") {
      const crit = [s.pr, s.y4, s.m6];
      if (crit.every((v) => v === "yes")) {
        if (s.stay183 === "yes") { add("stay183", IDCHECK_SRC.law, IDCHECK_SRC.reform); return { out, src, apply, guide }; }
        add("overseas", IDCHECK_SRC.ocac, IDCHECK_SRC.dual);
        if (s.stay183 === "unsure") add("stayUnsure", IDCHECK_SRC.law);
        add(s.entered === "before" ? "oldRule" : s.entered === "after" ? "newRule" : "enteredUnsure", IDCHECK_SRC.immOverseas, IDCHECK_SRC.law);
        if (studying) add("overseasStudy");
        apply = "overseas"; guide = "overseas_exit";
        return { out, src, apply, guide };
      }
      if (!crit.includes("no")) {
        add("overseasUnsure", IDCHECK_SRC.ocac);
        if (studying) studyResult();
        return { out, src, apply, guide };
      }
      add("notOverseas", IDCHECK_SRC.ocac, IDCHECK_SRC.dual);
    } else if (s.live === "unsure") {
      add("overseasUnsure", IDCHECK_SRC.ocac);
      if (studying) studyResult();
      return { out, src, apply, guide };
    }
    if (studying) { studyResult(); studyApply(); } else { add("general"); apply = "general"; }
    return { out, src, apply, guide };
  },

  init() {
    const dlg = document.getElementById("idcheck");
    const body = document.getElementById("icBody");
    let state, path;
    const reset = () => { state = {}; path = ["household"]; render(); };
    document.getElementById("idcheckOpen").onclick = () => { reset(); dlg.showModal(); };
    const btn = (label, cls, onclick) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = cls; b.textContent = label; b.onclick = onclick;
      return b;
    };
    const answer = (qid, a) => {
      state[qid] = a;
      path.push(IDCHECK.flow[qid](a, state));
      render();
    };

    const result = () => {
      const R = t("icR");
      const { out, src, apply, guide } = IDCHECK.decide(state);
      const box = document.createElement("div");
      box.className = "icResult";
      const h = document.createElement("h3"); h.textContent = t("icResult"); box.appendChild(h);
      for (const key of out) {
        const [title, text] = R[key];
        const s = document.createElement("section");
        const b = document.createElement("strong"); b.textContent = title;
        const p = document.createElement("p"); p.textContent = text;
        s.append(b, p); box.appendChild(s);
      }
      const c = document.createElement("p"); c.className = "hint"; c.textContent = t("icContact"); box.appendChild(c);
      if (src.length) {
        const d = document.createElement("div"); d.className = "icSrc";
        d.append(`${t("icSources")}：`);
        const ol = document.createElement("ol");
        for (const x of src) {
          const li = document.createElement("li"), a = document.createElement("a");
          a.href = x.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = x.title;
          li.appendChild(a); ol.appendChild(li);
        }
        d.appendChild(ol); box.appendChild(d);
      }
      const acts = document.createElement("div"); acts.className = "sumActions";
      if (apply) {
        const b = btn(t("icApply"), "primary", () => {
          ctx.identity = apply;
          if (state.live === "foreign" && !ctx.location) ctx.location = "abroad";
          sessionStorage.setItem("ctx", JSON.stringify(ctx));
          renderContext();
          b.textContent = t("icApplied"); b.disabled = true;
        });
        acts.appendChild(b);
      }
      if (guide) acts.appendChild(btn(t("icGuide"), "", () => {
        dlg.close();
        const label = t("guideNames")?.[guide] || menu.guides.find((g) => g.id === guide)?.title || "";
        ask_({ guide }, t("guideAsk") + label);
      }));
      acts.append(btn(t("icRestart"), "", reset), btn(t("icClose"), "", () => dlg.close()));
      box.appendChild(acts);
      return box;
    };

    function render() {
      body.replaceChildren();
      const cur = path[path.length - 1];
      if (cur === "done") { body.appendChild(result()); return; }
      const step = document.createElement("p"); step.className = "hint"; step.textContent = t("icStep").replace("{n}", path.length);
      const qp = document.createElement("p"); qp.className = "icQ"; qp.textContent = t("icQ")[cur];
      const acts = document.createElement("div"); acts.className = "sumActions";
      const opts = IDCHECK_OPTS[cur];
      if (opts) {
        if (opts.length > 3) acts.classList.add("icList");
        for (const o of opts) acts.appendChild(btn(t("icOpt")[cur][o], "", () => answer(cur, o)));
      } else {
        acts.append(btn(t("icYes"), "", () => answer(cur, "yes")), btn(t("icNo"), "", () => answer(cur, "no")), btn(t("icUnsure"), "", () => answer(cur, "unsure")));
      }
      if (path.length > 1) acts.appendChild(btn(t("icBack"), "ghost", () => { path.pop(); delete state[path[path.length - 1]]; render(); }));
      body.append(step, qp, acts);
    }
    IDCHECK.rerender = () => { if (dlg.open) render(); };
  },
};
