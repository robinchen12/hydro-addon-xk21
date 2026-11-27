/*!
 * 21 天闯关 · 进度适配层（由插件 public/<slug>/ 提供，页面通过 /<slug>/sync.js?v=版本 引入）
 *
 * 页面 app.html 原本把全部进度写在 localStorage 的某一个固定 key 里。
 * 这里只在这一个 key 上包一层读写转发，页面内容与判分逻辑一行都不用改：
 *   - 读：服务器（按登录账号存的存档）有记录就用服务器的 → 换设备/换浏览器进度一致
 *   - 写：照旧写 localStorage 做离线兜底，同时把整份存档防抖回传到服务器
 * 其它 localStorage 键一律原样透传给原生实现，不影响页面上的任何其它行为。
 *
 * 依赖 window.__PG__（由服务端在 <head> 里注入）：
 *   { key: 'localStorage 的进度键', api: '进度接口地址', state: 服务端存档|null }
 *   state 为 null 表示这个账号还没有任何记录（首次进入，此时回落 localStorage）。
 */
(function () {
  'use strict';

  var cfg = window.__PG__;
  if (!cfg || !cfg.key || !cfg.api || !window.Storage) return;

  var KEY = cfg.key;
  var API = cfg.api;
  var rawGet = window.Storage.prototype.getItem;
  var rawSet = window.Storage.prototype.setItem;

  /** 当前存档（内存中那份，服务器与 localStorage 都向它对齐）；null = 服务器还没有记录 */
  var current = (cfg.state && typeof cfg.state === 'object') ? cfg.state : null;

  var timer = null;
  var sending = false;
  var dirty = false;
  var fails = 0;

  /* ---------- 拦截 localStorage 的读写 ---------- */
  window.Storage.prototype.getItem = function (k) {
    if (k === KEY && current !== null) return JSON.stringify(current);
    return rawGet.call(this, k);
  };

  window.Storage.prototype.setItem = function (k, v) {
    if (k === KEY) {
      try { current = JSON.parse(v); } catch (e) { /* 解析失败就保持原值 */ }
      rawSet.call(this, k, v);          // 离线兜底：本地仍然留一份
      schedule();
      return;
    }
    return rawSet.call(this, k, v);
  };

  /* ---------- 回传 ---------- */
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(send, 800);      // 连续答题只发最后一次
    setStatus('saving');
  }

  function retryLater() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(send, Math.min(5000, 500 * Math.pow(2, fails)));
  }

  function send() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (sending) { dirty = true; return; }   // 上一个请求还没回来，等它回来再补发
    sending = true;
    dirty = false;

    var xhr = new XMLHttpRequest();
    xhr.open('POST', API, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      sending = false;
      var ok = false;
      // 必须同时满足“HTTP 2xx”和“响应体里 ok===true”。
      // 只看 status 会被坑：会话失效时接口会 302 到登录页，XHR 自动跟随重定向后
      // 拿到的是登录页的 200，看起来像保存成功了，其实一个字都没存。
      try { ok = xhr.status >= 200 && xhr.status < 300 && JSON.parse(xhr.responseText).ok === true; } catch (e) { ok = false; }
      var expired = xhr.status === 401;
      if (ok) {
        fails = 0;
        setStatus('saved');
      } else {
        fails += 1;
        setStatus(expired ? 'expired' : 'offline');
        if (!expired && fails <= 5) retryLater();
      }
      if (dirty && (ok || (!expired && fails <= 5))) send();
    };
    try {
      xhr.send(JSON.stringify({ state: current || {} }));
    } catch (e) {                        // 例如断网
      sending = false;
      fails += 1;
      setStatus('offline');
      if (fails <= 5) retryLater();
    }
  }

  // 学生答完最后一题立刻关标签页时，用 sendBeacon 把还没发出去的存档补上
  window.addEventListener('pagehide', function () {
    if (!timer || !navigator.sendBeacon) return;
    try {
      navigator.sendBeacon(API, new Blob([JSON.stringify({ state: current || {} })], { type: 'application/json' }));
    } catch (e) { /* 忽略 */ }
  });

  /* ---------- 顶栏同步状态小标 ---------- */
  var TEXT = {
    idle: ['进度已关联账号', '#7c8ba1'],
    saving: ['同步中…', '#7c8ba1'],
    saved: ['已保存到账号', '#16a34a'],
    offline: ['离线，稍后自动重试', '#d97706'],
    expired: ['登录已过期，请重新登录', '#dc2626'],
  };
  var last = 'idle';
  var pill = null;

  function setStatus(s) { last = s; paint(); }

  function paint() {
    if (!pill) {
      var host = document.querySelector('.tb-right');
      if (!host) return;
      pill = document.createElement('span');
      pill.style.cssText = 'font-size:12px;line-height:1;border:1px solid #e2e8f0;'
        + 'background:#fff;border-radius:10px;padding:7px 10px;white-space:nowrap';
      host.insertBefore(pill, host.firstChild);
    }
    var t = TEXT[last] || TEXT.idle;
    pill.textContent = t[0];
    pill.style.color = t[1];
  }

  if (document.readyState === 'loading' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', paint);
  } else {
    paint();
  }
}());
