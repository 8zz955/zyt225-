/* ============================================================
   文件名: zyt_common.js
   说明: 芒果TV移动端网站 - 公共脚本（TabBar渲染/图标/存储/统一请求/工具函数）
   作者: 朱禹同  学号: 24002120225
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

function zytRenderTabbar(activeKey, dark, theme, plainVip) {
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
    if (t.key === "vip" && !plainVip) {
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
 * - GET 请求网络层失败时降级：localStorage 缓存 → 内置静态快照（zytStaticApi），保证页面离线仍有内容
 * @param {string} url 接口地址（可带查询参数）
 * @param {object} opts 可选 {method, body}，body 为对象时自动 JSON 序列化
 * @returns {Promise} resolve 接口 data 字段
 */
/* API 基地址：本页由 8225 服务提供时用相对路径；编辑器预览/file:// 等其他源自动回退 8225 后端 */
var zytApiBase = location.port === "8225" ? "" : "http://localhost:8225";

/* ---------- 接口离线兜底（最后可用数据快照） ----------
   与 backend/zyt.sql 种子数据一致的静态快照，仅在"后端不可达且无缓存"时兜底渲染，
   保证 GitHub Pages 等纯静态部署下页面永远有内容；正常访问时页面数据仍全部来自接口。
   行格式: [id, category_id, title, sub, cover, badge, score, year, area, actors, intro, plays, is_recommend] */
