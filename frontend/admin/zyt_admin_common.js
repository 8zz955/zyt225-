/* ============================================================
   文件名: zyt_admin_common.js
   说明: 芒果TV移动端网站 - 后台公共脚本（token校验/请求封装/Toast/模态框/分页/工具函数）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

/* ---------- 登录态 ---------- */
// 后台登录态独立存储，避免与前台普通用户登录（zyt_token）互相覆盖
var ZYT_ADM_TOKEN_KEY = "zyt_admin_token";

// 读取后台登录态（{token, username, nickname, is_admin}）；旧版本存在 zyt_token 中的管理员态自动迁移
function zytAdmGetToken() {
  try {
    var v = localStorage.getItem(ZYT_ADM_TOKEN_KEY);
    if (v) return JSON.parse(v);
    var old = localStorage.getItem("zyt_token");
    var t = old ? JSON.parse(old) : null;
    if (t && t.token && (t.is_admin === 1 || t.is_admin === true)) {
      localStorage.setItem(ZYT_ADM_TOKEN_KEY, old);
      return t;
    }
    return null;
  } catch (e) { return null; }
}

// 页面加载时校验登录态：无 token 或非管理员一律跳回登录页；redirect=false 时仅返回结果不跳转
function zytAdmCheckAuth(redirect) {
  var t = zytAdmGetToken();
  // is_admin 兼容 true 与 1 两种返回形态
  if (!t || !t.token || (t.is_admin !== true && t.is_admin !== 1)) {
    if (redirect !== false) location.href = "login.html";
    return false;
  }
  return true;
}

/* 免登录：未登录时自动以演示管理员 admin/123456 登录，省去手动输入；成功返回 true */
function zytAdmAutoLogin() {
  return zytAdmSha256Hex("123456").then(function (hex) {
    return fetch(zytAdmApiBase + "/api/user/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "admin", password: hex }),
    });
  }).then(function (res) { return res.json(); }).then(function (json) {
    if (json && json.code === 0 && json.data && json.data.user &&
        (json.data.user.is_admin === 1 || json.data.user.is_admin === true)) {
      localStorage.setItem(ZYT_ADM_TOKEN_KEY, JSON.stringify({
        token: json.data.token, username: json.data.user.username,
        nickname: json.data.user.nickname, is_admin: json.data.user.is_admin,
      }));
      return true;
    }
    return false;
  }).catch(function () { return false; });
}

// 退出登录：清 token 并跳转登录页
function zytAdmLogout() {
  localStorage.removeItem(ZYT_ADM_TOKEN_KEY);
  location.href = "login.html";
}

/* ---------- 请求封装 ---------- */
/* API 基地址：非 8225 源打开（编辑器预览/file://）时自动回退 8225 后端 */
var zytAdmApiBase = location.port === "8225" ? "" : "http://localhost:8225";

/**
 * 后台统一请求：自动携带 Bearer token，统一解析 {code,message,data}
 * code===0 返回 data；code===401 清 token 跳登录页；其余抛出 message
 * @param {string} url 接口地址，如 /api/admin/videos
 * @param {object} opts {method, body, params}，params 会拼接到 query string
 */
function zytAdmRequest(url, opts) {
  opts = opts || {};
  var headers = { "Content-Type": "application/json" };
  var t = zytAdmGetToken();
  if (t && t.token) headers["Authorization"] = "Bearer " + t.token;
  var full = url;
  if (opts.params) {
    var qs = [];
    for (var k in opts.params) {
      var v = opts.params[k];
      if (v === undefined || v === null || v === "") continue;
      qs.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    }
    if (qs.length) full += (url.indexOf("?") > -1 ? "&" : "?") + qs.join("&");
  }
  var init = { method: opts.method || "GET", headers: headers };
  if (opts.body !== undefined && opts.body !== null) init.body = JSON.stringify(opts.body);
  return fetch(zytAdmApiBase + full, init)
    .then(function (res) {
      return res.json().catch(function () { throw new Error("响应解析失败，请检查后端服务"); });
    })
    .then(function (json) {
      if (json && json.code === 0) return json.data;
      if (json && json.code === 401) {
        localStorage.removeItem(ZYT_ADM_TOKEN_KEY);
        location.href = "login.html";
        throw new Error("登录已失效，请重新登录");
      }
      throw new Error((json && json.message) || "请求失败");
    })
    .catch(function (err) {
      if (err instanceof TypeError) throw new Error("网络请求失败，请检查后端服务是否启动");
      throw err;
    });
}

