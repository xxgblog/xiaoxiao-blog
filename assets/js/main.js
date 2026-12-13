// 小小的 Blog — 交互脚本
(function () {
  "use strict";

  // 移动端菜单
  var body = document.body;
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && body.classList.contains("menu-open")) {
        body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 写作页筛选
  var filters = document.querySelectorAll("[data-filter]");
  var rows = document.querySelectorAll("[data-category]");

  if (filters.length && rows.length) {
    filters.forEach(function (button) {
      button.addEventListener("click", function () {
        var filter = button.getAttribute("data-filter");

        filters.forEach(function (item) {
          item.classList.toggle("is-active", item === button);
          item.setAttribute("aria-pressed", item === button ? "true" : "false");
        });

        rows.forEach(function (row) {
          var categories = (row.getAttribute("data-category") || "").split(/\s+/);
          var show = filter === "all" || categories.indexOf(filter) !== -1;
          row.classList.toggle("is-hidden", !show);
        });
      });
    });

    // 从导航的 #reading / #life / #photo 等锚点进入时，自动应用筛选
    function applyHashFilter() {
      var hash = window.location.hash.replace("#", "");
      var initialFilter = hash && document.querySelector('[data-filter="' + hash + '"]');
      if (initialFilter) {
        initialFilter.click();
      }
    }

    applyHashFilter();
    window.addEventListener("hashchange", applyHashFilter);
  }

  // 列表按「最新更新」排序：更新过的文章排到最前，并显示更新日期
  document.querySelectorAll("[data-sort-date]").forEach(function (list) {
    var rows = Array.prototype.slice.call(list.querySelectorAll("[data-date]"));

    if (rows.length < 2) return;

    function latest(row) {
      return row.getAttribute("data-updated") || row.getAttribute("data-date");
    }

    rows.sort(function (a, b) {
      return latest(b).localeCompare(latest(a));
    });

    rows.forEach(function (row, index) {
      list.appendChild(row);

      var updated = row.getAttribute("data-updated");
      var indexLabel = row.querySelector(".note-index");
      if (indexLabel) {
        indexLabel.textContent = String(index + 1).padStart(2, "0");
      }
      if (!updated) return;

      var dateLabel = row.querySelector(".archive-date") || row.querySelector(".note-side > span:nth-of-type(2)");
      if (dateLabel && !dateLabel.querySelector(".date-updated")) {
        dateLabel.textContent = updated;
        var badge = document.createElement("span");
        badge.className = "date-updated";
        badge.textContent = "更新";
        dateLabel.appendChild(badge);
      }
    });
  });

  // 滚动进入
  var revealItems = document.querySelectorAll(".reveal");

  function revealInView() {
    revealItems.forEach(function (item) {
      var rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        item.classList.add("is-visible");
      }
    });
  }

  if (revealItems.length && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });

    revealInView();
    window.addEventListener("load", revealInView);
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }
  // 首页文章卡片：整卡可点击
  document.querySelectorAll(".essay-card").forEach(function (card) {
    var link = card.querySelector("a[href]");
    if (!link) return;
    card.style.cursor = "pointer";
    card.addEventListener("click", function (event) {
      if (event.target.closest("a")) return;
      window.location.href = link.getAttribute("href");
    });
  });

  // 文章目录
  var articleBody = document.querySelector(".article-body");

  if (articleBody && window.matchMedia("(min-width: 1620px)").matches) {
    var headings = articleBody.querySelectorAll("h2, h3");

    if (headings.length >= 2) {
      var toc = document.createElement("nav");
      toc.className = "article-toc";
      toc.setAttribute("aria-label", "文章目录");

      var tocLabel = document.createElement("p");
      tocLabel.className = "toc-label";
      tocLabel.textContent = "目录";
      toc.appendChild(tocLabel);

      var tocList = document.createElement("ol");
      headings.forEach(function (heading, index) {
        var id = "sec-" + (index + 1);
        heading.id = id;

        var item = document.createElement("li");
        item.className = "toc-item toc-item--" + heading.tagName.toLowerCase();

        var link = document.createElement("a");
        link.href = "#" + id;
        link.textContent = heading.textContent;
        item.appendChild(link);
        tocList.appendChild(item);
      });

      toc.appendChild(tocList);
      document.body.appendChild(toc);

      var tocLinks = toc.querySelectorAll("a");
      if ("IntersectionObserver" in window) {
        var spy = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                tocLinks.forEach(function (link) {
                  link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
                });
              }
            });
          },
          { rootMargin: "-90px 0px -70% 0px", threshold: 0 }
        );
        headings.forEach(function (heading) {
          spy.observe(heading);
        });
      }
    }
  }
})();

/* ---------- 页脚微信公众号二维码 ---------- */

(function () {
  var script = document.querySelector('script[src$="assets/js/main.js"]');
  if (!script) return;
  var qrSrc = script.src.replace("assets/js/main.js", "assets/img/wechat-qr.png");
  var label = "微信公众号「小小的 Blog」";

  function bindWechat(wrap) {
    var trigger = wrap.querySelector(".wechat-trigger");
    if (!trigger) return;

    function close() {
      wrap.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    }

    trigger.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = trigger.getAttribute("aria-expanded") === "true";
      wrap.classList.toggle("is-open", !open);
      trigger.setAttribute("aria-expanded", open ? "false" : "true");
    });

    document.addEventListener("click", close);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
  }

  document.querySelectorAll(".wechat-wrap").forEach(bindWechat);

  document.querySelectorAll(".footer-bottom span").forEach(function (span) {
    var walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
    var node = walker.nextNode();
    var target = null;

    while (node) {
      if (node.nodeValue.indexOf(label) !== -1) {
        target = node;
        break;
      }
      node = walker.nextNode();
    }
    if (!target) return;

    var index = target.nodeValue.indexOf(label);
    var after = target.nodeValue.slice(index + label.length);
    target.nodeValue = target.nodeValue.slice(0, index);

    var wrap = document.createElement("span");
    wrap.className = "wechat-wrap";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "wechat-trigger";
    button.setAttribute("aria-expanded", "false");
    button.textContent = label;

    var pop = document.createElement("span");
    pop.className = "wechat-pop";
    pop.setAttribute("role", "tooltip");

    var img = document.createElement("img");
    img.src = qrSrc;
    img.alt = "小小的 Blog 微信公众号二维码";
    img.width = 170;
    img.height = 170;
    img.loading = "lazy";
    img.decoding = "async";

    var note = document.createElement("span");
    note.className = "wechat-pop-note";
    note.textContent = "微信扫码，关注「小小的 Blog」";

    pop.appendChild(img);
    pop.appendChild(note);
    wrap.appendChild(button);
    wrap.appendChild(pop);
    span.appendChild(wrap);
    if (after) span.appendChild(document.createTextNode(after));

    bindWechat(wrap);
  });
})();
