/*
 * 모든 페이지에 공통으로 들어가는 머리말(메뉴), 하위 페이지 머리, 이전·다음, 바닥글
 * 메뉴 이름·순서·설명·색은 아래 PAGES 만 고치면 됩니다.
 */
(function () {
  const PAGES = [
    { href: "about.html",    en: "About",    ko: "소개",      desc: "인사말과 걸어온 길",          tone: "#c97b6e" },
    { href: "ministry.html", en: "Ministry", ko: "사역",      desc: "지금 섬기고 있는 일들",        tone: "#c08a43" },
    { href: "news.html",     en: "News",     ko: "선교 소식", desc: "선교지 소식과 자료",           tone: "#6f9e66" },
    { href: "prayer.html",   en: "Letters",  ko: "기도편지",  desc: "선교지에서 보내는 편지",       tone: "#4f9b8f" },
    { href: "books.html",    en: "Books",    ko: "책",        desc: "펴낸 책과 원고",               tone: "#8a6fb0" },
    { href: "gallery.html",  en: "Gallery",  ko: "사진",      desc: "사역의 현장",                  tone: "#5b8cc0" },
    { href: "contact.html",  en: "Contact",  ko: "후원·연락", desc: "기도와 후원으로 함께하기",     tone: "#b06c9f" }
  ];
  window.SITE_PAGES = PAGES;

  const here = location.pathname.split("/").pop() || "index.html";
  const idx = PAGES.findIndex(p => p.href === here);
  const page = PAGES[idx];
  const isHome = idx < 0;
  const two = n => String(n + 1).padStart(2, "0");
  const body = document.body;
  const main = document.querySelector("main");

  body.dataset.page = isHome ? "home" : page.href.replace(".html", "");
  if (page) body.style.setProperty("--tone", page.tone);
  document.documentElement.classList.add("js");

  // ---------- 머리말 ----------
  const links = PAGES.map(p =>
    `<a href="${p.href}"${p.href === here ? ' aria-current="page"' : ""} title="${p.ko}">${p.en}</a>`
  ).join("");
  body.insertAdjacentHTML("afterbegin", `
  <a class="skip" href="#content">본문으로 건너뛰기</a>
  <header class="site-header">
    <div class="wrap">
      <a href="index.html" class="logo" aria-label="처음으로">
        <span class="logo-mark"><img src="images/portrait.png" alt=""></span>
        <span><span data-field="name_ko">박장신</span> 선교사</span>
      </a>
      <nav aria-label="메뉴">${links}</nav>
    </div>
  </header>`);

  // ---------- 하위 페이지: 작은 첫 화면 + 제목 상자 + 이전·다음 ----------
  if (!isHome && main) {
    main.insertAdjacentHTML("afterbegin", `
    <section class="hero hero-small">
      <div class="wrap hero-grid">
        <div class="hero-name">
          <p class="hero-title name-anim" aria-label="PARK JANG-SHIN"><span class="name-line" aria-hidden="true">PARK</span><span class="name-line" aria-hidden="true">JANG-SHIN</span></p>
          <div class="rule"></div>
          <p class="lead"><span data-field="org">Bible Study Network</span> 선교사</p>
        </div>
        <img class="hero-photo" src="images/hero.webp" alt="박장신 선교사 수채화 그림">
      </div>
    </section>`);

    const first = main.querySelector(".section .wrap");
    if (first) {
      first.insertAdjacentHTML("afterbegin", `
      <header class="page-title reveal">
        <span class="page-no" aria-hidden="true">${two(idx)}</span>
        <h1>${page.en}<span class="page-ko">${page.ko}</span></h1>
        <p class="page-desc">${main.dataset.desc || page.desc}</p>
      </header>`);

      const prev = PAGES[(idx - 1 + PAGES.length) % PAGES.length];
      const next = PAGES[(idx + 1) % PAGES.length];
      first.insertAdjacentHTML("beforeend", `
      <nav class="pager" aria-label="이전·다음 페이지">
        <a class="pager-link prev" href="${prev.href}"><span class="pager-arrow">←</span><span class="pager-name">${prev.ko}</span></a>
        <a class="pager-link next" href="${next.href}"><span class="pager-name">${next.ko}</span><span class="pager-arrow">→</span></a>
      </nav>`);
    }
  }

  // ---------- 홈: 메뉴 상자 ----------
  const grid = document.getElementById("menu-grid");
  if (grid) {
    grid.innerHTML = PAGES.map((p, i) => `
      <a class="menu-card reveal" href="${p.href}" style="--tone:${p.tone}">
        <span class="menu-no">${two(i)}</span>
        <span class="menu-name">${p.en}<span class="menu-ko">${p.ko}</span></span>
        <span class="menu-desc">${p.desc}</span>
      </a>`).join("");
  }

  // ---------- 바닥글 · 자료 보기 창 ----------
  body.insertAdjacentHTML("beforeend", `
  <footer class="site-footer">
    <div class="wrap">
      <img src="images/logo-bsn.png" alt="Bible Study Network" class="footer-logo">
      <p>© ${new Date().getFullYear()} <span data-field="name_ko">박장신</span> 선교사 · <span data-field="org">Bible Study Network</span></p>
    </div>
  </footer>
  <dialog id="viewer">
    <div class="viewer-head">
      <strong id="viewer-title"></strong>
      <button type="button" class="viewer-close" aria-label="닫기">✕</button>
    </div>
    <iframe id="viewer-frame" title="자료 보기" allow="autoplay"></iframe>
  </dialog>`);

  // 이름 애니메이션: 글꼴이 준비되면 시작
  const go = () => requestAnimationFrame(() => document.documentElement.classList.add("name-ready"));
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
  setTimeout(go, 1200);
})();