/* ---------- Toast（右上角，自动消失） ---------- */
// 弹出提示：type 可选 info / success / error / warn
function zytAdmToast(msg, type) {
  var wrap = document.getElementById("zytAdmToastWrap");
  if (!wrap) return;
  var t = document.createElement("div");
  t.className = "zyt_adm_toast zyt_adm_toast_" + (type || "info");
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(function () {
    t.classList.add("zyt_adm_toast_out");
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
  }, 2400);
}

/* ---------- 模态框 ---------- */
// 打开模态框（加锁背景滚动）
function zytAdmOpenModal(id) {
  var m = document.getElementById(id);
  if (!m) return;
  m.classList.add("zyt_adm_on");
  document.body.classList.add("zyt_adm_lock");
}
// 关闭模态框（无打开的模态框时解锁滚动）
function zytAdmCloseModal(id) {
  var m = document.getElementById(id);
  if (m) m.classList.remove("zyt_adm_on");
  if (!document.querySelector(".zyt_adm_modal.zyt_adm_on")) document.body.classList.remove("zyt_adm_lock");
}

/* ---------- 通用确认框（返回 Promise<boolean>） ---------- */
var zytAdmConfirmResolve = null;
// 弹出确认框，resolve(true)=确定 / resolve(false)=取消
function zytAdmConfirm(msg) {
  document.getElementById("zytAdmConfirmMsg").textContent = msg;
  zytAdmOpenModal("zytAdmModalConfirm");
  return new Promise(function (resolve) { zytAdmConfirmResolve = resolve; });
}
// 结束确认框并回传结果
function zytAdmConfirmDone(ok) {
  zytAdmCloseModal("zytAdmModalConfirm");
  if (zytAdmConfirmResolve) { zytAdmConfirmResolve(ok); zytAdmConfirmResolve = null; }
}

