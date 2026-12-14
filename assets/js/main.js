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

  var share = document.createElement("div");
  share.className = "article-share";

  var label = document.createElement("span");
  label.className = "share-label";
  label.textContent = "分享";

  var actions = document.createElement("div");
  actions.className = "share-actions";

  function makeButton(text, action) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "share-btn";
    button.textContent = text;
    button.setAttribute("data-share", action);
    return button;
  }

  var wechatBtn = makeButton("微信", "wechat");
  var momentsBtn = makeButton("朋友圈", "moments");
  var copyBtn = makeButton("复制链接", "copy");

  var weibo = document.createElement("a");
  weibo.className = "share-btn";
  weibo.href =
    "https://service.weibo.com/share/share.php?url=" +
    encodeURIComponent(url) +
    "&title=" +
    encodeURIComponent(title);
  weibo.target = "_blank";
  weibo.rel = "noopener";
  weibo.textContent = "微博";

  actions.appendChild(wechatBtn);
  actions.appendChild(momentsBtn);
  actions.appendChild(weibo);
  actions.appendChild(copyBtn);

  var moreBtn = null;
  if (navigator.share) {
    moreBtn = makeButton("更多", "native");
    actions.appendChild(moreBtn);
  }

  var pop = document.createElement("p");
  pop.className = "share-pop";
  pop.setAttribute("role", "tooltip");

  share.appendChild(label);
  share.appendChild(actions);
  share.appendChild(pop);

  var nav = host.querySelector(".article-nav");
  if (nav) {
    host.insertBefore(share, nav);
  } else {
    host.appendChild(share);
  }

  function closePop() {
    share.classList.remove("is-pop-open");
  }

  function openPop(text) {
    pop.textContent = text;
    share.classList.add("is-pop-open");
  }

  wechatBtn.addEventListener("click", function () {
    openPop(inWeChat ? "点右上角「···」→ 分享给朋友" : "复制链接，粘贴到微信发给好友或群聊");
  });

  momentsBtn.addEventListener("click", function () {
    openPop(inWeChat ? "点右上角「···」→ 分享到朋友圈" : "朋友圈请在手机微信中打开本页后分享");
  });

  function flashDone() {
    copyBtn.textContent = "已复制";
    copyBtn.classList.add("is-done");
    window.setTimeout(function () {
      copyBtn.textContent = "复制链接";
      copyBtn.classList.remove("is-done");
    }, 1800);
  }

  copyBtn.addEventListener("click", function () {
    closePop();

    function fallbackCopy() {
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
      flashDone();
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(flashDone, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });

  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      closePop();
      navigator.share({ title: title, url: url })["catch"](function () {});
    });
  }

  document.addEventListener("click", function (event) {
    if (share.classList.contains("is-pop-open") && !share.contains(event.target)) {
      closePop();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closePop();
  });
})();
