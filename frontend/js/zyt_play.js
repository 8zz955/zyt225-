/* ============================================================
   文件名: zyt_play.js
   说明: 芒果TV移动端网站 - 播放页脚本（详情/选集/热门作品/精彩短片/评论/底部操作栏/AI智能推荐/Canvas扫光动画，数据走 /api 接口）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 页面私有图标（权益/点赞，自绘SVG） ---------- */
  var ZYT_PLAY_ICONS = {
    advance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.4-3 8.4-7 10-4-1.6-7-5.6-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/></svg>',
    adfree: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16.5 9.5c1 .8 1.6 1.9 1.6 2.5s-.6 1.7-1.6 2.5"/></svg>',
    hd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7.5 10v4M7.5 12h2.5M12.5 10v4M14.5 10v4M14.5 12H17"/></svg>',
    cache: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10M8.5 10.5L12 14l3.5-3.5"/><path d="M5 18h14"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20s-7.6-4.9-9.6-9.6C1.2 7.3 3.3 4.6 6.3 4.6c2.3 0 3.9 1.3 4.7 3 .8-1.7 2.4-3 4.7-3 3 0 5.1 2.7 3.9 5.8-2 4.7-9.6 9.6-9.6 9.6z"/></svg>'
  };

  /* ---------- 页面状态 ---------- */
  var videoId = Number(zytQueryString("id")) || 1;   /* URL参数id，无参默认1 */
  var currentVideo = null;                            /* 当前视频 */
  var likedMap = {};                                  /* 评论点赞记录 {评论id: 是否已赞} */
  var curTab = "video";                               /* 当前页签 */
  var epTab = "正片";                                 /* 选集页签 */
  var videoMap = {};                                  /* 全量视频缓存 {id:视频}，供热门作品/精彩短片取封面与标题 */

  var panelEl = document.getElementById("zytPlayPanel");
  var tabsEl = document.getElementById("zytPageTabs");

  /* ---------- 顶部返回按钮图标 ---------- */
  document.getElementById("zytVideoBack").innerHTML = ZYT_ICONS.back;

  /* ================= Canvas扫光动画：倾斜半透明光带每4秒从左向右扫过 ================= */
  function zytStartSweep() {
    var canvas = document.getElementById("zytSweepCanvas");
    var stage = document.getElementById("zytVideoStage");
    var ctx = canvas.getContext("2d");
    var DURATION = 4000;            /* 扫光周期4秒 */
    var startTime = performance.now();
    var lw = 0, lh = 0;             /* 逻辑宽高 */

    function zytResize() {
      lw = stage.clientWidth;
      lh = stage.clientHeight;
      canvas.width = lw * (window.devicePixelRatio || 1);
      canvas.height = lh * (window.devicePixelRatio || 1);
    }
    zytResize();
    window.addEventListener("resize", zytResize);

    function zytFrame(now) {
      var dpr = window.devicePixelRatio || 1;
      var t = ((now - startTime) % DURATION) / DURATION;   /* 0~1循环进度 */
      var bandW = lw * 0.2;
      var x = -bandW * 2 + (lw + bandW * 4) * t;           /* 光带中心起点 */
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lw, lh);
      ctx.save();
      ctx.transform(1, 0, 0.3, 1, 0, 0);                   /* 倾斜光带 */
      var grad = ctx.createLinearGradient(x - bandW, 0, x + bandW, 0);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.5, "rgba(255,255,255,0.16)");    /* 低透明度 */
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - bandW, -lh, bandW * 2, lh * 3);
      ctx.restore();
      requestAnimationFrame(zytFrame);
    }
    requestAnimationFrame(zytFrame);
  }

  /* ================= 权益图标行 ================= */
  function zytRenderBenefits() {
    var items = [
      { icon: ZYT_PLAY_ICONS.advance, name: "热剧抢先看" },
      { icon: ZYT_PLAY_ICONS.adfree,  name: "广告特权" },
      { icon: ZYT_PLAY_ICONS.hd,      name: "1080P" },
      { icon: ZYT_PLAY_ICONS.cache,   name: "专享缓存" }
    ];
    document.getElementById("zytBenefits").innerHTML = items.map(function (it) {
      return '<div class="zyt_benefit">' + it.icon + '<span>' + it.name + '</span></div>';
    }).join("");
  }

  /* ================= 页签行 + 面板切换 ================= */
  var playTabs = [
    { key: "video",   name: "视频" },
    { key: "comment", name: "讨论", count: ZYT_DATA.discussionCount || 1213 },
    { key: "chat",    name: "一起聊" },
    { key: "goods",   name: "官方周边" },
    { key: "speed",   name: "加速礼" }
  ];

  function zytRenderTabs() {
    tabsEl.innerHTML = playTabs.map(function (t) {
      return '<span class="zyt_page_tab' + (t.key === curTab ? " zyt_active" : "") + '" data-key="' + t.key + '">' +
        t.name + (t.count ? '<span class="zyt_tab_count">' + t.count + '</span>' : "") + '</span>';
    }).join("");
  }

  tabsEl.addEventListener("click", function (e) {
    var tab = e.target.closest(".zyt_page_tab");
    if (!tab) return;
    var key = tab.getAttribute("data-key");
    if (key === curTab) return;
    curTab = key;
    zytRenderTabs();
    zytRenderPanel();
  });

  /* ---------- 面板渲染 ---------- */
  function zytRenderPanel() {
    if (curTab === "video") {
      panelEl.innerHTML = currentVideo ? zytDetailHTML(currentVideo) : "";
    } else if (curTab === "comment") {
      panelEl.innerHTML = zytCommentsHTML();
    } else {
      panelEl.innerHTML = '<div class="zyt_empty">功能建设中</div>';
    }
  }

  /* ---------- 面板事件委托（点赞/关注/选集页签/作品跳转/短片提示） ---------- */
  panelEl.addEventListener("click", function (e) {
    var like = e.target.closest(".zyt_like_btn");
    if (like) { zytToggleLike(like); return; }
    var follow = e.target.closest(".zyt_follow_btn");
    if (follow) {
      var followed = follow.classList.toggle("zyt_followed");
      follow.textContent = followed ? "已关注" : "+关注";
      return;
    }
    var epTabEl = e.target.closest(".zyt_ep_tab");
    if (epTabEl) { epTab = epTabEl.getAttribute("data-tab"); zytRenderPanel(); return; }
    var work = e.target.closest(".zyt_work_card");
    if (work) { location.href = "play.html?id=" + work.getAttribute("data-id"); return; }
    var short = e.target.closest(".zyt_short_card");
    if (short) { zytToast("即将上线"); }
  });

  /* ================= 视频详情面板 ================= */
  var CHIP_ICO = {
    creator: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l9-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="15.5" cy="16" r="2.5"/></svg>'
  };

  function zytDetailHTML(v) {
    /* 分类名直接取接口字段 category_name，替换chips第2项 */
    var catName = v.category_name || "综艺";
    return '<div class="zyt_detail">' +
      '<div class="zyt_detail_head">' +
      '<h1 class="zyt_detail_title">' + v.title + '</h1>' +
      '<span class="zyt_detail_more">详情 ></span></div>' +
      '<div class="zyt_chips">' +
      '<span class="zyt_chip zyt_chip_hot"><i class="zyt_chip_ico">' + CHIP_ICO.creator + '</i>入驻主创</span>' +
      '<span class="zyt_chip"><i class="zyt_chip_ico">' + CHIP_ICO.music + '</i>' + catName + '</span>' +
      '<span class="zyt_chip">综艺热搜榜No.2</span>' +
      '<span class="zyt_chip">明星趣事</span>' +
      '<span class="zyt_chip">旅游</span>' +
      '</div>' +
      '<div class="zyt_creators">' +
      zytCreatorHTML("images/m_s1.jpg", "文海导演", "制片人", true) +
      zytCreatorHTML("images/m_s3.jpg", "好友意思", "导演", true) +
      zytCreatorHTML("images/m_s2.jpg", "白小纯", "嘉宾", false) +
      '</div>' +
      zytEpisodesHTML() +
      zytShortsHTML() +
      zytWorksHTML() +
      '</div>';
  }

  /* ---------- 主创卡片 ---------- */
  function zytCreatorHTML(img, name, role, updated) {
    return '<div class="zyt_creator_card">' +
      (updated ? '<span class="zyt_creator_update">更新</span>' : '') +
      '<img class="zyt_creator_avatar" src="' + img + '" alt="' + name + '">' +
      '<div class="zyt_creator_info">' +
      '<p class="zyt_creator_name">' + name + '</p>' +
      '<p class="zyt_creator_role"><i class="zyt_creator_v">V</i>' + role + '</p></div>' +
      '<button class="zyt_follow_btn">+关注</button></div>';
  }

  /* ---------- 选集区 ---------- */
  function zytEpisodesHTML() {
    return '<section class="zyt_block">' +
      '<div class="zyt_ep_head">' +
      '<h2 class="zyt_block_title">选集</h2>' +
      '<span class="zyt_ep_sub">每周四12点双更 SVIP抢先看下集 ></span></div>' +
      '<div class="zyt_ep_tabs">' +
      '<span class="zyt_ep_tab' + (epTab === "正片" ? " zyt_active" : "") + '" data-tab="正片">正片</span>' +
      '<span class="zyt_ep_tab' + (epTab === "沉浸版" ? " zyt_active" : "") + '" data-tab="沉浸版">沉浸版</span>' +
      '</div>' +
      '<div class="zyt_scrollx">' +
      ZYT_DATA.episodes.map(function (ep) {
        return '<div class="zyt_ep_card' + (ep.playing ? " zyt_ep_current" : "") + '">' +
          '<div class="zyt_ep_thumb">' +
          '<img src="' + ep.img + '" alt="' + ep.title + '">' +
          (ep.vip ? '<span class="zyt_ep_vip">VIP</span>' : '') +
          (ep.playing ? '<span class="zyt_ep_playing"><span class="zyt_ep_bars"><i></i><i></i><i></i><i></i></span>正在播放</span>' : '') +
          '<span class="zyt_ep_date">' + ep.date + '</span>' +
          '</div>' +
          '<p class="zyt_ep_title">' + ep.title + '</p></div>';
      }).join("") +
      '</div></section>';
  }

  /* ---------- 热门作品区（点击跳对应播放页） ---------- */
  function zytWorksHTML() {
    return '<section class="zyt_block">' +
      '<div class="zyt_block_head">' +
      '<h2 class="zyt_block_title">热门作品</h2>' +
      '<span class="zyt_block_more">更多 ></span></div>' +
      '<div class="zyt_scrollx">' +
      ZYT_DATA.hotWorks.map(function (w) {
        var v = videoMap[w.id] || {};
        var title = v.title || w.title;
        return '<div class="zyt_work_card" data-id="' + w.id + '">' +
          '<img class="zyt_work_img" src="' + (v.cover || "") + '" alt="' + title + '">' +
          '<p class="zyt_work_title">' + title + '</p></div>';
      }).join("") +
      '</div></section>';
  }

  /* ---------- 精彩片段区（videos id 12/13/27/19，与热门作品封面不重复） ---------- */
  function zytShortsHTML() {
    var ids = [12, 13, 27, 19];
    return '<section class="zyt_block">' +
      '<div class="zyt_block_head">' +
      '<h2 class="zyt_block_title">精彩片段</h2>' +
      '<span class="zyt_block_more">更多 ></span></div>' +
      '<div class="zyt_scrollx">' +
      ids.map(function (id) {
        var v = videoMap[id];
        if (!v) return "";
        return '<div class="zyt_short_card">' +
          '<img class="zyt_short_img" src="' + v.cover + '" alt="' + v.title + '">' +
          '<p class="zyt_short_title">' + v.title + '</p></div>';
      }).join("") +
      '</div></section>';
  }

  /* ================= 讨论面板：评论列表（点赞可点+1变红） ================= */
  function zytCommentsHTML() {
    return '<div class="zyt_comment_list">' +
      ZYT_DATA.comments.map(function (c) {
        var liked = likedMap[c.id] === true;
        return '<div class="zyt_comment_item">' +
          '<img class="zyt_comment_avatar" src="' + c.avatar + '" alt="' + c.user + '">' +
          '<div class="zyt_comment_body">' +
          '<p class="zyt_comment_name">' + c.user + '<span class="zyt_comment_time">' + c.time + '</span></p>' +
          '<p class="zyt_comment_text">' + c.content + '</p>' +
          '<button class="zyt_like_btn' + (liked ? " zyt_liked" : "") + '" data-id="' + c.id + '">' +
          ZYT_PLAY_ICONS.heart + '<span>' + (c.likes + (liked ? 1 : 0)) + '</span></button>' +
          '</div></div>';
      }).join("") +
      '</div>';
  }

  /* ---------- 切换评论点赞 ---------- */
  function zytToggleLike(btn) {
    var id = Number(btn.getAttribute("data-id"));
    likedMap[id] = !likedMap[id];
    btn.classList.toggle("zyt_liked", likedMap[id]);
    var c = ZYT_DATA.comments.find(function (x) { return x.id === id; });
    if (c) btn.querySelector("span").textContent = c.likes + (likedMap[id] ? 1 : 0);
  }

  /* ================= 底部悬浮操作栏 ================= */
  var barBound = false;   /* 操作栏点击只绑定一次，避免重复监听 */
  function zytRenderActionBar() {
    var bar = document.getElementById("zytActionBar");
    var fav = zytGetStorage("favorites", []).some(function (f) { return Number(f.id) === Number(currentVideo.id); });
    bar.innerHTML =
      '<button class="zyt_action_item" data-act="share"><span class="zyt_action_iconrow">' + ZYT_ICONS.share + '<span class="zyt_action_count">' + currentVideo.plays + '万</span></span><span>分享</span></button>' +
      '<button class="zyt_action_item" data-act="comment">' + ZYT_ICONS.comment + '<span>评论</span></button>' +
      '<button class="zyt_action_item' + (fav ? " zyt_active" : "") + '" data-act="collect">' + ZYT_ICONS.collect + '<span>收藏</span></button>' +
      '<button class="zyt_action_item" data-act="download">' + ZYT_ICONS.download + '<span>下载</span></button>';
    if (barBound) return;
    barBound = true;
    bar.addEventListener("click", function (e) {
      var item = e.target.closest(".zyt_action_item");
      if (!item) return;
      var act = item.getAttribute("data-act");
      if (act === "share") {
        zytToast("分享成功");
      } else if (act === "comment") {
        curTab = "comment";
        zytRenderTabs();
        zytRenderPanel();
      } else if (act === "collect") {
        /* 收藏走接口：已登录调 POST/DELETE /api/user/favorites，未登录仅提示 */
        zytToggleFavorite(currentVideo).then(function (list) {
          if (!list) return;   /* 未登录：只提示不改变收藏态 */
          var added = list.some(function (f) { return Number(f.video_id) === Number(currentVideo.id); });
          item.classList.toggle("zyt_active", added);
          zytToast(added ? "已加入收藏" : "已取消收藏");
        }).catch(function (err) {
          zytToast(err.message || "收藏操作失败");
        });
      } else if (act === "download") {
        zytToast("开始下载");
      }
    });
  }

  /* ================= 登录用户收藏态同步（GET /api/user/favorites → 缓存后渲染操作栏） ================= */
  function zytSyncFavorites() {
    var user = zytCurrentUser();
    if (!(user && user.token)) { zytRenderActionBar(); return; }
    zytRequest("/api/user/favorites").then(function (data) {
      zytCacheFavorites((data && data.list) || []);
    }).catch(function () { /* 同步失败沿用本地缓存 */ }).then(function () {
      zytRenderActionBar();
    });
  }

  /* ================= 加载视频详情（/api/videos/detail，无效id回退默认id=1） ================= */
  var detailRetried = false;
  function zytLoadDetail() {
    zytRequest("/api/videos/detail?id=" + videoId).then(function (v) {
      currentVideo = v;
      zytRenderPanel();
      zytAddHistory(v);        /* 记录观看历史（本地 + 已登录上报后端） */
      zytSyncFavorites();      /* 同步收藏态后渲染操作栏 */
    }).catch(function () {
      if (!detailRetried && videoId !== 1) {   /* 无效id回退默认 */
        detailRetried = true;
        videoId = 1;
        zytLoadDetail();
        return;
      }
      document.getElementById("zytPlayPanel").innerHTML = '<div class="zyt_empty">视频加载失败，请稍后重试</div>';
    });
  }

  /* ================= 拉取全量视频缓存（热门作品/精彩短片封面标题） ================= */
  function zytLoadVideoMap() {
    return zytRequest("/api/videos/list?page=1&size=100").then(function (data) {
      ((data && data.list) || []).forEach(function (v) { videoMap[v.id] = v; });
    }).catch(function () { /* 失败时作品卡退化为仅标题 */ });
  }

  /* ================= AI 智能推荐（登录用户调 /api/ai/recommend 生成推荐语与片单） ================= */
  var aiBox = document.getElementById("zytAiBox");
  var aiLoading = false;
  var AI_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/></svg>';

  /* 入口态：标题 + 推荐按钮 */
  function zytRenderAiEntry() {
    aiBox.innerHTML =
      '<section class="zyt_ai_block">' +
      '<div class="zyt_ai_head"><h2 class="zyt_ai_title">AI 为你推荐</h2><span class="zyt_ai_sub">基于你的观看口味智能生成</span></div>' +
      '<button class="zyt_ai_btn" id="zytAiBtn">' + AI_ICON + '<span>AI 为你推荐</span></button>' +
      '</section>';
  }

  /* 加载态 */
  function zytRenderAiLoading() {
    aiBox.innerHTML =
      '<section class="zyt_ai_block">' +
      '<div class="zyt_ai_head"><h2 class="zyt_ai_title">AI 为你推荐</h2><span class="zyt_ai_sub">基于你的观看口味智能生成</span></div>' +
      '<div class="zyt_ai_loading">AI 正在分析你的口味，生成专属片单…</div>' +
      '</section>';
  }

  /* 结果态：推荐语 + 竖版海报片单（点击跳对应播放页） */
  function zytRenderAiResult(text, list) {
    aiBox.innerHTML =
      '<section class="zyt_ai_block">' +
      '<div class="zyt_ai_head"><h2 class="zyt_ai_title">AI 为你推荐</h2><span class="zyt_ai_sub">基于你的观看口味智能生成</span></div>' +
      '<p class="zyt_ai_text">' + text + '</p>' +
      (list.length
        ? '<div class="zyt_ai_list">' + list.map(function (v) {
            return '<a class="zyt_ai_card" href="play.html?id=' + v.id + '">' +
              '<img class="zyt_ai_poster" src="' + v.cover + '" alt="' + v.title + '">' +
              '<p class="zyt_ai_card_title">' + v.title + '</p>' +
              (v.score !== undefined && v.score !== null && v.score !== "" ? '<p class="zyt_ai_card_score">' + v.score + '分</p>' : '') +
              '</a>';
          }).join("") + '</div>'
        : '<div class="zyt_ai_loading">暂无推荐结果，多看几部再来试试吧</div>') +
      '</section>';
  }

  /* 失败回退态：回退文案 + 重试按钮 */
  function zytRenderAiFallback() {
    aiBox.innerHTML =
      '<section class="zyt_ai_block">' +
      '<div class="zyt_ai_head"><h2 class="zyt_ai_title">AI 为你推荐</h2><span class="zyt_ai_sub">基于你的观看口味智能生成</span></div>' +
      '<p class="zyt_ai_text">AI 推荐官暂时开小差了，先看看热门作品，稍后再来试试吧～</p>' +
      '<button class="zyt_ai_btn" id="zytAiBtn">' + AI_ICON + '<span>再试一次</span></button>' +
      '</section>';
  }

  /* 请求 AI 推荐（带当前视频id） */
  function zytLoadAiRecommend() {
    aiLoading = true;
    zytRenderAiLoading();
    zytRequest("/api/ai/recommend", {
      method: "POST",
      body: { video_id: currentVideo ? currentVideo.id : videoId }
    }).then(function (data) {
      aiLoading = false;
      zytRenderAiResult((data && data.text) || "为你精选了以下好片，快来围观～", (data && data.list) || []);
    }).catch(function (err) {
      aiLoading = false;
      zytToast(err.message || "AI 推荐暂不可用");
      zytRenderAiFallback();
    });
  }

  /* AI 模块事件委托：按钮点击（未登录提示并跳登录）+ 片单卡跳转由 href 实现 */
  aiBox.addEventListener("click", function (e) {
    var btn = e.target.closest(".zyt_ai_btn");
    if (!btn || aiLoading) return;
    var user = zytCurrentUser();
    if (!(user && user.token)) {
      zytToast("请先登录");
      setTimeout(function () {
        location.href = "login.html?back=" + encodeURIComponent("play.html?id=" + videoId);
      }, 600);
      return;
    }
    zytLoadAiRecommend();
  });

  /* ================= 初始化 ================= */
  zytRenderBenefits();
  /* AI玩空间悬浮入口：滚动到AI区并触发推荐 */
  document.getElementById("zytAiFab").addEventListener("click", function () {
    document.getElementById("zytAiBox").scrollIntoView({ behavior: "smooth", block: "center" });
    var btn = document.getElementById("zytAiBtn");
    if (btn) setTimeout(function () { btn.click(); }, 500);
  });

  zytRenderTabs();
  zytRenderPanel();
  zytRenderAiEntry();
  zytStartSweep();
  zytLoadVideoMap().then(zytLoadDetail);
})();