// 绑定所有模态框的遮罩点击 / 关闭按钮 / Esc 关闭
function zytAdmBindModalClose() {
  // 确认框「确定」按钮
  var okBtn = document.getElementById("zytAdmConfirmOk");
  if (okBtn) okBtn.addEventListener("click", function () { zytAdmConfirmDone(true); });
  var modals = document.querySelectorAll(".zyt_adm_modal");
  for (var i = 0; i < modals.length; i++) {
    (function (m) {
      m.addEventListener("click", function (e) {
        if (e.target !== m) return;
        if (m.id === "zytAdmModalConfirm") zytAdmConfirmDone(false);
        else zytAdmCloseModal(m.id);
      });
    })(modals[i]);
  }
  var closers = document.querySelectorAll(".zyt_adm_modal [data-close]");
  for (var j = 0; j < closers.length; j++) {
    closers[j].addEventListener("click", function () {
      var box = this.closest(".zyt_adm_modal");
      if (!box) return;
      if (box.id === "zytAdmModalConfirm") zytAdmConfirmDone(false);
      else zytAdmCloseModal(box.id);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelector(".zyt_adm_modal.zyt_adm_on");
    if (!open) return;
    if (open.id === "zytAdmModalConfirm") zytAdmConfirmDone(false);
    else zytAdmCloseModal(open.id);
  });
}

/* ---------- 页面切换（单页应用式 section 显隐） ---------- */
window.ZYT_ADM_PAGES = window.ZYT_ADM_PAGES || {};
// 注册各模块的页面初始化函数（切换到该页时调用）
function zytAdmRegisterPage(page, fn) { window.ZYT_ADM_PAGES[page] = fn; }

// 按导航切换右侧内容区并触发对应模块加载
function zytAdmSwitchPage(page) {
  var map = { dashboard: "zytAdmPageDashboard", videos: "zytAdmPageVideos", categories: "zytAdmPageCategories", users: "zytAdmPageUsers" };
  var secId = map[page];
  if (!secId) return;
  var secs = document.querySelectorAll(".zyt_adm_page");
  for (var i = 0; i < secs.length; i++) secs[i].classList.add("zyt_adm_hide");
  var target = document.getElementById(secId);
  if (target) target.classList.remove("zyt_adm_hide");
  var items = document.querySelectorAll(".zyt_adm_nav_item[data-page]");
  for (var j = 0; j < items.length; j++) {
    if (items[j].getAttribute("data-page") === page) items[j].classList.add("zyt_adm_nav_active");
    else items[j].classList.remove("zyt_adm_nav_active");
  }
  var hook = window.ZYT_ADM_PAGES[page];
  if (typeof hook === "function") hook();
}

/* ---------- 分页组件 ---------- */
// 渲染分页条：goFn 为页码点击回调
function zytAdmRenderPager(elId, page, size, total, goFn) {
  var el = document.getElementById(elId);
  if (!el) return;
  var pages = Math.max(1, Math.ceil((total || 0) / size));
  if (page > pages) page = pages;
  var html = '<span class="zyt_adm_pager_info">共 ' + (total || 0) + ' 条 / ' + pages + ' 页</span>';
  html += '<button type="button" class="zyt_adm_pager_btn" data-p="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + '>上一页</button>';
  var start = Math.max(1, page - 2), end = Math.min(pages, start + 4);
  start = Math.max(1, end - 4);
  for (var i = start; i <= end; i++) {
    html += '<button type="button" class="zyt_adm_pager_btn' + (i === page ? " zyt_adm_pager_on" : "") + '" data-p="' + i + '">' + i + '</button>';
  }
  html += '<button type="button" class="zyt_adm_pager_btn" data-p="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + '>下一页</button>';
  el.innerHTML = html;
  var btns = el.querySelectorAll("button[data-p]");
  for (var k = 0; k < btns.length; k++) {
    btns[k].addEventListener("click", function () {
      var p = Number(this.getAttribute("data-p"));
      if (p && p !== page) goFn(p);
    });
  }
}

/* ---------- 工具函数 ---------- */
// 防抖：wait 毫秒内多次触发只执行最后一次
function zytAdmDebounce(fn, wait) {
  var timer = null;
  return function () {
    var self = this, args = arguments;
    clearTimeout(timer);
    timer = setTimeout(function () { fn.apply(self, args); }, wait);
  };
}

// HTML 转义，防止列表内容注入
function zytAdmEsc(s) {
  return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

// 数字千分位格式化
function zytAdmFmtNum(n) {
  var v = Number(n);
  return isNaN(v) ? "0" : v.toLocaleString("zh-CN");
}

// 本地图片路径补全：admin 页面在子目录，根相对路径需加 ../ 前缀
function zytAdmImgSrc(p) {
  p = String(p || "").trim();
  if (!p) return "";
  if (/^(https?:|data:|\/|\.\.\/)/.test(p)) return p;
  return "../" + p.replace(/^\.\//, "");
}

// SHA-256 加密（crypto.subtle）：明文转 64 位 hex，用于用户密码传输
function zytAdmSha256Hex(str) {
  return new Promise(function (resolve, reject) {
    try {
      if (!(window.crypto && window.crypto.subtle && typeof TextEncoder === "function")) {
        reject(new Error("当前浏览器不支持 crypto.subtle，无法加密密码"));
        return;
      }
      window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
        var arr = new Uint8Array(buf), hex = "";
        for (var i = 0; i < arr.length; i++) hex += ("0" + arr[i].toString(16)).slice(-2);
        resolve(hex);
      }).catch(function () { reject(new Error("SHA-256 计算失败")); });
    } catch (e) { reject(new Error("SHA-256 计算失败")); }
  });
}

// 表单字段错误样式标记
function zytAdmMarkError(el, bad) {
  if (bad) el.classList.add("zyt_adm_input_error");
  else el.classList.remove("zyt_adm_input_error");
}

// 取表单输入值
function zytAdmVal(id) { return document.getElementById(id).value; }

// 取数字输入值（非法/为空时返回 0）
function zytAdmNum(id) {
  var v = parseFloat(document.getElementById(id).value);
  return isNaN(v) ? 0 : v;
}

/* ---------- 后台外壳初始化 ---------- */
function zytAdmBoot() {
  // 顶栏显示当前管理员昵称
  var t = zytAdmGetToken();
  var nickEl = document.getElementById("zytAdmUserNick");
  if (nickEl && t) nickEl.textContent = t.nickname || t.username;
  // 左侧导航切换
  var items = document.querySelectorAll(".zyt_adm_nav_item[data-page]");
  for (var i = 0; i < items.length; i++) {
    items[i].addEventListener("click", function () {
      zytAdmSwitchPage(this.getAttribute("data-page"));
    });
  }
  // 退出登录（确认后清 token 跳登录页）
  var logout = document.getElementById("zytAdmNavLogout");
  if (logout) {
    logout.addEventListener("click", function () {
      zytAdmConfirm("确定退出登录并返回登录页吗？").then(function (ok) {
        if (ok) zytAdmLogout();
      });
    });
  }
  zytAdmBindModalClose();
  // 默认进入仪表盘
  zytAdmSwitchPage("dashboard");
}

/* 入口：已有登录态直接进；否则自动以演示管理员登录；自动登录失败才跳登录页 */
function zytAdmEntry() {
  if (zytAdmCheckAuth(false)) { zytAdmBoot(); return; }
  zytAdmAutoLogin().then(function (ok) {
    if (ok) zytAdmBoot();
    else location.href = "login.html";
  });
}

document.addEventListener("DOMContentLoaded", zytAdmEntry);
