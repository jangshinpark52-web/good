/*
 * 홈페이지 동작 코드
 * 구글 시트(또는 data/*.csv)에서 내용을 읽어 각 페이지에 채웁니다.
 * 페이지에 해당 목록(id)이 있을 때만 그 데이터를 읽습니다.
 * 보통은 이 파일을 고칠 필요가 없습니다.
 */
(function () {
  const cfg = window.SITE_CONFIG || {};
  const TABS = cfg.TABS || {};
  const LOCAL_FILES = { info: "info", ministry: "ministry", news: "news", prayer: "prayer", photos: "photos" };
  const $ = id => document.getElementById(id);

  // ---------- 데이터 읽기 ----------
  function sheetUrl(tabName) {
    return "https://docs.google.com/spreadsheets/d/" + cfg.SHEET_ID +
      "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(tabName);
  }

  async function loadTab(key) {
    const url = cfg.SHEET_ID ? sheetUrl(TABS[key]) : "data/" + LOCAL_FILES[key] + ".csv";
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status + " " + url);
      return toObjects(parseCSV(await res.text()));
    } catch (err) {
      console.warn("데이터를 불러오지 못했습니다:", key, err);
      return [];
    }
  }

  // 따옴표·줄바꿈을 포함한 CSV 파서
  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    text = text.replace(/^﻿/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim() !== ""));
  }

  function toObjects(rows) {
    if (!rows.length) return [];
    const head = rows[0].map(h => h.trim());
    return rows.slice(1).map(r => {
      const o = {};
      head.forEach((h, i) => { o[h] = (r[i] || "").trim(); });
      return o;
    });
  }

  // "공개" 칸이 N/아니오면 숨김
  const isPublic = o => !/^(n|no|아니오|x|비공개)$/i.test(o["공개"] || "");

  // 구글 드라이브 링크나 ID에서 파일 ID만 뽑기
  function driveId(v) {
    if (!v) return "";
    const m = v.match(/(?:\/d\/|id=|folders\/)([-\w]{20,})/) || v.match(/^([-\w]{20,})$/);
    return m ? m[1] : "";
  }
  const driveImage = (id, w) => "https://lh3.googleusercontent.com/d/" + id + "=w" + (w || 1200);
  const drivePreview = id => "https://drive.google.com/file/d/" + id + "/preview";
  const driveFolder = id => "https://drive.google.com/drive/folders/" + id;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const byOrder = (a, b) => (parseFloat(a["순서"]) || 0) - (parseFloat(b["순서"]) || 0);
  const byDateDesc = (a, b) => (b["날짜"] || "").localeCompare(a["날짜"] || "");
  // 목록에 data-limit="3" 이 있으면 앞의 3개만
  const limit = (box, rows) => {
    const n = parseInt(box.dataset.limit, 10);
    return n > 0 ? rows.slice(0, n) : rows;
  };

  // ---------- 화면 채우기 ----------
  // 인사말 자동 문단: 칸 안에 줄바꿈이 없을 때만, 성경 인용 "…"(책 장:절)을 따로 한 줄로 세움.
  // 인용 앞이 한 문장뿐이면 그 문장과 붙여 두고(소개 문장 + 인용), 아니면 빈 줄로 문단을 나눔.
  function formatIntro(text) {
    const t = String(text || "").trim();
    if (!t || /\n/.test(t)) return t;
    const verse = /["“][^"”]+["”]\s*\([^()]*\d+\s*:\s*\d+[^()]*\)/g;
    const parts = [];
    let last = 0, m;
    while ((m = verse.exec(t))) {
      const before = t.slice(last, m.index).trim();
      if (before) {
        const sentences = before.split(/(?<=[.!?。])\s+/).filter(Boolean).length;
        parts.push({ text: before, joinNext: sentences <= 1 });
      }
      parts.push({ text: m[0].trim() });
      last = verse.lastIndex;
    }
    const rest = t.slice(last).trim();
    if (rest) parts.push({ text: rest });
    return parts.map((p, i) => p.text + (i === parts.length - 1 ? "" : p.joinNext ? "\n" : "\n\n")).join("");
  }

  function renderInfo(rows) {
    const info = {};
    rows.forEach(r => { if (r["항목"]) info[r["항목"]] = r["값"] || ""; });

    document.querySelectorAll("[data-field]").forEach(node => {
      const key = node.dataset.field;
      if (!(key in info)) return;
      if (key !== "intro") { node.textContent = info[key]; return; }
      // 인사말: 성경 본문("…"(책 장:절))은 조금 진하게
      const text = formatIntro(info[key]);
      const verse = /["“][^"”]+["”]\s*\([^()]*\d+\s*:\s*\d+[^()]*\)/g;
      node.textContent = "";
      let last = 0, m;
      while ((m = verse.exec(text))) {
        node.append(text.slice(last, m.index), el("span", "verse", m[0]));
        last = m.index + m[0].length;
      }
      node.append(text.slice(last));
    });
    // 링크: data-href 앞붙임 + 값 (예: mailto: + 이메일)
    document.querySelectorAll("[data-field-href]").forEach(node => {
      const val = info[node.dataset.fieldHref];
      if (val) node.href = (node.dataset.href || "") + val;
    });
    document.querySelectorAll("[data-show]").forEach(node => {
      node.hidden = !info[node.dataset.show];
    });
    const bank = $("bank-info");
    if (bank) bank.hidden = !info.bank_account;

    // 말씀: “본문” (출처) → 본문과 출처를 나눠 보여 줌
    const motto = $("motto");
    if (motto && info.verse) {
      const m = info.verse.trim().match(/^(.*?)\s*\(([^()]+)\)\s*$/s);
      const text = (m ? m[1] : info.verse).replace(/^[“"']+|[”"']+$/g, "").trim();
      motto.querySelector(".motto-text").textContent = text;
      motto.querySelector("cite").textContent = m ? m[2] : "";
      motto.hidden = false;
    }

    // 약력(걸어온 길): bio 칸의 줄들 + 항목 이름이 빈 줄들을 모아 연도순으로 보여 줌
    const bio = $("bio-list");
    const bioLines = (info.bio || "").split(/\n/)
      .concat(rows.filter(r => !String(r["항목"] || "").trim()).map(r => r["값"] || ""))
      .map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    // 시작 연도순, 같으면 먼저 끝난 것부터
    const years = l => (l.match(/(?:1[89]|20)\d{2}/g) || ["9999"]).map(Number);
    bioLines.sort((a, b) => {
      const [as, ae = as] = years(a), [bs, be = bs] = years(b);
      return as - bs || ae - be;
    });
    if (bio && bioLines.length) {
      bio.replaceChildren();
      bioLines.forEach(line => {
        // "1985 내용" 또는 "내용(1985)" 형식에서 연도와 내용을 나눔
        const front = line.match(/^(\d{4}년?|현재|\S+년)\s+(.+)$/);
        const back = line.match(/^(.+?)\s*\(([^()]*\d{4}[^()]*)\)$/);
        const li = el("li", front || back ? null : "bio-note");
        if (front) li.append(el("span", "bio-year", front[1]), el("span", null, front[2]));
        else if (back) {
          // 날짜 띄어쓰기 맞춤: 2012. 4.15 → 2012. 4. 15
          const when = back[2].trim().replace(/\.\s*(?=\d)/g, ". ");
          li.append(el("span", "bio-year", when), el("span", null, back[1].trim()));
        }
        else li.textContent = line;
        bio.append(li);
      });
      // 접기·펴기 안내 글자 바꾸기
      const fold = bio.closest("details");
      const hint = fold && fold.querySelector(".bio-hint");
      if (fold && hint && !fold.dataset.bound) {
        fold.dataset.bound = "1";
        const sync = () => { hint.textContent = fold.open ? "접기" : `펼치기 (${bio.children.length})`; };
        fold.addEventListener("toggle", sync);
        sync();
      } else if (hint) hint.textContent = fold.open ? "접기" : `펼치기 (${bio.children.length})`;
      const panel = bio.closest("[data-show]");
      if (panel) panel.hidden = false;
    }
  }

  function renderMinistry(rows) {
    const box = $("ministry-list");
    box.replaceChildren();
    limit(box, rows.filter(isPublic).sort(byOrder)).forEach((r, i) => {
      const card = el("li", "card reveal in");
      const pic = (r["사진"] || "").trim();
      if (pic) {
        // 드라이브 링크면 드라이브 이미지로, 아니면 주소 그대로
        const img = el("img", "card-photo");
        img.loading = "lazy";
        img.src = driveId(pic) && !/^https?:\/\/(?!drive|docs)/.test(pic) ? driveImage(driveId(pic), 900) : pic;
        img.alt = r["제목"] || "사역 사진";
        img.onerror = () => img.remove();
        card.append(img);
      }
      const inner = el("div", "card-inner");
      inner.append(el("span", "card-meta", String(i + 1).padStart(2, "0")), el("h3", "card-title", r["제목"]));
      if (r["표어"]) inner.append(el("p", "card-tagline", r["표어"]));
      if (r["설명"]) inner.append(el("p", "card-text", r["설명"]));
      card.append(inner);
      box.append(card);
    });
    if (!box.children.length) box.append(el("li", "empty", "준비 중입니다."));
  }

  function renderNews(rows) {
    const list = $("news-list");
    list.replaceChildren();
    limit(list, rows.filter(isPublic).sort(byDateDesc)).forEach(r => {
      const id = driveId(r["파일"]);
      const li = el("li", "post-card reveal in" + (id ? " has-link" : ""));
      const inner = el(id ? "button" : "div", "post-inner");
      if (id) {
        inner.type = "button";
        inner.addEventListener("click", () => openViewer(r["제목"], drivePreview(id)));
      }
      const body = el("span", "post-body");
      body.append(el("span", "post-title", r["제목"]));
      if (r["요약"]) body.append(el("span", "post-sum", r["요약"]));
      const pic = (r["사진"] || "").trim();
      if (pic) {
        const img = el("img", "post-photo"); img.loading = "lazy";
        img.src = driveId(pic) && !/^https?:\/\/(?!drive|docs)/.test(pic) ? driveImage(driveId(pic), 1200) : pic;
        img.alt = r["제목"] || "소식 사진"; img.onerror = () => img.remove();
        body.append(img);
      }
      inner.append(el("time", "post-date", r["날짜"]), body);
      if (id) inner.append(el("span", "post-arrow", "읽기 →"));
      li.append(inner);
      list.append(li);
    });
    if (!list.children.length) list.append(el("li", "empty", "아직 올라온 소식이 없습니다."));

    const fid = driveId(cfg.NEWS_FOLDER_ID);
    const link = $("news-folder-link");
    if (link && fid) { link.href = driveFolder(fid); link.hidden = false; }
  }

  // 기도편지: 최신 편지는 펼쳐서, 지난 편지는 접어서 (제목을 누르면 펼쳐짐)
  function renderPrayer(rows) {
    const list = $("prayer-list");
    list.replaceChildren();
    limit(list, rows.filter(isPublic).filter(r => r["본문"] || r["내용"]).sort(byDateDesc)).forEach((r, i) => {
      const letter = el("details", "letter reveal in");
      letter.open = i === 0;
      const head = el("summary", "letter-head");
      if (r["날짜"]) head.append(el("time", "letter-date", r["날짜"]));
      head.append(el("span", "letter-title", r["제목"] || "기도편지"));
      letter.append(head, el("div", "letter-body", r["본문"] || r["내용"]));
      list.append(letter);
    });
    if (!list.children.length) list.append(el("p", "empty", "아직 올라온 기도편지가 없습니다."));
  }

  function renderPhotos(rows) {
    const box = $("gallery-list");
    box.replaceChildren();
    const fid = driveId(cfg.PHOTO_FOLDER_ID);
    const photos = limit(box, rows.filter(isPublic).sort(byDateDesc).filter(r => driveId(r["사진"])));

    photos.forEach(r => {
      const id = driveId(r["사진"]);
      const fig = el("figure", "reveal in");
      const img = el("img");
      img.loading = "lazy";
      img.src = driveImage(id, 800);
      img.alt = r["설명"] || "사역 사진";
      fig.append(img);
      if (r["설명"]) fig.append(el("figcaption", null, (r["날짜"] ? r["날짜"] + " · " : "") + r["설명"]));
      fig.addEventListener("click", () => openViewer(r["설명"] || "사진", drivePreview(id)));
      box.append(fig);
    });

    // 시트에 사진이 없고 사진 폴더만 지정된 경우: 폴더를 그대로 보여 줌
    if (!photos.length && fid) {
      const frame = el("iframe", "gallery-embed");
      frame.src = "https://drive.google.com/embeddedfolderview?id=" + fid + "#grid";
      frame.title = "사역 사진 폴더";
      box.style.display = "block";
      box.append(frame);
    } else if (!photos.length) {
      box.append(el("p", "empty", "사진을 준비 중입니다."));
    }

    const link = $("photo-folder-link");
    if (link && fid) { link.href = driveFolder(fid); link.hidden = false; }
  }

  // 책: Books 폴더의 파일 목록을 그대로 보여 줌 (파일을 누르면 새 창에서 열림)
  function renderBooks() {
    const box = $("books-list");
    const fid = driveId(cfg.BOOKS_FOLDER_ID);
    box.replaceChildren();
    if (!fid) { box.append(el("p", "empty", "책 자료를 준비 중입니다.")); return; }
    const frame = el("iframe", "gallery-embed books-embed");
    frame.src = "https://drive.google.com/embeddedfolderview?id=" + fid + "#grid";
    frame.title = "책·원고 폴더";
    box.append(frame);
    const link = $("books-folder-link");
    if (link) { link.href = driveFolder(fid); link.hidden = false; }
  }

  // ---------- 자료 보기 창 ----------
  const viewer = $("viewer");
  const frame = $("viewer-frame");
  function openViewer(title, url) {
    $("viewer-title").textContent = title || "";
    frame.src = url;
    viewer.showModal();
  }
  if (viewer) {
    viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", e => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("close", () => { frame.src = "about:blank"; });
  }

  // ---------- 나타나는 효과 ----------
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    reveals.forEach(n => io.observe(n));
  } else reveals.forEach(n => n.classList.add("in"));

  // ---------- 시작: 이 페이지에 필요한 데이터만 읽기 ----------
  const jobs = [["info", renderInfo]];
  if ($("ministry-list")) jobs.push(["ministry", renderMinistry]);
  if ($("news-list")) jobs.push(["news", renderNews]);
  if ($("prayer-list")) jobs.push(["prayer", renderPrayer]);
  if ($("gallery-list")) jobs.push(["photos", renderPhotos]);
  if ($("books-list")) renderBooks();

  jobs.forEach(([key, render]) => loadTab(key).then(render));
})();
