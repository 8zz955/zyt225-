/* ============================================================
   文件名: zyt_index.js
   说明: 芒果TV移动端网站 - 首页脚本（轮播图/圆形频道入口/猜你喜欢/全部节目上拉加载，视频数据走 /api/videos/list）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 头部搜索图标 ---------- */
  document.getElementById("zytSearchBtn").innerHTML = ZYT_ICONS.search;

  /* ---------- 视频卡片HTML（封面图已含角标/期数，卡片不再重复叠加） ---------- */
  function zytCardHTML(v) {
    return '<a class="zyt_card" href="play.html?id=' + v.id + '">' +
      '<img class="zyt_card_poster" src="' + v.cover + '" alt="' + v.title + '">' +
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
      /* 运营图自带标题、徽标和分页点，页面不再叠加文字层，做到与参考图1:1 */
      html += '<div class="zyt_banner_slide" data-index="' + i + '">' +
        '<img src="' + b.img + '" alt="' + b.title + '"></div>';
    });
    html += '</div>';
    bannerEl.innerHTML = html;

    bannerTrack = document.getElementById("zytBannerTrack");

    /* 点击轮播跳对应视频播放页 */
    Array.prototype.forEach.call(bannerEl.querySelectorAll(".zyt_banner_slide"), function (s) {
      s.addEventListener("click", function () {
        location.href = "play.html?id=" + bannerVids[Number(s.getAttribute("data-index"))];
      });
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
      '<span class="zyt_circle_mask"><img src="' + c.img + '?v=4" alt="' + c.name + '"></span>' +
      '<span class="zyt_circle_dot"></span>' +
      '<p class="zyt_circle_name">' + c.name + '</p></a>';
  }).join("");

  /* ================= 视频瀑布流（数据走 /api/videos/list，按参考图顺序展示） ================= */
  var allVideos = [];
  var homeGrid = document.getElementById("zytGrid");
  var loadedCount = 0;
  var noMoreTiped = false;
  var listReady = false;   /* 接口数据就绪前不触发上拉加载 */

  /* 上拉加载：首屏6个，之后每次4个；到底提示"没有更多了" */
  function zytLoadMore() {
    if (!listReady) return;
    if (loadedCount >= allVideos.length) {
      if (!noMoreTiped && loadedCount > 0) { zytToast("没有更多了"); noMoreTiped = true; }
      return;
    }
    var step = loadedCount === 0 ? 6 : 4;
    var end = Math.min(loadedCount + step, allVideos.length);
    homeGrid.insertAdjacentHTML("beforeend", allVideos.slice(loadedCount, end).map(zytCardHTML).join(""));
    loadedCount = end;
    /* 内容不足一屏时继续补，保证可滚动 */
    if (document.documentElement.scrollHeight <= window.innerHeight + 100) zytLoadMore();
  }

  window.addEventListener("scroll", function () {
    var st = window.pageYOffset || document.documentElement.scrollTop;
    var dh = document.documentElement.scrollHeight;
    if (st + window.innerHeight >= dh - 200) zytLoadMore();
  });

  zytRequest("/api/videos/list?page=1&size=100").then(function (data) {
    allVideos = ((data && data.list) || []).sort(function (a, b) { return a.id - b.id; });
    listReady = true;
    zytLoadMore(); /* 首屏渲染 */
  }).catch(function () {
    homeGrid.innerHTML = '<div class="zyt_empty">加载失败，请稍后重试</div>';
  });

  /* ================= 底部TabBar ================= */
  zytRenderTabbar("home", false, null, true);
})();
