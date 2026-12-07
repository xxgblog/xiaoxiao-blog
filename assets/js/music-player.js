// 听觉地图 — 背景音乐播放器
(function () {
  "use strict";

  var audio = document.getElementById("bgm");
  var bar = document.getElementById("bgm-player");
  if (!audio || !bar) return;

  var button = bar.querySelector(".bgm-toggle");
  if (!button) return;

  var STORAGE_KEY = "xxdblog-bgm-paused";
  var VOLUME = 0.28;
  var fadeTimer = null;
  var armed = false;
  var attempting = false;
  var gestures = ["pointerdown", "keydown", "touchstart", "scroll"];

  function setState(playing) {
    bar.classList.toggle("is-playing", playing);
    button.setAttribute("aria-pressed", playing ? "true" : "false");
    button.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
  }

  function fadeTo(target, step) {
    window.clearInterval(fadeTimer);
    fadeTimer = window.setInterval(function () {
      var diff = target - audio.volume;
      if (Math.abs(diff) <= step) {
        audio.volume = target;
        window.clearInterval(fadeTimer);
        return;
      }
      audio.volume = Math.min(1, Math.max(0, audio.volume + (diff > 0 ? step : -step)));
    }, 60);
  }

  function onGesture() {
    attemptPlay();
  }

  function arm() {
    if (armed) return;
    armed = true;
    gestures.forEach(function (name) {
      window.addEventListener(name, onGesture, { passive: true });
    });
  }

  function disarm() {
    if (!armed) return;
    armed = false;
    gestures.forEach(function (name) {
      window.removeEventListener(name, onGesture);
    });
  }

  function attemptPlay() {
    if (attempting) return;
    attempting = true;
    audio.volume = 0;

    var promise = audio.play();
    if (!promise || !promise.then) {
      attempting = false;
      disarm();
      setState(true);
      audio.volume = VOLUME;
      return;
    }

    promise
      .then(function () {
        attempting = false;
        disarm();
        setState(true);
        fadeTo(VOLUME, 0.02);
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (error) {}
      })
      .catch(function () {
        attempting = false;
        setState(false);
        arm();
      });
  }

  function pause() {
    audio.pause();
    setState(false);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch (error) {}
  }

  button.addEventListener("click", function () {
    if (audio.paused) {
      attemptPlay();
    } else {
      pause();
    }
  });

  audio.addEventListener("error", function () {
    bar.hidden = true;
  });

  var pausedBefore = false;
  try {
    pausedBefore = localStorage.getItem(STORAGE_KEY) === "1";
  } catch (error) {}

  if (pausedBefore) {
    setState(false);
    return;
  }

  if (audio.readyState >= 2) {
    attemptPlay();
  } else {
    audio.addEventListener("canplay", attemptPlay, { once: true });
    arm();
  }
})();
