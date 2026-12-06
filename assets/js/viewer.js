(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var seriesKey = params.get("series") || "selected";
  var series = (window.PHOTO_SERIES || {})[seriesKey];

  var titleEl = document.getElementById("viewer-title");
  var countEl = document.getElementById("viewer-count");
  var imageEl = document.getElementById("viewer-image");
  var captionEl = document.getElementById("viewer-caption");
  var figureEl = document.querySelector(".viewer-figure");
  var stageEl = document.getElementById("viewer-stage");
  var emptyEl = document.getElementById("viewer-empty");
  var emptyTextEl = document.getElementById("viewer-empty-text");
  var progressEl = document.getElementById("viewer-progress-bar");
  var prevBtn = document.getElementById("prev");
  var nextBtn = document.getElementById("next");
  var arrows = [prevBtn, nextBtn];

  if (!series) {
    showEmpty("没有找到这个系列。");
    return;
  }

  document.title = series.title + " — 小小的摄影";
  titleEl.textContent = series.title;

  if (!series.photos || !series.photos.length) {
    showEmpty(series.title + "的照片还在整理中，先把位置留在这里。");
    return;
  }

  var photos = series.photos;
  var index = 0;
  var wheelLocked = false;
  var touchStartX = 0;
  var touchStartY = 0;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function render() {
    var photo = photos[index];
    imageEl.src = photo.src;
    imageEl.alt = photo.alt || photo.caption || "";
    captionEl.textContent = photo.caption || "";
    countEl.textContent = pad(index + 1) + " / " + pad(photos.length);
    progressEl.style.width = ((index + 1) / photos.length) * 100 + "%";

    [index - 1, index + 1].forEach(function (i) {
      if (photos[i]) {
        var preload = new Image();
        preload.src = photos[i].src;
      }
    });
  }

  function go(delta) {
    index = (index + delta + photos.length) % photos.length;
    render();
  }

  function showEmpty(message) {
    titleEl.textContent = series ? series.title : "观看";
    countEl.textContent = "";
    figureEl.hidden = true;
    arrows.forEach(function (button) {
      button.hidden = true;
    });
    emptyEl.hidden = false;
    emptyTextEl.textContent = message;
    progressEl.style.width = "0%";
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === " ") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "Escape") {
      window.location.href = "photography.html";
    } else if (event.key === "Home") {
      index = 0;
      render();
    } else if (event.key === "End") {
      index = photos.length - 1;
      render();
    }
  });

  window.addEventListener(
    "wheel",
    function (event) {
      event.preventDefault();
      if (wheelLocked || Math.abs(event.deltaY) < 18) {
        return;
      }
      wheelLocked = true;
      go(event.deltaY > 0 ? 1 : -1);
      window.setTimeout(function () {
        wheelLocked = false;
      }, 520);
    },
    { passive: false }
  );

  window.addEventListener(
    "touchstart",
    function (event) {
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchend",
    function (event) {
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        go(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  prevBtn.addEventListener("click", function () {
    go(-1);
  });

  nextBtn.addEventListener("click", function () {
    go(1);
  });

  stageEl.focus();
  render();
})();
