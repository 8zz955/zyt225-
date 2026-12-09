/* ============================================================
   文件名: zyt_index.js
   说明: 芒果TV移动端网站 - 首页脚本（轮播图/圆形频道入口/猜你喜欢/全部节目上拉加载，视频数据走 /api/videos/list）
   作者: zyt  学号: XXXXXXXX
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 头部搜索图标 ---------- */
  document.getElementById("zytSearchBtn").innerHTML = ZYT_ICONS.search;

  /* ---------- 视频卡片HTML（badge为HOT时用红色角标） ---------- */
  function zytCardHTML(v) {
    return '<a class="zyt_card" href="play.html?id=' + v.id + '">' +
      '<img class="zyt_card_poster" src="' + v.cover + '" alt="' + v.title + '">' +
      (v.badge ? '<span class="zyt_badge' + (v.badge === "HOT" ? " zyt_badge_hot" : "") + '">' + v.badge + '</span>' : '') +
      '<p class="zyt_card_title">' + v.title + '</p>' +
      '<p class="zyt_card_sub">' + v.sub + '</p></a>';
  }

  /* ================= 轮播图：自动播放 + 圆点 + 触摸/左右按钮 ================= */
  var bannerVids = [15, 12, 13, 14];   /* 轮播1~4依次对应视频id */
  var bannerEl = document.getElementById("zytBanner");
  var bannerTrack = null;
  var bannerDots = [];
  var bannerCur = 0;
  var bannerTotal = ZYT_DATA.banners.length;
  var bannerTimer = null;

  /* 切换到指定帧（循环），transform 过渡动画 */
  function zytGoSlide(i) {
    bannerCur = (i + bannerTotal) % bannerTotal;
    bannerTrack.style.transform = "translateX(-" + bannerCur * 100 + "%)";
    bannerDots.forEach(function (d, k) {
      d.classList.toggle("zyt_active", k === bannerCur);
    });
  }

  /* 启动3秒自动轮播 */
  function zytStartAuto() {
    clearInterval(bannerTimer);
    bannerTimer = setInterval(function () { zytGoSlide(bannerCur + 1); }, 3000);
  }

  function zytBuildBanner() {
    var html = '<div class="zyt_banner_track" id="zytBannerTrack">';
    ZYT_DATA.banners.forEach(function (b, i) {
      html += '<div class="zyt_banner_slide" data-index="' + i + '">' +
        '<img src="' + b.img + '" alt="' + b.title + '">' +
        '<div class="zyt_banner_info">' +
        '<p class="zyt_banner_title">' + b.title + '</p>' +
        '<p class="zyt_banner_sub">' + b.sub + '</p></div></div>';
    });
    html += '</div>' +
      '<button class="zyt_banner_arrow zyt_banner_prev" id="zytBannerPrev" aria-label="上一张">' + ZYT_ICONS.back + '</button>' +
      '<button class="zyt_banner_arrow zyt_banner_next" id="zytBannerNext" aria-label="下一张">' + ZYT_ICONS.back + '</button>' +
      '<div class="zyt_banner_dots">';
    ZYT_DATA.banners.forEach(function (b, i) {
      html += '<span class="zyt_banner_dot' + (i === 0 ? " zyt_active" : "") + '" data-index="' + i + '"></span>';
    });
    html += '</div>';
    bannerEl.innerHTML = html;

    bannerTrack = document.getElementById("zytBannerTrack");
    bannerDots = Array.prototype.slice.call(bannerEl.querySelectorAll(".zyt_banner_dot"));

    /* 点击轮播跳对应视频播放页 */
    Array.prototype.forEach.call(bannerEl.querySelectorAll(".zyt_banner_slide"), function (s) {
      s.addEventListener("click", function () {
        location.href = "play.html?id=" + bannerVids[Number(s.getAttribute("data-index"))];
      });
    });
    /* 圆点点击切换 */
    bannerDots.forEach(function (d) {
      d.addEventListener("click", function (e) {
        e.stopPropagation();
        zytGoSlide(Number(d.getAttribute("data-index")));
        zytStartAuto();
      });
    });
    /* 左右按钮切换 */
    document.getElementById("zytBannerPrev").addEventListener("click", function (e) {
      e.stopPropagation(); zytGoSlide(bannerCur - 1); zytStartAuto();
    });
    document.getElementById("zytBannerNext").addEventListener("click", function (e) {
      e.stopPropagation(); zytGoSlide(bannerCur + 1); zytStartAuto();
    });
    /* 触摸左右滑动切换 */
    var sx = 0, sy = 0;
    bannerEl.addEventListener("touchstart", function (e) {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      clearInterval(bannerTimer);
    }, { passive: true });
    bannerEl.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        zytGoSlide(dx < 0 ? bannerCur + 1 : bannerCur - 1);
      }
      zytStartAuto();
    });
  }

  zytBuildBanner();
  zytStartAuto();

  /* ================= 圆形频道入口 ================= */
  document.getElementById("zytCircles").innerHTML = ZYT_DATA.circles.map(function (c) {
    return '<a class="zyt_circle" href="play.html?id=' + c.vid + '">' +
      '<img src="' + c.img + '" alt="' + c.name + '">' +
      '<p class="zyt_circle_name">' + c.name + '</p></a>';
  }).join("");

  /* ================= 猜你喜欢 + 全部节目（视频数据走 /api/videos/list 接口） ================= */
  var allVideos = [];
  var allGrid = document.getElementById("zytAllGrid");
  var loadedCount = 0;
  var noMoreTiped = false;
  var listReady = false;   /* 接口数据就绪前不触发上拉加载 */

  /* 全宽大卡片（名侦探学院，对应视频id 7） */
  function zytFeatureHTML() {
    return '<a class="zyt_feature" href="play.html?id=7">' +
      '<img src="images/card_mzt.jpg" alt="名侦探学院">' +
      '<div class="zyt_feature_mask">' +
      '<div class="zyt_feature_text">' +
      '<p class="zyt_feature_title">名侦探学院 第十季</p>' +
      '<div class="zyt_feature_tags">' +
      '<span class="zyt_feature_tag">益智</span>' +
      '<span class="zyt_feature_tag">剧本杀</span>' +
      '<span class="zyt_feature_tag">游戏</span>' +
      '</div></div>' +
      '<span class="zyt_feature_btn">看正片</span>' +
      '</div></a>';
  }

  /* 分批渲染，第2行（第4张卡）之后插入大卡片 */
  function zytRenderBatch(start, end) {
    var html = "";
    for (var i = start; i < end; i++) {
      html += zytCardHTML(allVideos[i]);
      if (i === 3) html += zytFeatureHTML();
    }
    return html;
  }

  /* 上拉加载：距底部<200px时触发，加载完提示"没有更多了" */
  function zytLoadMore() {
    if (!listReady) return;
    if (loadedCount >= allVideos.length) {
      if (!noMoreTiped) { zytToast("没有更多了"); noMoreTiped = true; }
      return;
    }
    var step = loadedCount === 0 ? 6 : 4;
    var end = Math.min(loadedCount + step, allVideos.length);
    allGrid.insertAdjacentHTML("beforeend", zytRenderBatch(loadedCount, end));
    loadedCount = end;
  }

  window.addEventListener("scroll", function () {
    var st = window.pageYOffset || document.documentElement.scrollTop;
    var dh = document.documentElement.scrollHeight;
    if (st + window.innerHeight >= dh - 200) zytLoadMore();
  });

  /* 拉取视频列表：猜你喜欢取 is_recommend==1，全部节目分批渲染 */
  zytRequest("/api/videos/list?page=1&size=100").then(function (data) {
    allVideos = (data && data.list) || [];
    document.getElementById("zytRecommend").innerHTML = allVideos
      .filter(function (v) { return v.is_recommend === 1; })
      .map(zytCardHTML).join("");
    listReady = true;
    zytLoadMore(); /* 首屏渲染 */
  }).catch(function () {
    document.getElementById("zytRecommend").innerHTML = '<div class="zyt_empty">加载失败，请稍后重试</div>';
    allGrid.innerHTML = '<div class="zyt_empty">加载失败，请稍后重试</div>';
  });

  /* ================= 底部TabBar ================= */
  zytRenderTabbar("home");
})();
