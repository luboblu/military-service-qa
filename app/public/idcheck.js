// 身分自我檢查：幫不確定自己是「一般役男／出境就學役男／僑民役男」的使用者，
// 用幾個是非題對照官方公布的條件，建議一個身分選項。
// 全部在瀏覽器執行：答案不送到伺服器、不保存；結果只是初步對照，不是資格認定（僑民身分由僑委會核發證明書認定）。
// Loaded before app.js; app.js merges IDCHECK.i18n into I18N and calls IDCHECK.init().

const IDCHECK_SRC = {
  ocac: { title: "僑務委員會 役政用華僑身分證明書 申請須知", url: "https://www.ocac.gov.tw/OCAC/Pages/Detail.aspx?nodeid=8051&pid=9429" },
  imm: { title: "內政部移民署 役男赴國外或大陸地區就學(再)出國(境)申請須知", url: "https://www.immigration.gov.tw/5385/7244/7250/7254/16054/16487/" },
  nohh: { title: "僑務委員會 答客問：護照上面沒有身分證字號，有服兵役的義務嗎？", url: "https://www.ocac.gov.tw/OCAC/Pages/Detail.aspx?nodeid=8005&pid=80403602" },
  dual: { title: "臺北市政府兵役局 常見問答：具有雙重國籍是否還要服役？", url: "https://docms.gov.taipei/News_Content.aspx?n=03317D8229965B64&sms=87415A8B9CE81B16&s=C6D15A025E512B93" },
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
        study: "你目前在國外、香港、澳門或大陸地區的學校就讀，或已拿到入學許可準備出國就讀？",
        where: "學校在哪裡？",
        abroad: "你目前住在國外，並以當地為主要居住地？（「國外」不含大陸地區、香港、澳門）",
        pr: "你在當地有永久居留權嗎？（當地沒有永久居留制度或很難取得時：是否已連續居留滿 4 年，而且還能繼續延長居留？）",
        y4: "你在國外累計住滿 4 年了嗎？",
        m6: "你在當地連續住滿 6 個月，或最近 2 年每年在當地累計住滿 8 個月以上？",
      },
      icWhere: { foreign: "國外（含香港、澳門）", cn: "大陸地區" },
      icR: {
        nohh: ["在臺未曾設戶籍，就不是徵兵對象", "在臺未曾設戶籍（沒有國民身分證統一編號），依僑委會說明不是徵兵對象。若之後在臺初設戶籍，規定會不同，請先洽詢。"],
        hhUnsure: ["請先確認是否曾在臺設籍", "是否曾在臺設籍會決定有沒有兵役義務。可查看護照或身分證上是否有統一編號，或洽戶籍地戶政事務所、公所兵役課確認。"],
        overseas: ["你可能符合「僑民役男」的申請條件", "你的回答符合僑委會公布的居留條件。僑民身分要向僑務委員會臨櫃申請「役政用華僑身分證明書」，由僑委會認定；只有雙重國籍或外國護照，不等於僑民。"],
        overseasStudy: ["另外：你也在國外就學", "出境就學與僑民役男只能擇一辦理出境。兩者條件與限制不同，選哪一種請先洽公所兵役課或僑委會。"],
        overseasUnsure: ["是否符合僑民條件，需要再確認", "僑民條件要同時符合：取得僑居地永久居留權（或連續居留 4 年且能延長）、在國外累計住滿 4 年、在當地連續住滿 6 個月或最近 2 年每年住滿 8 個月。不確定的部分請洽僑務委員會（02-2327-2929）。"],
        notOverseas: ["你目前看起來不符合僑民條件", "僑民條件三項要同時符合，你有一項以上不符合。單純有雙重國籍或外國護照，不會因此成為僑民；在國外念書通常是「出境就學役男」。"],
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
        study: "Are you studying at a school abroad, in Hong Kong, Macau or mainland China, or admitted and about to go?",
        where: "Where is the school?",
        abroad: "Do you currently live abroad, with that country as your main home? (“Abroad” excludes mainland China, Hong Kong and Macau)",
        pr: "Do you have permanent residency there? (If the country has no permanent residency or it is hard to get: have you held residence for 4 consecutive years, renewable?)",
        y4: "Have you lived abroad for a total of 4 years or more?",
        m6: "Have you lived there for 6 months in a row, or at least 8 months in each of the last 2 years?",
      },
      icWhere: { foreign: "Abroad (incl. Hong Kong, Macau)", cn: "Mainland China" },
      icR: {
        nohh: ["Never registered in Taiwan: not subject to conscription", "Without household registration in Taiwan (no national ID number), OCAC states you are not subject to conscription. Rules change if you later register; ask first."],
        hhUnsure: ["First check whether you were ever registered in Taiwan", "This decides whether you have a service obligation. Check for a national ID number on your passport or ID card, or ask your district office."],
        overseas: ["You may meet the criteria for overseas Chinese status", "Your answers match OCAC's residence criteria. The status is granted only when OCAC issues the certificate (apply in person at OCAC). Dual nationality or a foreign passport alone does not make you an overseas Chinese."],
        overseasStudy: ["Also: you study abroad", "You can leave either as a student abroad or as an overseas Chinese, not both. Ask your district office or OCAC which applies."],
        overseasUnsure: ["Your overseas Chinese status needs checking", "All of these must hold: permanent residency (or 4 consecutive renewable years), 4 years abroad in total, and 6 months in a row or 8 months in each of the last 2 years. Ask OCAC (02-2327-2929)."],
        notOverseas: ["You do not seem to meet the overseas Chinese criteria", "All three criteria must hold and at least one does not. Dual nationality or a foreign passport alone does not count; studying abroad usually means the student-abroad route."],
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
        study: "Bạn đang học ở nước ngoài, Hồng Kông, Ma Cao hoặc Trung Quốc đại lục, hoặc đã có giấy nhập học sắp đi?",
        where: "Trường ở đâu?",
        abroad: "Bạn hiện sống ở nước ngoài và coi đó là nơi ở chính? (Không tính Trung Quốc đại lục, Hồng Kông, Ma Cao)",
        pr: "Bạn có quyền thường trú ở đó không? (Nếu nước đó không có hoặc khó xin thường trú: bạn đã cư trú liên tục 4 năm và còn được gia hạn chưa?)",
        y4: "Tổng thời gian bạn sống ở nước ngoài đã đủ 4 năm chưa?",
        m6: "Bạn đã sống ở đó liên tục 6 tháng, hoặc mỗi năm ít nhất 8 tháng trong 2 năm gần nhất?",
      },
      icWhere: { foreign: "Nước ngoài (gồm Hồng Kông, Ma Cao)", cn: "Trung Quốc đại lục" },
      icR: {
        nohh: ["Chưa từng có hộ khẩu ở Đài Loan: không thuộc diện gọi nhập ngũ", "Không có hộ khẩu (không có số căn cước) thì theo OCAC không thuộc diện gọi nhập ngũ. Nếu sau này đăng ký hộ khẩu, quy định sẽ khác; hãy hỏi trước."],
        hhUnsure: ["Hãy kiểm tra bạn đã từng có hộ khẩu ở Đài Loan chưa", "Điều này quyết định bạn có nghĩa vụ quân sự hay không. Xem số căn cước trên hộ chiếu/CMND hoặc hỏi văn phòng quận."],
        overseas: ["Bạn có thể đủ điều kiện thân phận Hoa kiều", "Câu trả lời phù hợp điều kiện cư trú của OCAC. Thân phận chỉ được công nhận khi OCAC cấp giấy chứng nhận (nộp trực tiếp tại OCAC). Chỉ có hai quốc tịch hoặc hộ chiếu nước ngoài thì không phải là Hoa kiều."],
        overseasStudy: ["Ngoài ra: bạn đang du học", "Chỉ được chọn một: xuất cảnh du học hoặc thân phận Hoa kiều. Hãy hỏi văn phòng quận hoặc OCAC."],
        overseasUnsure: ["Cần kiểm tra thêm điều kiện Hoa kiều", "Phải đủ cả ba: quyền thường trú (hoặc 4 năm liên tục được gia hạn), tổng 4 năm ở nước ngoài, và 6 tháng liên tục hoặc mỗi năm 8 tháng trong 2 năm gần nhất. Hỏi OCAC (02-2327-2929)."],
        notOverseas: ["Bạn có vẻ chưa đủ điều kiện Hoa kiều", "Phải đủ cả ba điều kiện. Chỉ có hai quốc tịch hoặc hộ chiếu nước ngoài thì không tính; du học thường theo diện xuất cảnh du học."],
        study: ["Diện du học nước ngoài (gồm Hồng Kông, Ma Cao)", "Học tại trường trung học trở lên được công nhận ở nước ngoài thì xin xuất cảnh du học. Tuổi tối đa: đại học 24, thạc sĩ 27, tiến sĩ 30 (tính đến 31/12 năm đó)."],
        studyCn: ["Diện du học Trung Quốc đại lục", "Chỉ trường và ngành được Bộ Giáo dục Đài Loan công nhận (con em doanh nhân Đài Loan có quy định riêng). Tuổi tối đa như trên: 24 / 27 / 30."],
        general: ["Diện nam thanh niên thông thường", "Không du học và không phải Hoa kiều thì theo quy trình chung (điều tra quân tịch, khám sức khỏe, bốc thăm, nhập ngũ; xuất cảnh ngắn hạn có quy định riêng)."],
      },
      icContact: "Trường hợp cá nhân, liên hệ ban nghĩa vụ quân sự văn phòng quận (Tín Nghĩa: 02-2723-9777); thân phận Hoa kiều, liên hệ OCAC (02-2327-2929).",
    },
  },

  // Each question: next(answer, state) → next question id or "done".
  flow: {
    household: (a) => (a === "yes" ? "study" : "done"),
    study: (a) => (a === "yes" ? "where" : "abroad"),
    where: () => "abroad",
    abroad: (a) => (a === "yes" ? "pr" : "done"),
    pr: () => "y4",
    y4: () => "m6",
    m6: () => "done",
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
      const next = IDCHECK.flow[qid](a, state);
      if (next === "done") path.push("done"); else path.push(next);
      render();
    };

    const result = () => {
      const R = t("icR"), out = [], src = [];
      let apply = null, guide = null;
      if (state.household === "no") { out.push(R.nohh); src.push(IDCHECK_SRC.nohh); }
      else if (state.household === "unsure") out.push(R.hhUnsure);
      else {
        const studying = state.study === "yes";
        const cn = state.where === "cn";
        const crit = ["pr", "y4", "m6"].map((k) => state[k]);
        const overseas = state.abroad === "yes" && crit.every((v) => v === "yes");
        const overseasUnsure = (state.abroad === "yes" && !overseas && !crit.includes("no")) || state.abroad === "unsure";
        if (overseas) {
          out.push(R.overseas); apply = "overseas"; guide = "overseas_exit";
          if (studying) out.push(R.overseasStudy);
          src.push(IDCHECK_SRC.ocac, IDCHECK_SRC.dual);
        } else {
          if (overseasUnsure) { out.push(R.overseasUnsure); src.push(IDCHECK_SRC.ocac); }
          else if (state.abroad === "yes") { out.push(R.notOverseas); src.push(IDCHECK_SRC.ocac, IDCHECK_SRC.dual); }
          if (studying) {
            out.push(cn ? R.studyCn : R.study); src.push(IDCHECK_SRC.imm);
            if (!overseasUnsure) { apply = cn ? "study_cn" : "study"; guide = cn ? "study_cn" : "study_abroad"; }
          } else if (!overseasUnsure) { out.push(R.general); apply = "general"; }
        }
      }
      const box = document.createElement("div");
      box.className = "icResult";
      const h = document.createElement("h3"); h.textContent = t("icResult"); box.appendChild(h);
      for (const [title, text] of out) {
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
        for (const s of src) {
          const li = document.createElement("li"), a = document.createElement("a");
          a.href = s.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = s.title;
          li.appendChild(a); ol.appendChild(li);
        }
        d.appendChild(ol); box.appendChild(d);
      }
      const acts = document.createElement("div"); acts.className = "sumActions";
      if (apply) {
        const b = btn(t("icApply"), "primary", () => {
          ctx.identity = apply;
          if (state.abroad === "yes" && !ctx.location) ctx.location = "abroad";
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
      if (cur === "where") {
        acts.append(btn(t("icWhere").foreign, "", () => answer("where", "foreign")), btn(t("icWhere").cn, "", () => answer("where", "cn")));
      } else {
        acts.append(btn(t("icYes"), "", () => answer(cur, "yes")), btn(t("icNo"), "", () => answer(cur, "no")), btn(t("icUnsure"), "", () => answer(cur, "unsure")));
      }
      if (path.length > 1) acts.appendChild(btn(t("icBack"), "ghost", () => { path.pop(); render(); }));
      body.append(step, qp, acts);
    }
    IDCHECK.rerender = () => { if (dlg.open) render(); };
  },
};
