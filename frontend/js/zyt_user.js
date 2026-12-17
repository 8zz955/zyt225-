/* ============================================================
   文件名: zyt_user.js
   说明: 芒果TV移动端网站 - 用户中心脚本（密码哈希/图形验证码/登录/注册/个人中心，账号数据走 /api/user/* 接口）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

/* ---------- 密码哈希（存与取统一调用 zytHash，保证一致） ---------- */
// 自定义简单哈希（crypto.subtle 不可用/异常时的回退方案）
function zytFallbackHash(str) {
  var h1 = 5381, h2 = 52711;
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) >>> 0;
    h2 = ((h2 << 7) + h2 + c * 31) >>> 0;
  }
  return ("0000000" + h1.toString(16)).slice(-8) + ("0000000" + h2.toString(16)).slice(-8);
}

// 密码哈希：优先 crypto.subtle SHA-256，异常时回退自定义简单哈希
function zytHash(str) {
  return new Promise(function (resolve) {
    try {
      if (window.crypto && window.crypto.subtle && typeof TextEncoder === "function") {
        window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
          var arr = new Uint8Array(buf), hex = "";
          for (var i = 0; i < arr.length; i++) hex += ("0" + arr[i].toString(16)).slice(-2);
          resolve(hex);
        }).catch(function () { resolve(zytFallbackHash(str)); });
      } else {
        resolve(zytFallbackHash(str));
      }
    } catch (e) {
      resolve(zytFallbackHash(str));
    }
  });
}

