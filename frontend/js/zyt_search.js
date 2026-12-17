/* ============================================================
   文件名: zyt_search.js
   说明: 芒果TV移动端网站 - 搜索页脚本（热门搜索/搜索历史/实时防抖搜索，结果走 /api/videos/search）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 返回按钮图标 ---------- */
  document.getElementById("zytBackBtn").innerHTML = ZYT_ICONS.back;

  var input = document.getElementById("zytSearchInput");
  var hotEl = document.getElementById("zytHotChips");
  var histBlock = document.getElementById("zytHistoryBlock");
  var histEl = document.getElementById("zytHistoryChips");
  var gridEl = document.getElementById("zytResultGrid");
  var debounceTimer = null;

  /* ---------- 视频卡片HTML（与首页一致） ---------- */
  function zytCardHTML(v) {
    return '<a class="zyt_card" href="play.html?id=' + v.id + '">' +
      '<img class="zyt_card_poster" src="' + v.cover + '" alt="' + v.title + '">' +
      (v.badge ? '<span class="zyt_badge' + (v.badge === "HOT" ? " zyt_badge_hot" : "") + '">' + v.badge + '</span>' : '') +
      '<p class="zyt_card_title">' + v.title + '</p>' +
      '<p class="zyt_card_sub">' + v.sub + '</p></a>';
  }

  /* ---------- 空状态HTML ---------- */
  function zytEmptyHTML(tip) {
    return '<div class="zyt_empty">' + ZYT_ICONS.search + '<p>' + tip + '</p></div>';
  }

  /* ---------- 热门搜索渲染 ---------- */
  hotEl.innerHTML = ZYT_DATA.hotSearches.map(function (w) {
    return '<a class="zyt_chip" href="javascript:void(0)" data-kw="' + w + '">' + w + '</a>';
  }).join("");

  /* ---------- 搜索历史（localStorage封装，去重、最新在前、最多10条） ---------- */
  function zytRenderHistory() {
    var list = zytGetStorage("searchHistory", []);
    histBlock.style.display = list.length ? "block" : "none";
    histEl.innerHTML = list.map(function (w) {
      return '<a class="zyt_chip" href="javascript:void(0)" data-kw="' + w + '">' + w + '</a>';
    }).join("");
  }

  function zytAddSearchHistory(kw) {
    if (!kw) return;
    var list = zytGetStorage("searchHistory", []);
    list = list.filter(function (w) { return w !== kw; });  /* 去重 */
    list.unshift(kw);                                       /* 最新在前 */
    if (list.length > 10) list.length = 10;
    zytSetStorage("searchHistory", list);
    zytRenderHistory();
  }

  /* 清空搜索历史 */
  document.getElementById("zytClearHistory").addEventListener("click", function () {
    zytSetStorage("searchHistory", []);
    zytRenderHistory();
    zytToast("已清空搜索历史");
  });

  /* ---------- 执行搜索（saveHistory为true时写入历史） ---------- */
  function zytDoSearch(kw, saveHistory) {
    kw = (kw || "").trim();
    if (saveHistory) {
      input.value = kw;
      zytAddSearchHistory(kw);
    }
    if (!kw) {
      gridEl.innerHTML = zytEmptyHTML("输入关键词开始搜索");
      return;
    }
    /* 关键词搜索走后端接口（zytRequest 返回 data，含 total/list） */
    zytRequest("/api/videos/search?kw=" + encodeURIComponent(kw) + "&page=1&size=50")
      .then(function (data) {
        var list = (data && data.list) || [];
        gridEl.innerHTML = list.length ? list.map(zytCardHTML).join("")
          : zytEmptyHTML("没有找到相关内容");
      })
      .catch(function () {
        gridEl.innerHTML = zytEmptyHTML("搜索失败，请稍后重试");
      });
  }

  /* 热门搜索 / 搜索历史 chips 点击（事件委托） */
  function zytBindChips(el) {
    el.addEventListener("click", function (e) {
      var chip = e.target.closest ? e.target.closest(".zyt_chip") : null;
      if (!chip) return;
      zytDoSearch(chip.getAttribute("data-kw"), true);
    });
  }
  zytBindChips(hotEl);
  zytBindChips(histEl);

  /* 搜索按钮 / 回车 */
  document.getElementById("zytSearchBtn").addEventListener("click", function () {
    zytDoSearch(input.value, true);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.keyCode === 13) zytDoSearch(input.value, true);
  });

  /* 输入框实时过滤（300ms防抖，仅渲染结果不写入历史） */
  input.addEventListener("input", function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      zytDoSearch(input.value, false);
    }, 300);
  });

  zytRenderHistory();

  /* URL带?kw=xxx时自动执行一次搜索，否则显示默认提示 */
  var urlKw = zytQueryString("kw");
  if (urlKw) {
    zytDoSearch(urlKw, true);
  } else {
    gridEl.innerHTML = zytEmptyHTML("输入关键词开始搜索");
  }
})();
