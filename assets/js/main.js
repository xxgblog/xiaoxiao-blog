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


/* ---------- 文章底部分享 ---------- */

(function () {
  var host = document.querySelector(".article-foot");
  if (!host) return;

  var head = document.querySelector(".article-head h1");
  var title = head ? head.textContent.trim() : document.title;
  var url = window.location.origin + window.location.pathname;
  var inWeChat = /MicroMessenger/i.test(navigator.userAgent);
  var script = document.querySelector('script[src$="assets/js/main.js"]');
  var base = script ? script.src.replace(/assets\/js\/main\.js.*$/, "assets/js/") : "";

  var wrap = document.createElement("div");
  wrap.className = "article-share";

  var trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "share-trigger";
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", "share-panel");
  trigger.innerHTML = '分享<span class="share-trigger-arrow" aria-hidden="true">↗︎</span>';

  var panel = document.createElement("div");
  panel.className = "share-panel";
  panel.id = "share-panel";

  var qrWrap = document.createElement("div");
  qrWrap.className = "share-qr";

  var qrBox = document.createElement("div");
  qrBox.className = "share-qr-code";

  var qrNote = document.createElement("p");
  qrNote.className = "share-qr-note";
  qrNote.textContent = inWeChat
    ? "长按识别二维码，或在右上角「···」里转发给朋友、分享到朋友圈。"
    : "微信扫一扫打开本页，再点右上角「···」转发给朋友或分享到朋友圈。";

  qrWrap.appendChild(qrBox);
  qrWrap.appendChild(qrNote);

  var links = document.createElement("div");
  links.className = "share-links";

  var weibo = document.createElement("a");
  weibo.className = "share-link";
  weibo.href =
    "https://service.weibo.com/share/share.php?url=" +
    encodeURIComponent(url) +
    "&title=" +
    encodeURIComponent(title);
  weibo.target = "_blank";
  weibo.rel = "noopener";
  weibo.textContent = "分享到微博";

  var douban = document.createElement("a");
  douban.className = "share-link";
  douban.href =
    "https://www.douban.com/recommend/?url=" +
    encodeURIComponent(url) +
    "&title=" +
    encodeURIComponent(title);
  douban.target = "_blank";
  douban.rel = "noopener";
  douban.textContent = "分享到豆瓣";

  var copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "share-link";
  copyBtn.textContent = "复制链接";

  links.appendChild(weibo);
  links.appendChild(douban);
  links.appendChild(copyBtn);

  if (navigator.share) {
    var moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "share-link";
    moreBtn.textContent = "系统分享";
    moreBtn.addEventListener("click", function () {
      navigator.share({ title: title, url: url })["catch"](function () {});
    });
    links.appendChild(moreBtn);
  }

  panel.appendChild(qrWrap);
  panel.appendChild(links);
  wrap.appendChild(trigger);
  wrap.appendChild(panel);

  // 与「本文首发于…」放在同一行，桌面端按钮靠右
  var top = document.createElement("div");
  top.className = "article-foot-top";

  var source = host.querySelector(".source");
  if (source) {
    host.insertBefore(top, source);
    top.appendChild(source);
    top.appendChild(wrap);
  } else {
    var nav = host.querySelector(".article-nav");
    if (nav) {
      host.insertBefore(wrap, nav);
    } else {
      host.appendChild(wrap);
    }
  }

  var qrReady = false;

  function buildQr() {
    if (qrReady || typeof window.qrcode !== "function") return;
    try {
      var code = window.qrcode(0, "M");
      code.addData(url);
      code.make();
      qrBox.innerHTML = code.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      qrReady = true;
    } catch (error) {
      qrNote.textContent = "复制链接后在微信中打开，即可转发或分享到朋友圈。";
    }
  }

  function loadQrLib(callback) {
    if (typeof window.qrcode === "function") {
      callback();
      return;
    }
    var el = document.createElement("script");
    el.src = base + "vendor/qrcode.min.js";
    el.onload = callback;
    el.onerror = callback;
    document.head.appendChild(el);
  }

  var pinned = false;
  var timer = null;

  function open() {
    window.clearTimeout(timer);
    wrap.classList.add("is-open");
    trigger.setAttribute("aria-expanded", "true");
    loadQrLib(buildQr);
  }

  function close() {
    pinned = false;
    wrap.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  }

  function hoverable() {
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  trigger.addEventListener("click", function (event) {
    event.stopPropagation();

    if (pinned) {
      close();
      return;
    }

    pinned = true;
    open();
  });

  wrap.addEventListener("mouseenter", function () {
    if (hoverable()) open();
  });

  wrap.addEventListener("mouseleave", function () {
    if (!hoverable() || pinned) return;
    timer = window.setTimeout(function () {
      wrap.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    }, 180);
  });

  document.addEventListener("click", function (event) {
    if (wrap.classList.contains("is-open") && !wrap.contains(event.target)) close();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") close();
  });

  copyBtn.addEventListener("click", function () {
    function done() {
      copyBtn.textContent = "已复制";
      window.setTimeout(function () {
        copyBtn.textContent = "复制链接";
      }, 1800);
    }

    function fallback() {
      var field = document.createElement("textarea");
      field.value = url;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      try {
        document.execCommand("copy");
      } catch (error) {
        /* 忽略不支持的情况 */
      }
      document.body.removeChild(field);
      done();
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else {
      fallback();
    }
  });
})();

/* ---------- 页脚浮层 ---------- */

(function () {
  var pops = document.querySelectorAll(".footer-pop");
  if (!pops.length) return;

  function closeAll() {
    for (var i = 0; i < pops.length; i++) {
      pops[i].hidden = true;
    }
  }

  var triggers = document.querySelectorAll("[data-footer-pop]");
  for (var i = 0; i < triggers.length; i++) {
    triggers[i].addEventListener("click", function () {
      var name = this.getAttribute("data-footer-pop");
      closeAll();
      var pop = document.querySelector('.footer-pop[data-pop="' + name + '"]');
      if (pop) pop.hidden = false;
    });
  }

  for (var j = 0; j < pops.length; j++) {
    pops[j].addEventListener("click", function (event) {
      if (event.target === this || event.target.closest(".footer-pop-close")) closeAll();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeAll();
  });
})();

/* 时间线附件：悬停浮层 + 点击灯箱 */
(function () {
  var CREDS = {
    "2019": [
      { src: "assets/img/credentials/2019-bangbang-license.jpg", cap: "邦帮知道（北京）科技有限公司营业执照 · 2019.09.09 成立，2022 年离开北京时注销" }
    ],
    "2020": [
      { src: "assets/img/credentials/2020-linkedin-card.jpg", cap: "领英中国「感谢有你」感谢卡 · 职场人时间捐赠计划工作组" },
      { src: "assets/img/credentials/2020-linkedin-mentor.jpg", cap: "领英职场导师页面" },
      { src: "assets/img/credentials/2020-linkedin-email.jpg", cap: "领英通知：为 3 位以上学生提供一对一辅导" },
      { src: "assets/img/credentials/2020-bjut-appointment.jpg", cap: "北京工业大学创新创业学院聘书 · 2020.11 — 2022.11" }
    ],
    "2022": [
      { src: "assets/img/credentials/2022-feishu-flyer.jpg", cap: "飞书飞行家成员 · 2022.04.13" }
    ],
    "2024": [
      { src: "assets/img/credentials/2024-studio-license.jpg", cap: "个体工商户营业执照 · 2024.12" }
    ],
    "2026": [
      { src: "assets/img/credentials/2026-camera-gear.jpg", cap: "佳能单反与松下 Lumix S5M2，以及走到今天的镜头" }
    ]
  };

  var tags = document.querySelectorAll(".cred-tag[data-cred], .cred-word[data-cred]");
  if (!tags.length) return;

  var pop = document.createElement("div");
  pop.className = "cred-pop";
  pop.innerHTML = '<img alt="" decoding="async"><span></span>';
  document.body.appendChild(pop);

  var lb = document.createElement("div");
  lb.className = "cred-lightbox";
  lb.innerHTML =
    '<button class="cred-close" type="button" aria-label="关闭">×</button>' +
    '<button class="cred-prev" type="button" aria-label="上一张">‹</button>' +
    '<img alt="">' +
    '<button class="cred-next" type="button" aria-label="下一张">›</button>' +
    '<div class="cred-cap"></div>';
  document.body.appendChild(lb);

  var popImg = pop.querySelector("img");
  var popCap = pop.querySelector("span");
  var lbImg = lb.querySelector("img");
  var lbCap = lb.querySelector(".cred-cap");
  var cur = [];
  var idx = 0;
  var hideTimer = null;
  var lastTag = null;

  function dataOf(tag) {
    return CREDS[tag.getAttribute("data-cred")] || [];
  }

  function place(tag) {
    var r = tag.getBoundingClientRect();
    var w = pop.offsetWidth || 244;
    var left = Math.min(Math.max(12, r.left - 10), window.innerWidth - w - 12);
    pop.style.left = left + "px";
    pop.style.top = "0px";
    var h = pop.offsetHeight;
    var top = r.bottom + 10;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
    pop.style.top = top + "px";
  }

  function showPop(tag) {
    clearTimeout(hideTimer);
    lastTag = tag;
    var list = dataOf(tag);
    if (!list.length) return;
    popImg.src = list[0].src;
    popCap.textContent = list[0].cap;
    pop.classList.add("is-open");
    place(tag);
  }

  function hidePop(delay) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { pop.classList.remove("is-open"); }, delay || 0);
  }

  function renderLb() {
    lbImg.src = cur[idx].src;
    lbCap.textContent = cur[idx].cap + (cur.length > 1 ? "  ·  " + (idx + 1) + " / " + cur.length : "");
    var multi = cur.length > 1;
    lb.querySelector(".cred-prev").style.display = multi ? "" : "none";
    lb.querySelector(".cred-next").style.display = multi ? "" : "none";
  }

  function openLb(tag) {
    var list = dataOf(tag);
    if (!list.length) return;
    cur = list;
    idx = 0;
    renderLb();
    lb.classList.add("is-open");
    document.body.style.overflow = "hidden";
    hidePop(0);
  }

  function closeLb() {
    lb.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function step(d) {
    if (!cur.length) return;
    idx = (idx + d + cur.length) % cur.length;
    renderLb();
  }

  tags.forEach(function (tag) {
    tag.addEventListener("mouseenter", function () { showPop(tag); });
    tag.addEventListener("mouseleave", function () { hidePop(160); });
    tag.addEventListener("focus", function () { showPop(tag); });
    tag.addEventListener("blur", function () { hidePop(120); });
    tag.addEventListener("click", function (e) { e.preventDefault(); openLb(tag); });
  });

  pop.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
  pop.addEventListener("mouseleave", function () { hidePop(160); });
  pop.addEventListener("click", function () { if (lastTag) openLb(lastTag); });

  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  lb.querySelector(".cred-close").addEventListener("click", closeLb);
  lb.querySelector(".cred-prev").addEventListener("click", function (e) { e.stopPropagation(); step(-1); });
  lb.querySelector(".cred-next").addEventListener("click", function (e) { e.stopPropagation(); step(1); });

  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  window.addEventListener("resize", function () { pop.classList.remove("is-open"); });
})();