/* ---------- 通用小组件 ---------- */
// 显示/隐藏密码输入框内容
function zytTogglePwd(inputId, btnId) {
  var input = document.getElementById(inputId), btn = document.getElementById(btnId);
  var show = input.type === "password";
  input.type = show ? "text" : "password";
  btn.textContent = show ? "隐藏" : "显示";
}
// 校验失败时输入框抖动
function zytShakeInput(el) {
  el.classList.remove("zyt_shake");
  void el.offsetWidth; /* 强制重绘以便重复播放动画 */
  el.classList.add("zyt_shake");
  setTimeout(function () { el.classList.remove("zyt_shake"); }, 450);
}
// 验证码用随机颜色（min~max 亮度区间）
function zytRandColor(min, max) {
  var r = min + Math.floor(Math.random() * (max - min));
  var g = min + Math.floor(Math.random() * (max - min));
  var b = min + Math.floor(Math.random() * (max - min));
  return "rgb(" + r + "," + g + "," + b + ")";
}
/* ---------- 图形验证码 ---------- */
var zytCaptchaCode = ""; // 当前验证码答案
// 验证码字符池（排除易混淆的 0 O o 1 i I l）
var zytCaptchaChars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// 绘制4位图形验证码：随机字符、随机旋转颜色、干扰线与噪点
function zytDrawCaptcha(canvas) {
  var code = "";
  for (var i = 0; i < 4; i++) code += zytCaptchaChars.charAt(Math.floor(Math.random() * zytCaptchaChars.length));
  zytCaptchaCode = code;
  var ctx = canvas.getContext("2d");
  var w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = zytRandColor(235, 252); /* 浅色背景 */
  ctx.fillRect(0, 0, w, h);
  for (var j = 0; j < 4; j++) { /* 干扰线 */
    ctx.strokeStyle = zytRandColor(130, 210);
    ctx.lineWidth = 1 + Math.random();
    ctx.beginPath();
    ctx.moveTo(Math.random() * w, Math.random() * h);
    ctx.lineTo(Math.random() * w, Math.random() * h);
    ctx.stroke();
  }
  for (var k = 0; k < 18; k++) { /* 噪点 */
    ctx.fillStyle = zytRandColor(110, 210);
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (var n = 0; n < code.length; n++) { /* 4位字符，随机大小/颜色/旋转 */
    ctx.save();
    ctx.font = "bold " + (21 + Math.floor(Math.random() * 6)) + "px Arial";
    ctx.fillStyle = zytRandColor(10, 110);
    ctx.translate((w / 4) * n + w / 8, h / 2);
    ctx.rotate((Math.random() - 0.5) * 0.6);
    ctx.fillText(code.charAt(n), 0, 0);
    ctx.restore();
  }
}
// 点击刷新验证码
function zytRefreshCaptcha() {
  zytDrawCaptcha(document.getElementById("zytCaptchaCanvas"));
}

/* ---------- 登录页 ---------- */
// 登录字段校验：idx 1用户名 2密码 3验证码；live 为输入实时校验
function zytCheckLoginField(idx, live) {
  var nameEl = document.getElementById("zytLoginName");
  var pwdEl = document.getElementById("zytLoginPwd");
  var capEl = document.getElementById("zytCaptchaInput");
  var el = idx === 1 ? nameEl : (idx === 2 ? pwdEl : capEl);
  var msg = "";
  if (idx === 1) {
    if (!nameEl.value.trim()) msg = "请输入手机号 / 用户名";
  } else if (idx === 2) {
    if (pwdEl.value.length < 6) msg = "密码不能少于6位";
  } else {
    var c = capEl.value.trim().toLowerCase(); /* 校验不区分大小写 */
    if (!c) msg = "请输入验证码";
    else if (live && c.length < 4) msg = "";
    else if (c !== zytCaptchaCode.toLowerCase()) msg = "验证码错误";
  }
  document.getElementById("zytLoginError").textContent = msg;
  if (msg) el.classList.add("zyt_input_error"); else el.classList.remove("zyt_input_error");
  return !msg;
}

// 登录：三层校验（用户名非空→密码≥6→验证码正确）后调 POST /api/user/login，成功写入 zyt_token
function zytDoLogin() {
  var nameEl = document.getElementById("zytLoginName");
  var pwdEl = document.getElementById("zytLoginPwd");
  var capEl = document.getElementById("zytCaptchaInput");
  if (!zytCheckLoginField(1, false)) { zytShakeInput(nameEl); return; }
  if (!zytCheckLoginField(2, false)) { zytShakeInput(pwdEl); return; }
  if (!zytCheckLoginField(3, false)) { zytShakeInput(capEl); zytRefreshCaptcha(); return; }
  var username = nameEl.value.trim();
  zytHash(pwdEl.value).then(function (hash) {
    zytRequest("/api/user/login", { method: "POST", body: { username: username, password: hash } })
      .then(function (data) {
        zytSetStorage("token", {
          token: data.token,
          username: data.user.username,
          nickname: data.user.nickname,
          is_admin: data.user.is_admin
        });
        zytToast("登录成功");
        setTimeout(function () {
          location.href = zytQueryString("back") || "index.html";
        }, 300);
      })
      .catch(function (err) {
        zytToast(err.message || "登录失败，请稍后重试");
        zytRefreshCaptcha();
      });
  });
}

// 登录页初始化：注入图标、绘制验证码、绑定实时校验
function zytInitLogin() {
  document.getElementById("zytBrandBack").innerHTML = ZYT_ICONS.back;
  var others = document.querySelectorAll(".zyt_other_icon");
  var arr = [ZYT_ICONS.home, ZYT_ICONS.mall, ZYT_ICONS.vip];
  for (var i = 0; i < others.length; i++) others[i].innerHTML = arr[i] || "";
  zytRefreshCaptcha();
  document.getElementById("zytLoginName").addEventListener("input", function () { zytCheckLoginField(1, true); });
  document.getElementById("zytLoginPwd").addEventListener("input", function () { zytCheckLoginField(2, true); });
  document.getElementById("zytCaptchaInput").addEventListener("input", function () { zytCheckLoginField(3, true); });
}

/* ---------- 注册页 ---------- */
// 写入注册字段错误并标记输入框错误样式
function zytSetRegError(errId, inputId, msg) {
  document.getElementById(errId).textContent = msg;
  var input = document.getElementById(inputId);
  if (msg) input.classList.add("zyt_input_error");
  else input.classList.remove("zyt_input_error");
}
// 用户名：3~16位字母数字下划线
function zytCheckRegName() {
  var v = document.getElementById("zytRegName").value.trim();
  var ok = /^\w{3,16}$/.test(v);
  zytSetRegError("zytRegNameErr", "zytRegName", ok ? "" : "用户名为3~16位字母、数字或下划线");
  return ok;
}
// 昵称：1~12字
function zytCheckRegNick() {
  var v = document.getElementById("zytRegNick").value.trim();
  var ok = v.length >= 1 && v.length <= 12;
  zytSetRegError("zytRegNickErr", "zytRegNick", ok ? "" : "昵称为1~12个字");
  return ok;
}
// 密码：6~18位且同时包含字母和数字
function zytCheckRegPwd() {
  var v = document.getElementById("zytRegPwd").value;
  var ok = v.length >= 6 && v.length <= 18 && /[a-zA-Z]/.test(v) && /\d/.test(v);
  zytSetRegError("zytRegPwdErr", "zytRegPwd", ok ? "" : "密码需6~18位，且同时包含字母和数字");
  return ok;
}
// 确认密码：与密码一致
function zytCheckRegPwd2() {
  var v = document.getElementById("zytRegPwd2").value;
  var ok = v !== "" && v === document.getElementById("zytRegPwd").value;
  zytSetRegError("zytRegPwd2Err", "zytRegPwd2", ok ? "" : "两次输入的密码不一致");
  return ok;
}
// 提交注册：全部校验通过后调 POST /api/user/register（密码为 zytHash 结果），成功跳登录页
function zytDoRegister() {
  var okName = zytCheckRegName(), okNick = zytCheckRegNick(), okPwd = zytCheckRegPwd(), okPwd2 = zytCheckRegPwd2();
  if (!(okName && okNick && okPwd && okPwd2)) return;
  var username = document.getElementById("zytRegName").value.trim();
  var nickname = document.getElementById("zytRegNick").value.trim();
  zytHash(document.getElementById("zytRegPwd").value).then(function (hash) {
    zytRequest("/api/user/register", { method: "POST", body: { username: username, password: hash, nickname: nickname } })
      .then(function () {
        zytToast("注册成功，请登录");
        setTimeout(function () { location.href = "login.html"; }, 300);
      })
      .catch(function (err) {
        var msg = err.message || "注册失败，请稍后重试";
        if (msg.indexOf("已存在") > -1 || msg.indexOf("已被注册") > -1 || msg.indexOf("占用") > -1) {
          /* 用户名冲突显示到用户名错误位并标记输入框 */
          zytSetRegError("zytRegNameErr", "zytRegName", msg);
        }
        zytToast(msg);
      });
  });
}
// 注册页初始化：注入返回图标、绑定失焦校验
function zytInitRegister() {
  document.getElementById("zytBrandBack").innerHTML = ZYT_ICONS.back;
  document.getElementById("zytRegName").addEventListener("blur", zytCheckRegName);
  document.getElementById("zytRegNick").addEventListener("blur", zytCheckRegNick);
  document.getElementById("zytRegPwd").addEventListener("blur", zytCheckRegPwd);
  document.getElementById("zytRegPwd2").addEventListener("blur", zytCheckRegPwd2);
}

/* ---------- 个人中心「我的」（1:1还原视频版式） ---------- */
// banner 轮播：三张本地运营图淡入淡出循环
var zytMineBannerIdx = 0, zytMineBannerTimer = null;
function zytMineNextBanner() {
  var imgs = document.querySelectorAll(".zyt_m_banner_img");
  if (imgs.length < 2) return;
  imgs[zytMineBannerIdx].classList.remove("on");
  zytMineBannerIdx = (zytMineBannerIdx + 1) % imgs.length;
  imgs[zytMineBannerIdx].classList.add("on");
}
// 顶栏滚动后加白底（还原视频中固定顶栏效果）
function zytMineBindTopbar() {
  var bar = document.getElementById("zyt_m_topbar");
  window.addEventListener("scroll", function () {
    bar.classList.toggle("zyt_m_topbar_solid", window.scrollY > 60);
  });
}
// 个人中心初始化：登录校验、昵称（取登录态缓存）、成长值进度条、banner轮播、TabBar
function zytInitProfile() {
  if (!zytRequireLogin(true)) return;
  var token = zytCurrentUser();
  var nick = (token && (token.nickname || token.username)) || "--";
  document.getElementById("zytNick").textContent = nick;
  document.getElementById("zyt_m_barfill").style.width = Math.round(6380 / 11400 * 100) + "%";
  zytMineBindTopbar();
  zytMineBannerTimer = setInterval(zytMineNextBanner, 3000);
  zytRenderTabbar("mine");
}

/* ---------- 按页面特征元素自动初始化 ---------- */
document.addEventListener("DOMContentLoaded", function () {
  if (document.getElementById("zytLoginForm")) zytInitLogin();
  else if (document.getElementById("zytRegForm")) zytInitRegister();
  else if (document.getElementById("zytProfilePage")) zytInitProfile();
});
