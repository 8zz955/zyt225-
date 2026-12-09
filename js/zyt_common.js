/* ============================================================
   文件名: zyt_common.js
   说明: 芒果TV移动端网站 - 公共脚本（TabBar渲染/图标/存储/统一请求/工具函数）
   作者: zyt  学号: XXXXXXXX
   时间: 2026-12-05
   ============================================================ */

/* ---------- 内联 SVG 图标（本地资源，不使用CDN） ---------- */
var ZYT_ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>',
  drama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/></svg>',
  vip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7l4 4 5-6 5 6 4-4-1.5 12h-15z"/><path d="M9 13h6"/></svg>',
  mall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 12a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z"/><path d="M9 10V6a3 3 0 016 0v4"/></svg>',
  mine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="5.5" r="2.5"/><circle cx="17" cy="18.5" r="2.5"/><path d="M8.3 10.8l6.4-3.9M8.3 13.2l6.4 3.9"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  collect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 9.7l5.4-.8z"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>'
};

/* ---------- 底部导航渲染 ---------- */
/**
 * 渲染底部 TabBar
 * @param {string} activeKey 当前高亮项: home | drama | vip | mall | mine
 * @param {boolean} dark 是否使用深色主题（会员页）
 * @param {object} theme 可选主题定制 { accent: 选中强调色, bg: 底色, text: 未选中文字色 }
 *                       仅影响传入该参数的页面；不传时各页面保持默认（浅色橙选/深色橙选）效果
 */
/* TabBar 图标双色化：由 iconfont 符号生成"主体层(_f)+白色层(_d)"。
   白色层按符号内路径顺序智能定位：白体在前(描线风格)则白层垫底，白细节在后(实心风格)则白层盖顶 */