var ZYT_FALLBACK_VIDEOS = [
  [1,  2, "后会友期",            "观看至10-30期 35%",            "images/card_hhyq.jpg",        "正在追", 8.8, 2026, "内地", "许飞,白小纯,海棠",  "芒果TV全新全景式环游竞演综艺，好友结伴出发，在旅途中用歌声记录友情与故事。", 939.5, 1],
  [2,  2, "密室大逃脱8 大神版",  "观看至08-05期 27%",            "images/card_msd.jpg",         "全52期", 8.5, 2026, "内地", "杨幂,邓伦,黄明昊",  "大神版密逃团回归，脑洞与胆量的双重考验，沉浸式密室逃脱闯关综艺。", 632.4, 1],
  [3,  2, "后会友期",            "厉娜坦言超女比赛时曾仰望许飞", "images/card_hhyq2.jpg",       "HOT",    8.8, 2026, "内地", "许飞,白小纯",      "第8期下半程：真心话大冒险环节全面升级，老友重聚名场面不断。", 402.1, 0],
  [4,  3, "古乐风华录",          "把酒谈心 少嬙向央央赤诚告白",  "images/card_gl.jpg",          "至12集", 7.9, 2026, "内地", "李兰迪,陈哲远",    "以国乐为主题的古装传奇剧，少女执笛踏歌而行，重现千年古乐风华。", 358.9, 1],
  [5,  3, "你好我是警察",        "观看至5集",                    "images/card_jc.jpg",          "至5集",  8.2, 2026, "内地", "张若昀,白鹿",      "基层派出所成长实录，年轻民警在琐碎警情中守护一方平安。", 276.3, 0],
  [6,  1, "天命成凰",            "短剧 · 热播中",                "images/card_tm.jpg",          "短剧",   7.6, 2026, "内地", "李沐宸,何聪睿",    "她从微末中崛起，以谋略与勇气逆天改命，终成一代凰后。", 198.6, 1],
  [7,  2, "名侦探学院第十季",    "益智 · 剧本杀 · 游戏",         "images/card_mzt.jpg",         "正在追", 9.1, 2026, "内地", "文韬,齐思钧,蒲熠星", "名学男团十年之约，高能推理与欢乐团建并存的神仙综艺。", 512.0, 1],
  [8,  1, "不夜港",              "狡诈狂环？任运杰控住心爱女人", "images/d_byg.jpg",            "HOT",    7.8, 2026, "东南亚", "阳兵,卓田轩,宁宁", "东南亚往事题材短剧，夜色下的港口暗流涌动，爱与阴谋交织。", 145.2, 1],
  [9,  1, "追捕",                "狙击枪法，法网地不睿擒",       "images/d_zb.jpg",             "",       7.4, 2026, "内地", "王劲松,刘奕君",    "刑警队长跨国追凶，枪火与智谋的正面较量。", 96.8, 0],
  [10, 1, "邑城风云",            "陈皮世家入局，硬闯行业困局",   "images/d_ycfy.jpg",           "",       7.2, 2026, "内地", "陈皮,阿云",        "民国商战短剧，陈皮世家临危受命，力挽行业狂澜。", 64.3, 0],
  [11, 1, "从邪恶中拯救我",      "一夜倒景！尘念怎知被设千金局", "images/d_cxe.jpg",            "",       7.0, 2026, "内地", "尘念,金主",        "悬疑复仇短剧，一场千金局背后的救赎与反转。", 58.1, 0],
  [12, 2, "爱的修学旅行",        "每周三20:00提前看大结局",      "images/banner2.jpg",          "预告",   8.0, 2026, "内地", "陆毅,鲍蕾",        "夫妻旅行观察真人秀，在旅途中重识彼此。", 220.5, 0],
  [13, 2, "灿烂如野",            "先出发再说 · 22点开播",        "images/banner3.jpg",          "预告",   7.7, 2026, "内地", "马思纯,李沁,张晚意", "三位挚友开启一场随心之旅，P人团出发永不内耗。", 180.2, 0],
  [14, 2, "声生不息·天涯共此时", "第3期",                        "images/banner4.jpg",          "HOT",    8.9, 2026, "内地", "林俊杰,孙燕姿",    "港乐季之后再启新篇，用歌声连接天涯。", 660.9, 1],
  [15, 6, "大浪淘沙",            "热血年代大片",                 "images/zyt_poster_15.jpg",    "热映",   8.6, 2026, "内地", "黄晓明,王凯",      "年代史诗电影，小人物在大时代浪潮中乘风破浪、逆流而上。", 530.4, 1],
  [16, 6, "星河入梦",            "科幻视效巨制",                 "images/zyt_poster_16.jpg",    "热映",   8.3, 2026, "内地", "吴京,章子怡",      "当梦境可以被下载，人类开始在星河尽头寻找真实与虚妄的边界。", 415.7, 0],
  [17, 4, "灵笼纪元",            "国漫巅峰续作",                 "images/zyt_poster_17.jpg",    "更新中", 9.0, 2026, "内地", "马克,冉冰",        "末世灯塔之下，猎荒者小队穿行于危险地表，守护人类最后的火种。", 388.2, 1],
  [18, 4, "山海小妖怪",          "萌趣治愈番",                   "images/zyt_poster_18.jpg",    "热播",   8.1, 2026, "内地", "小九,阿丘",        "山海经里的小妖怪下山打工，笑点与泪点齐飞的治愈系动画。", 256.8, 0],
  [19, 5, "大地私宴",            "美食人文纪录片",               "images/zyt_poster_19.jpg",    "精选",   9.2, 2026, "内地", "陈晓卿团队",       "从山野到餐桌，寻访大地上最朴素的私房美味与人间烟火。", 205.9, 1],
  [20, 5, "航拍中国·湘",         "俯瞰三湘四水",                 "images/zyt_poster_20.jpg",    "独家",   9.4, 2026, "内地", "旁白:李立宏",      "以空中视角俯瞰湖南，从洞庭碧波到武陵奇峰，山河尽收眼底。", 340.5, 0],
  [21, 6, "孤城谜案",            "悬疑犯罪佳作",                 "images/zyt_poster_21.jpg",    "热映",   7.9, 2026, "港台", "张家辉,任贤齐",    "暴雨围困的孤城里，一桩陈年悬案被重新揭开，真相扑朔迷离。", 168.4, 0],
  [22, 3, "长风渡月",            "古装言情新剧",                 "images/zyt_poster_22.jpg",    "热播",   8.4, 2026, "内地", "白敬亭,宋轶",      "布商之女与将门公子的错位姻缘，共渡风雨后终见月明。", 486.2, 1],
  [23, 1, "锦绣长安",            "古风逆袭短剧",                 "images/zyt_poster_23.jpg",    "短剧",   7.5, 2026, "内地", "苏晚,沈惊鸿",      "绣娘孤身闯长安，一针一线绣出传奇人生，国风古韵励志短剧。", 132.6, 0],
  [24, 1, "重生之快乐练习生",    "娱乐逆袭短剧",                 "images/zyt_poster_24.jpg",    "HOT",    7.3, 2026, "内地", "林一诺,程野",      "过气艺人重生回出道前夜，这次他要快乐追梦不内耗，甜蜜爱恋轻喜剧。", 118.9, 0],
  [25, 2, "大侦探·时空迷案",     "推理综艺新季",                 "images/zyt_poster_25.jpg",    "正在追", 9.0, 2026, "内地", "何炅,撒贝宁",      "时空折叠的多重诡计，名侦探团重返迷案现场寻找唯一真相。", 574.3, 1],
  [26, 2, "花儿与少年·丝路季",   "旅行真人秀",                   "images/zyt_poster_26.jpg",    "预告",   8.2, 2026, "内地", "秦岚,辛芷蕾",      "少年团重走丝绸之路，在千年古道遇见最鲜活的风景与人。", 265.0, 0],
  [27, 3, "江城警事",            "都市刑侦剧",                   "images/zyt_poster_27.jpg",    "至8集",  8.0, 2026, "内地", "王阳,李兰迪",      "江城刑警重案组以细节破局，守护万家灯火的平凡英雄故事。", 322.7, 0],
  [28, 4, "星轨信使",            "原创科幻动漫",                 "images/zyt_poster_28.jpg",    "更新中", 8.6, 2026, "日本", "星野源,花泽香菜",  "跨越星轨的信件送达之日，少年少女踏上寻找银河尽头的旅程。", 289.5, 0],
  [30, 1, "第二次初恋",          "旧识重逢，学霸少女赛场情生",   "images/zyt_drama_card1.jpg",  "",       7.8, 2026, "内地", "陈飞宇,张婧仪",    "体育特长少女与青梅竹马在大学赛场重逢，甜蜜爱恋青春心动上线。", 520.4, 0],
  [31, 1, "凤栖",                "她逃他追 俏娇娘拿捏傲娇太子",  "images/zyt_drama_card2.jpg",  "",       7.9, 2026, "内地", "赵嘉敏,王弘毅",    "俏皮娇娘一路出逃，傲娇太子追妻火葬场，国风古韵甜宠短剧欢喜过招。", 486.8, 0],
  [32, 1, "此处通往繁星",        "世另我？职业之外也是追光女孩", "images/zyt_drama_card3.jpg",  "",       8.1, 2026, "内地", "周也,翟潇闻",      "平凡女孩在另一个自己身上找到追光的勇气，浪漫文旅夏日之旅双线成长。", 452.1, 0],
  [33, 1, "了不起啊朋友 第一季", "落魄菜道天才为弟弟重返赛场",   "images/zyt_drama_card4.jpg",  "",       8.3, 2026, "内地", "许凯,张凌赫",      "曾经的料理天才为守护弟弟重返竞技场，浪漫文旅美食之旅热血笑泪齐飞。", 430.5, 0]
];
var ZYT_FALLBACK_CATS = { 1: "短剧", 2: "综艺", 3: "电视剧", 4: "动漫", 5: "纪录片", 6: "电影" };

