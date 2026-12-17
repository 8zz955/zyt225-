/* ============================================================
   文件名: zyt_mall.js
   说明: 芒果TV移动端网站 - 周边商城页脚本（页签/商品横滑/迷你页签/chips/图标网格/热门明星/今日爆品）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-04
   ============================================================ */

(function () {
  /* ---------- 头部图标：搜索 + 购物袋 ---------- */
  document.getElementById("zytMallSearchIcon").innerHTML = ZYT_ICONS.search;
  var bagBtn = document.getElementById("zytMallBag");
  bagBtn.innerHTML = ZYT_ICONS.mall;
  bagBtn.addEventListener("click", function () { zytToast("购物袋功能建设中"); });

  /* ================= 页签行（选中橙色粗体下划线） ================= */
  var curTab = 0;
  var tabsEl = document.getElementById("zytMallTabs");

  function zytRenderMallTabs() {
    tabsEl.innerHTML = ZYT_DATA.mallTabs.map(function (t, i) {
      return '<span class="zyt_mall_tab' + (i === curTab ? " zyt_active" : "") + '" data-i="' + i + '">' + t + '</span>';
    }).join("");
  }
  tabsEl.addEventListener("click", function (e) {
    var tab = e.target.closest(".zyt_mall_tab");
    if (!tab) return;
    curTab = Number(tab.getAttribute("data-i"));
    zytRenderMallTabs();
  });
  zytRenderMallTabs();

  /* ================= 购买逻辑：未登录提示并跳登录页，已登录提示加入购物车 ================= */
  function zytBuy() {
    if (!zytCurrentUser()) {
      zytToast("请先登录");
      setTimeout(function () { location.href = "login.html"; }, 600);
    } else {
      zytToast("已加入购物车");
    }
  }

  /* ================= 商品横滑卡 ================= */
  var goodsEl = document.getElementById("zytGoods");
  goodsEl.innerHTML = ZYT_DATA.mallGoods.map(function (g) {
    return '<div class="zyt_goods_card">' +
      '<img class="zyt_goods_img" src="' + g.img + '" alt="' + g.name + '">' +
      '<p class="zyt_goods_name">' + g.name + '</p>' +
      '<div class="zyt_goods_row">' +
      '<span class="zyt_price">¥' + g.price + '</span>' +
      '<button class="zyt_goods_buy">购买</button></div></div>';
  }).join("");
  goodsEl.addEventListener("click", function (e) {
    if (e.target.closest(".zyt_goods_card")) zytBuy();
  });

  /* ================= 迷你页签行 ================= */
  var miniTabs = ["游戏画室", "明星周边"];
  var curMini = 0;
  var miniEl = document.getElementById("zytMallMiniTabs");

  function zytRenderMiniTabs() {
    miniEl.innerHTML = miniTabs.map(function (t, i) {
      return '<span class="zyt_mall_minitab' + (i === curMini ? " zyt_active" : "") + '" data-i="' + i + '">' + t + '</span>';
    }).join('<i class="zyt_minitab_divider"></i>');
  }
  miniEl.addEventListener("click", function (e) {
    var tab = e.target.closest(".zyt_mall_minitab");
    if (!tab) return;
    curMini = Number(tab.getAttribute("data-i"));
    zytRenderMiniTabs();
  });
  zytRenderMiniTabs();

  /* ================= chips 行（点击提示名称） ================= */
  var mallChips = ["抽卡&拼卡", "芒芒赏", "0元票根", "学分俱乐部"];
  var chipsEl = document.getElementById("zytMallChips");
  chipsEl.innerHTML = mallChips.map(function (c) {
    return '<span class="zyt_chip" data-name="' + c + '">' + c + '</span>';
  }).join("");
  chipsEl.addEventListener("click", function (e) {
    var chip = e.target.closest(".zyt_chip");
    if (chip) zytToast(chip.getAttribute("data-name"));
  });

  /* ================= 图标网格 5列（点击提示名称） ================= */
  var iconsEl = document.getElementById("zytMallIcons");
  iconsEl.innerHTML = ZYT_DATA.mallIcons.map(function (ic) {
    return '<div class="zyt_mall_icon" data-name="' + ic.name + '">' +
      '<img src="' + ic.img + '" alt="' + ic.name + '">' +
      '<span>' + ic.name + '</span></div>';
  }).join("");
  iconsEl.addEventListener("click", function (e) {
    var icon = e.target.closest(".zyt_mall_icon");
    if (icon) zytToast(icon.getAttribute("data-name"));
  });

  /* ================= 热门明星横滑 ================= */
  document.getElementById("zytStars").innerHTML = ZYT_DATA.mallStars.map(function (s) {
    return '<div class="zyt_star_card">' +
      '<img src="' + s.img + '" alt="' + s.name + '">' +
      '<span>' + s.name + '</span></div>';
  }).join("");

  /* ================= 今日爆品：一行三张宽图卡（与视频一致，用同系列周边商品） ================= */
  var hotEl = document.getElementById("zytHotGoods");
  hotEl.innerHTML = ZYT_DATA.mallGoods.map(function (g) {
    return '<div class="zyt_hot_card">' +
      '<img class="zyt_hot_img" src="' + g.img + '" alt="' + g.name + '">' +
      '<p class="zyt_goods_name">' + g.name + '</p>' +
      '<div class="zyt_goods_row">' +
      '<span class="zyt_price">¥' + g.price + '</span>' +
      '<button class="zyt_goods_buy">购买</button></div></div>';
  }).join("");
  hotEl.addEventListener("click", function (e) {
    if (e.target.closest(".zyt_hot_card")) zytBuy();
  });

  /* ================= 底部TabBar ================= */
  zytRenderTabbar("mall");
})();