(function () {
  var RAW = window._iconfont_svg_string_5258064 || "";
  if (!RAW) return;
  var stripFills = function (s) { return s.replace(/\sfill="[^"]*"/g, ""); };
  var isWhite = function (p) { return /fill="#[fF][0-9a-fA-F]{5}"/.test(p); };
  var out = "";
  window.ZYT_ICON_CUT_TOP = {};
  RAW.replace(/<symbol[^>]*id="([^"]+)"[^>]*viewBox="([^"]+)"(.*?)<\/symbol>/g, function (m, id, vb, body) {
    /* 用 replace 保留 <g transform> 归一化包装与路径原始顺序 */
    var bodyOnly = body.replace(/<path[^>]*\/?>/g, function (p) { return isWhite(p) ? "" : p; });
    var detailBody = body.replace(/<path[^>]*\/?>/g, function (p) { return isWhite(p) ? p : ""; });
    var paths = body.match(/<path[^>]*\/?>/g) || [];
    var firstWhite = -1, firstNon = -1;
    for (var i = 0; i < paths.length; i++) {
      if (isWhite(paths[i])) { if (firstWhite < 0) firstWhite = i; }
      else if (firstNon < 0) firstNon = i;
    }
    window.ZYT_ICON_CUT_TOP[id] = firstWhite >= 0 && firstNon >= 0 && firstWhite > firstNon;
    out += '<symbol id="' + id + '_f" viewBox="' + vb + '">' + stripFills(bodyOnly) + "</symbol>";
    if (detailBody.indexOf("<path") >= 0)
      out += '<symbol id="' + id + '_d" viewBox="' + vb + '">' + stripFills(detailBody) + "</symbol>";
    return m;
  });
  if (out) {
    var box = document.createElement("div");
    box.style.display = "none";
    box.innerHTML = "<svg>" + out + "</svg>";
    document.body.appendChild(box);
  }
})();

function zytRenderTabbar(activeKey, dark, theme) {
  /* 底部五图标：iconfont Symbol 引用（加载 font_5258064_syhimd27dy/iconfont.js 内嵌符号，全本地） */
  var tabs = [
    { key: "home",  name: "首页", href: "index.html",   sym: "icon-a-shouyetubiao-baidihuisemiaobianban" },
    { key: "drama", name: "短剧", href: "list.html",    sym: "icon-duanjutubiao" },
    { key: "vip",   name: "会员", href: "vip.html",     sym: "icon-huiyuantubiao" },
    { key: "mall",  name: "周边", href: "mall.html",    sym: "icon-zhoubiantubiao" },
    { key: "mine",  name: "我的", href: "profile.html", sym: "icon-a-wodetubiao-yuandianxiuzheng" }
  ];
  var el = document.getElementById("zytTabbar");
  if (!el) return;
  el.className = "zyt_tabbar" + (dark ? " zyt_tabbar_dark" : "");
  /* 选中态图标/文字为橙→红渐变（参考app原样），渐变 defs 只注入一次 */
  if (!document.getElementById("zytTabGrad")) {
    document.body.insertAdjacentHTML("beforeend",
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<linearGradient id="zytTabGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ff8f2a"/><stop offset="1" stop-color="#f8420f"/>' +
      "</linearGradient>" +
      /* 短剧选中态专用横向渐变（参考截图采样：左橙 #ff8422 → 右珊瑚红 #fa6145），userSpace保证耳朵与机身同源无接缝 */
      '<linearGradient id="zytDramaGrad" gradientUnits="userSpaceOnUse" x1="1.85" y1="0" x2="22.15" y2="0">' +
      '<stop offset="0" stop-color="#ff8422"/><stop offset="1" stop-color="#fa6145"/>' +
      "</linearGradient></defs></svg>");
  }
  el.innerHTML = tabs.map(function (t) {
    /* 会员tab为凸出导航栏的圆形活动气泡（参考app原样），其余tab用iconfont图标 */
    var icon;
    if (t.key === "vip") {
      var act = t.key === activeKey;
      var ribbon = act ? "" : '<i class="zyt_vip_ribbon">大结局观剧礼</i>';
      /* 非会员页：使用照片裁出的蓝底撕纸徽章（已含"此处通往繁星"手写文字）；会员页选中态保持原图不变 */
      var inner = act
        ? '<img src="images/zyt_vip_event.jpg" alt="会员中心">'
        : '<img src="images/zyt_vip_bubble.png" alt="会员活动">';
      icon = '<span class="zyt_vip_bubble">' + inner + ribbon + "</span>";
    } else if (t.key === "drama" && t.key === activeKey) {
      /* 短剧选中态：按参考截图1:1手绘——近似正方形大圆角机身(65:65) + 两只向外撇14°的圆耳 + 白色粗体右倾斜7 */
      icon = '<svg class="zyt_icon_svg" viewBox="0 0 24 24" aria-hidden="true">' +
        '<ellipse cx="7.9" cy="4.62" rx="1.65" ry="2.7" fill="url(#zytDramaGrad)" transform="rotate(-14 7.9 4.62)"/>' +
        '<ellipse cx="16.1" cy="4.62" rx="1.65" ry="2.7" fill="url(#zytDramaGrad)" transform="rotate(14 16.1 4.62)"/>' +
        '<rect x="1.85" y="4.5" width="20.3" height="17.5" rx="4.8" fill="url(#zytDramaGrad)"/>' +
        '<path d="M9.05 11.95L14.95 11.1C13.5 12.2 12.5 13.6 12 15.9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        "</svg>";
    } else if (t.key === "mine" && t.key === activeKey) {
      /* 我的选中态：参考app为芒果头形（圆身+右上尖角斜边）横向渐变实心+两只白色竖椭圆眼（眼睛略偏左，手绘路径） */
      icon = '<svg class="zyt_icon_svg" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path fill="url(#zytDramaGrad)" d="M15.6 2.6C12.8 2.2 8.6 2.5 5.9 4 3.4 5.6 2 8.4 2 11.4c0 5.9 4.4 10.4 10 10.4s10-4.3 10-10.4c0-1.5-.4-2.8-1.3-4L15.6 2.6z"/>' +
        '<rect x="5.8" y="8.6" width="2.3" height="4.5" rx="1.15" fill="#fff"/>' +
        '<rect x="12.4" y="8.6" width="2.4" height="4.5" rx="1.2" fill="#fff"/>' +
        "</svg>";
    } else {
      /* 白层位置：细节在后的图标白层盖顶，白体在前的图标白层垫底 */
      var cut = '<use class="zyt_use_cut" xlink:href="#' + t.sym + '_d"></use>';
      var body = '<use class="zyt_use_body" xlink:href="#' + t.sym + '_f"></use>';
      var inner = window.ZYT_ICON_CUT_TOP && window.ZYT_ICON_CUT_TOP[t.sym] ? body + cut : cut + body;
      icon = '<svg class="zyt_icon_svg" aria-hidden="true">' + inner + "</svg>";
    }
    return '<a href="' + t.href + '" class="' + (t.key === activeKey ? "zyt_active" : "") + '">' +
      icon + "<span>" + t.name + "</span></a>";
  }).join("");
  /* 可选主题覆盖：传入 theme 时用行内样式定制强调色/底色/文字色，不影响其他页面默认样式 */
  if (dark && theme) zytApplyTabbarTheme(el, theme);
}

/* 深色 TabBar 可选主题覆盖（选中强调色/底色/未选中文字色）：只对传入 theme 的调用生效 */
function zytApplyTabbarTheme(el, theme) {
  var links = el.querySelectorAll("a"), i, svg;
  if (theme.bg) {
    el.style.background = theme.bg;
    var cuts = el.querySelectorAll("use.zyt_use_cut");
    for (i = 0; i < cuts.length; i++) cuts[i].style.fill = theme.bg;
  }
  for (i = 0; i < links.length; i++) {
    if (links[i].classList.contains("zyt_active")) continue;
    if (theme.text) {
      links[i].style.color = theme.text;
      svg = links[i].querySelector(".zyt_icon_svg");
      if (svg) svg.style.color = theme.text;
    }
  }
  var act = el.querySelector("a.zyt_active");
  if (act && theme.accent) {
    act.style.color = theme.accent;
    svg = act.querySelector(".zyt_icon_svg");
    if (svg) svg.style.color = theme.accent;
  }
}

/* ---------- URL / 存储 / 工具 ---------- */
/** 读取 URL 查询参数 */
function zytQueryString(name) {
  var m = new RegExp("(^|&)" + name + "=([^&]*)(&|$)").exec(location.search.substring(1));
  return m ? decodeURIComponent(m[2]) : null;
}

/** localStorage 封装（token / 用户 / 历史 / 搜索历史 / 收藏） */
function zytSetStorage(key, val) { localStorage.setItem("zyt_" + key, JSON.stringify(val)); }
function zytGetStorage(key, def) {
  try {
    var v = localStorage.getItem("zyt_" + key);
    return v === null ? def : JSON.parse(v);
  } catch (e) { return def; }
}

/* ---------- 统一接口请求 ---------- */
/**
 * 统一请求后端 /api/* 接口（同源 fetch）
 * - 自动携带 Authorization: Bearer token（localStorage zyt_token）
 * - JSON 请求体，解析统一响应 {code, message, data}
 * - code===401 清除登录态并跳登录页；code!==0 抛错（Error.message 为接口 message）
 * @param {string} url 接口地址（可带查询参数）
 * @param {object} opts 可选 {method, body}，body 为对象时自动 JSON 序列化
 * @returns {Promise} resolve 接口 data 字段
 */
/* API 基地址：本页由 8225 服务提供时用相对路径；编辑器预览/file:// 等其他源自动回退 8225 后端 */
var zytApiBase = location.port === "8225" ? "" : "http://127.0.0.1:8225";

function zytRequest(url, opts) {
  opts = opts || {};
  var headers = { "Content-Type": "application/json" };
  var user = zytGetStorage("token", null);
  if (user && user.token) headers["Authorization"] = "Bearer " + user.token;
  var init = { method: opts.method || "GET", headers: headers };
  if (opts.body !== undefined && opts.body !== null) init.body = JSON.stringify(opts.body);
  return fetch(zytApiBase + url, init).then(function (res) {
    return res.json().catch(function () { return null; }).then(function (json) {
      var code = json ? json.code : (res.status === 401 ? 401 : -1);
      if (code === 401) {
        localStorage.removeItem("zyt_token");
        location.href = "login.html";
        throw new Error("登录已失效，请重新登录");
      }
      if (code !== 0) throw new Error((json && json.message) || "请求失败，请稍后重试");
      return json.data;
    });
  });
}

/** 当前登录用户 { token, username, nickname, is_admin } 或 null（登录成功后由登录页写入） */
function zytCurrentUser() { return zytGetStorage("token", null); }

/** 校验是否已登录，未登录跳转登录页并返回 false */
function zytRequireLogin(redirectBack) {
  if (zytCurrentUser()) return true;
  location.href = "login.html" + (redirectBack ? "?back=" + encodeURIComponent(location.pathname.split("/").pop()) : "");
  return false;
}

/** 退出登录 */
function zytLogout() {
  localStorage.removeItem("zyt_token");
  location.href = "login.html";
}

/** 追加一条观看历史 {id, title, cover, time}，已登录时异步上报后端（失败静默） */
function zytAddHistory(video) {
  var list = zytGetStorage("history", []);
  list = list.filter(function (v) { return v.id !== video.id; });
  list.unshift({ id: video.id, title: video.title, cover: video.cover, time: Date.now() });
  if (list.length > 30) list.length = 30;
  zytSetStorage("history", list);
  var user = zytCurrentUser();
  if (user && user.token) {
    zytRequest("/api/user/history", { method: "POST", body: { video_id: video.id } })
      .catch(function () { /* 上报失败静默 */ });
  }
}

/** 把接口返回的收藏列表映射缓存进 localStorage（供播放页收藏态读取） */
function zytCacheFavorites(list) {
  zytSetStorage("favorites", (list || []).map(function (f) {
    return {
      id: f.video_id !== undefined ? f.video_id : f.id,
      title: f.title,
      cover: f.cover,
      time: f.created_at || Date.now()
    };
  }));
}

/** 切换收藏状态：已登录调 POST/DELETE /api/user/favorites 并返回最新 list（Promise）；未登录仅提示不跳转 */
function zytToggleFavorite(video) {
  var user = zytCurrentUser();
  if (!(user && user.token)) {
    zytToast("请先登录");
    return Promise.resolve(null);
  }
  var cached = zytGetStorage("favorites", []);
  var exists = cached.some(function (v) { return Number(v.id) === Number(video.id); });
  var req = exists
    ? zytRequest("/api/user/favorites?video_id=" + video.id, { method: "DELETE" })
    : zytRequest("/api/user/favorites", { method: "POST", body: { video_id: video.id } });
  return req.then(function (data) {
    var list = (data && data.list) || [];
    zytCacheFavorites(list);
    return list;
  });
}

/** 消息提示 */
function zytToast(msg) {
  var t = document.createElement("div");
  t.className = "zyt_toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, 1600);
}

/** 顶部返回按钮渲染 */
function zytRenderBackHeader(title, dark) {
  document.write(
    '<header class="zyt_header' + (dark ? " zyt_header_dark" : "") + '">' +
    '<button class="zyt_search_btn" onclick="zytGoBack()" aria-label="返回">' + ZYT_ICONS.back + "</button>" +
    '<span style="font-size:16px;font-weight:700;' + (dark ? "color:#f5e6c8" : "") + '">' + title + "</span></header>"
  );
}

function zytGoBack() {
  if (history.length > 1) history.back();
  else location.href = "index.html";
}
