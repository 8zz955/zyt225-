/* ============================================================
   文件名: zyt_list.js
   说明: 芒果TV移动端网站 - 短剧频道页脚本（轮播大卡自动/触摸/点击切换、筛选胶囊tab本地过滤、fetch渲染正在热播网格）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 公共：头部搜索图标 + 底部TabBar（短剧选中） ---------- */
  document.getElementById("zytSearchBtn").innerHTML = ZYT_ICONS.search;
  zytRenderTabbar("drama");

  /* ---------- 轮播大卡：自动切换 + 触摸/点击切换 + 红色进度条 ---------- */
  var zytBannerEl = document.getElementById("zytDrBanner");
  var zytTrackEl = document.getElementById("zytDrTrack");
  var zytProgEl = document.getElementById("zytDrProgBar");
  var zytSlideTotal = zytTrackEl.children.length;  /* 运营位轮播图张数（按DOM帧数） */
  var zytSlideIndex = 0;    /* 当前张下标 */
  var zytAutoTimer = null;  /* 自动轮播计时器 */
  var zytTouchX = 0;        /* 触摸起点横坐标 */
  var zytSwiped = false;    /* 本次触摸是否发生滑动（用于忽略滑动后的点击） */

  /* 切到第 i 张（循环），track位移与红色进度条同步过渡 */
  function zytGoSlide(i) {
    zytSlideIndex = (i + zytSlideTotal) % zytSlideTotal;
    zytTrackEl.style.transform = "translateX(-" + (zytSlideIndex * 100) + "%)";
    zytProgEl.style.transform = "translateX(" + (zytSlideIndex * 100) + "%)";
  }

  /* 重启自动轮播（3.5s/张），手动切换后重新计时 */
  function zytRestartAuto() {
    clearInterval(zytAutoTimer);
    zytAutoTimer = setInterval(function () { zytGoSlide(zytSlideIndex + 1); }, 3500);
  }
  zytRestartAuto();

  /* 触摸滑动切换：左滑下一张 / 右滑上一张 */
  zytBannerEl.addEventListener("touchstart", function (e) {
    zytTouchX = e.touches[0].clientX;
    zytSwiped = false;
  }, { passive: true });
  zytBannerEl.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - zytTouchX;
    if (Math.abs(dx) > 40) {
      zytSwiped = true;
      zytGoSlide(zytSlideIndex + (dx < 0 ? 1 : -1));
      zytRestartAuto();
    }
  });
  /* 点击切换下一张（触摸滑动后的那次点击忽略） */
  zytBannerEl.addEventListener("click", function () {
    if (zytSwiped) { zytSwiped = false; return; }
    zytGoSlide(zytSlideIndex + 1);
    zytRestartAuto();
  });

  /* ---------- 筛选胶囊tab + 正在热播网格（数据走 /api/videos/list） ---------- */
  var zytChipsEl = document.getElementById("zytDrChips");
  var zytGridEl = document.getElementById("zytDrGrid");
  var zytGrid2El = document.getElementById("zytDrGrid2");
  var zytDramaList = [];    /* 接口返回的短剧列表 */
  var zytCurKw = "";        /* 当前筛选关键词（空 = 全部短剧） */

  /* 单个视频卡片HTML（badge 非空才渲染右上角标签：HOT红底，其他橙底） */
  function zytCardHTML(v) {
    return '<a class="zyt_dr_card" href="play.html?id=' + v.id + '">' +
      '<img class="zyt_dr_cover" src="' + v.cover + '" alt="' + v.title + '">' +
      (v.badge ? '<span class="zyt_dr_badge' + (v.badge === "HOT" ? " zyt_dr_badge_hot" : "") + '">' + v.badge + '</span>' : '') +
      '<p class="zyt_dr_title">' + v.title + '</p>' +
      '<p class="zyt_dr_sub">' + v.sub + '</p></a>';
  }

  /* 按当前关键词过滤渲染网格（前4个在活动图上方、其余在活动图下方，参考图版式；无结果给空态） */
  function zytRenderGrid() {
    var kw = zytCurKw;
    var list = !kw ? zytDramaList : zytDramaList.filter(function (v) {
      return (v.title || "").indexOf(kw) > -1 || (v.sub || "").indexOf(kw) > -1 || (v.intro || "").indexOf(kw) > -1;
    });
    if (!list.length) {
      zytGridEl.innerHTML = '<div class="zyt_dr_empty">暂无相关短剧</div>';
      zytGrid2El.innerHTML = "";
      return;
    }
    zytGridEl.innerHTML = list.slice(0, 4).map(zytCardHTML).join("");
    zytGrid2El.innerHTML = list.slice(4).map(zytCardHTML).join("");
  }

  zytGridEl.innerHTML = '<div class="zyt_dr_empty">加载中…</div>';

  /* 拉取短剧分类列表（cid=1），筛选tab仍按关键词本地过滤 */
  zytRequest("/api/videos/list?cid=1&page=1&size=50").then(function (data) {
    zytDramaList = (data && data.list) || [];
    zytRenderGrid();
  }).catch(function () {
    zytDramaList = [];
    zytRenderGrid();
    zytToast("加载失败，请稍后重试");
  });

  /* 胶囊tab点击切换（事件委托）：切active样式并按关键词本地过滤 */
  zytChipsEl.addEventListener("click", function (e) {
    var chip = e.target.closest ? e.target.closest(".zyt_dr_chip") : null;
    if (!chip) return;
    var chips = zytChipsEl.querySelectorAll(".zyt_dr_chip");
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove("zyt_dr_active");
    chip.classList.add("zyt_dr_active");
    zytCurKw = chip.getAttribute("data-kw") || "";
    zytRenderGrid();
  });
})();
