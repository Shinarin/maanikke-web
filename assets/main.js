/* MaaNikke 官网交互 —— 原生 JS，无依赖 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 导航滚动态 ---------- */
  var nav = document.getElementById("nav");
  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 移动端菜单 ---------- */
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("mobileMenu");
  toggle.addEventListener("click", function () {
    /* sticky 导航在页面顶部时上方还有声明条，菜单对齐导航下缘 */
    menu.style.top = nav.getBoundingClientRect().bottom + "px";
    var open = menu.classList.toggle("open");
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      menu.classList.remove("open");
      toggle.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  /* ---------- 当前区块高亮 ---------- */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll(".nav-links a, .mobile-menu a")
  );
  var sections = navLinks
    .map(function (a) {
      var id = a.getAttribute("href");
      return id && id.charAt(0) === "#" ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = "#" + entry.target.id;
          navLinks.forEach(function (a) {
            a.classList.toggle("active", a.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-38% 0px -55% 0px" }
    );
    sections.forEach(function (s) {
      spy.observe(s);
    });
  }

  /* ---------- 入场动效 ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    revealEls.forEach(function (el) {
      revealer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("in");
    });
  }

  /* ---------- 方案 A / B 选项卡 ---------- */
  var tabs = [
    { btn: document.getElementById("tabA"), panel: document.getElementById("panelA") },
    { btn: document.getElementById("tabB"), panel: document.getElementById("panelB") },
  ];
  tabs.forEach(function (t) {
    t.btn.addEventListener("click", function () {
      tabs.forEach(function (o) {
        var on = o === t;
        o.btn.classList.toggle("active", on);
        o.btn.setAttribute("aria-selected", String(on));
        o.panel.classList.toggle("active", on);
      });
    });
  });

  /* ---------- 功能筛选 ---------- */
  var filterBar = document.getElementById("filterBar");
  var filterCount = document.getElementById("filterCount");
  var cards = Array.prototype.slice.call(
    document.querySelectorAll("#featuresGrid .feature-card")
  );
  var catNames = {
    all: "全部",
    launch: "启动",
    reward: "奖励领取",
    shop: "商店",
    daily: "日常玩法",
    battle: "副本挑战",
    base: "基地养成",
    event: "大型活动",
  };
  function applyFilter(cat) {
    var n = 0;
    cards.forEach(function (card) {
      var show = cat === "all" || card.getAttribute("data-cat") === cat;
      card.classList.toggle("hidden", !show);
      if (show) n++;
    });
    filterCount.textContent = catNames[cat] + " · " + n + " 项";
  }
  filterBar.addEventListener("click", function (e) {
    var chip = e.target.closest(".filter-chip");
    if (!chip) return;
    filterBar.querySelectorAll(".filter-chip").forEach(function (c) {
      c.classList.toggle("active", c === chip);
    });
    applyFilter(chip.getAttribute("data-cat"));
  });
  applyFilter("all");

  /* ---------- FAQ 手风琴（单开） ---------- */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll(".faq-item"));
  faqItems.forEach(function (item) {
    var q = item.querySelector(".faq-q");
    q.addEventListener("click", function () {
      var willOpen = !item.classList.contains("open");
      faqItems.forEach(function (o) {
        o.classList.remove("open");
        o.querySelector(".faq-q").setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("open");
        q.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- 页脚年份 ---------- */
  document.getElementById("year").textContent = String(new Date().getFullYear());
})();