/** 把快照行映射成与接口一致的视频对象（含 category_name） */
function zytFallbackRow(row) {
  return {
    id: row[0], category_id: row[1], title: row[2], sub: row[3], cover: row[4],
    badge: row[5], score: row[6], year: row[7], area: row[8], actors: row[9],
    intro: row[10], plays: row[11], is_recommend: row[12],
    category_name: ZYT_FALLBACK_CATS[row[1]] || "综艺"
  };
}

/** 解析查询串为对象（兜底接口参数用） */
function zytParseQuery(qs) {
  var out = {};
  String(qs || "").replace(/([^&=]+)=([^&]*)/g, function (m, k, v) { out[k] = decodeURIComponent(v); return ""; });
  return out;
}

/** 离线兜底接口：按 URL 模拟 /api/videos/* 的返回结构；无法模拟返回 null */
function zytStaticApi(url) {
  var pos = url.indexOf("?");
  var path = pos < 0 ? url : url.slice(0, pos);
  var query = zytParseQuery(pos < 0 ? "" : url.slice(pos + 1));
  var rows = ZYT_FALLBACK_VIDEOS.map(zytFallbackRow);
  if (path === "/api/videos/list") {
    var cid = Number(query.cid) || 0;
    if (cid) rows = rows.filter(function (v) { return v.category_id === cid; });
    var page = Math.max(1, Number(query.page) || 1);
    var size = Math.max(1, Number(query.size) || 10);
    return { total: rows.length, list: rows.slice((page - 1) * size, page * size) };
  }
  if (path === "/api/videos/search") {
    var kw = String(query.kw || "").trim().toLowerCase();
    var hits = kw
      ? rows.filter(function (v) { return (v.title + v.sub + v.actors + v.intro).toLowerCase().indexOf(kw) >= 0; })
      : rows;
    return { total: hits.length, list: hits.slice(0, Math.max(1, Number(query.size) || 50)) };
  }
  if (path === "/api/videos/detail") {
    var id = Number(query.id) || 0;
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) return rows[i]; }
    return null;
  }
  return null;
}

function zytRequest(url, opts) {
  opts = opts || {};
  var headers = { "Content-Type": "application/json" };
  var user = zytGetStorage("token", null);
  if (user && user.token) headers["Authorization"] = "Bearer " + user.token;
  var init = { method: opts.method || "GET", headers: headers };
  if (opts.body !== undefined && opts.body !== null) init.body = JSON.stringify(opts.body);
  var isGet = (init.method || "GET").toUpperCase() === "GET";
  return fetch(zytApiBase + url, init).then(function (res) {
    return res.json().catch(function () { return null; }).then(function (json) {
      var code = json ? json.code : (res.status === 401 ? 401 : -1);
      if (code === 401) {
        localStorage.removeItem("zyt_token");
        location.href = "login.html";
        throw new Error("登录已失效，请重新登录");
      }
      if (code !== 0) throw new Error((json && json.message) || "请求失败，请稍后重试");
      /* GET 成功后缓存一份"最后可用数据"，服务中断时页面用它兜底渲染 */
      if (isGet) {
        try { localStorage.setItem("zyt_cache_" + url, JSON.stringify(json.data)); } catch (e) { /* 忽略缓存失败 */ }
      }
      return json.data;
    });
  }, function () {
    /* 网络层失败（后端未启动等）：GET 依次降级——上次成功缓存 → 内置静态快照，保证页面离线仍有内容 */
    if (isGet) {
      var cached = zytGetStorage("cache_" + url, null);
      if (cached !== null) return cached;
      var staticData = zytStaticApi(url);
      if (staticData !== null && staticData !== undefined) return staticData;
    }
    throw new Error("后端服务未启动，请先双击 start.bat 启动服务");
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
