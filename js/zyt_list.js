/* ============================================================
   文件名: zyt_list.js
   说明: 芒果TV移动端网站 - 短剧列表页脚本（筛选tab选项卡过滤短剧列表，数据走 /api/videos/list）
   作者: zyt  学号: XXXXXXXX
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 头部搜索图标 + 底部TabBar ---------- */
  document.getElementById("zytSearchBtn").innerHTML = ZYT_ICONS.search;
  zytRenderTabbar("drama");

  /* ---------- 视频卡片HTML（与首页一致） ---------- */
  function zytCardHTML(v) {
    return '<a class="zyt_card" href="play.html?id=' + v.id + '">' +
      '<img class="zyt_card_poster" src="' + v.cover + '" alt="' + v.title + '">' +
      (v.badge ? '<span class="zyt_badge' + (v.badge === "HOT" ? " zyt_badge_hot" : "") + '">' + v.badge + '</span>' : '') +
      '<p class="zyt_card_title">' + v.title + '</p>' +
      '<p class="zyt_card_sub">' + v.sub + '</p></a>';
  }

  /* ---------- 筛选tab + 短剧列表（cid=1 短剧分类，数据走接口） ---------- */
  var tabs = ZYT_DATA.dramaTabs;
  var chipsEl = document.getElementById("zytDramaChips");
  var gridEl = document.getElementById("zytDramaGrid");
  var dramaList = [];       /* 接口返回的短剧列表 */
  var curIndex = 0;         /* 当前选中tab下标 */

  /* 渲染筛选chips，active为选中下标 */
  function zytRenderChips(active) {
    chipsEl.innerHTML = tabs.map(function (t, i) {
      return '<a class="zyt_chip' + (i === active ? " zyt_active" : "") +
        '" href="javascript:void(0)" data-index="' + i + '">' + t + '</a>';
    }).join("");
  }

  /* 按当前tab关键词过滤渲染列表（"全部短剧"显示全部cid==1，无结果显示空态） */
  function zytRenderList(active) {
    var kw = tabs[active];
    var list = kw === "全部短剧" ? dramaList : dramaList.filter(function (v) {
      return v.title.indexOf(kw) > -1 || v.intro.indexOf(kw) > -1;
    });
    gridEl.innerHTML = list.length ? list.map(zytCardHTML).join("")
      : '<div class="zyt_empty">暂无相关短剧</div>';
  }

  zytRenderChips(0);
  gridEl.innerHTML = '<div class="zyt_empty">加载中…</div>';

  /* 拉取短剧分类列表（cid=1），tab 切换仍按关键词本地过滤 */
  zytRequest("/api/videos/list?cid=1&page=1&size=100").then(function (data) {
    dramaList = (data && data.list) || [];
    zytRenderList(curIndex);
  }).catch(function () {
    dramaList = [];
    zytRenderList(curIndex);
    zytToast("加载失败，请稍后重试");
  });

  /* tab点击切换（事件委托） */
  chipsEl.addEventListener("click", function (e) {
    var chip = e.target.closest ? e.target.closest(".zyt_chip") : null;
    if (!chip) return;
    curIndex = Number(chip.getAttribute("data-index"));
    zytRenderChips(curIndex);
    zytRenderList(curIndex);
  });
})();
