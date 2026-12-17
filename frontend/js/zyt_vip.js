/* ============================================================
   文件名: zyt_vip.js
   说明: 芒果TV移动端网站 - 会员页脚本（登录用户名注入/套餐选项卡切换/价格卡选中切换/按钮与快捷入口提示/深色金色TabBar）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

(function () {
  /* ---------- 顶部搜索图标注入（金色放大镜，链接跳 search.html） ---------- */
  document.getElementById("zytVipSearch").innerHTML = ZYT_ICONS.search;

  /* ---------- 用户名注入：取登录态 zyt_token 的昵称/用户名，未登录显示参考图默认名 ---------- */
  function zytInjectVipUser() {
    var user = zytCurrentUser();
    document.getElementById("zytVipName").textContent =
      (user && (user.nickname || user.username)) || "nezhyt";
  }
  zytInjectVipUser();

  /* ---------- 套餐选项卡切换：仅切换选中态，内容区不变 ---------- */
  function zytBindVipTabs() {
    var tabsEl = document.getElementById("zytVipTabs");
    tabsEl.addEventListener("click", function (e) {
      var tab = e.target.closest(".zyt_vip_tab");
      if (!tab) return;
      var list = tabsEl.querySelectorAll(".zyt_vip_tab");
      for (var i = 0; i < list.length; i++) list[i].classList.remove("zyt_active");
      tab.classList.add("zyt_active");
    });
  }
  zytBindVipTabs();

  /* ---------- 价格卡选中切换：点击卡片换金色描边选中样式 ---------- */
  function zytBindVipPlans() {
    var plansEl = document.getElementById("zytVipPlans");
    plansEl.addEventListener("click", function (e) {
      var plan = e.target.closest(".zyt_vip_plan");
      if (!plan) return;
      var list = plansEl.querySelectorAll(".zyt_vip_plan");
      for (var i = 0; i < list.length; i++) list[i].classList.remove("zyt_active");
      plan.classList.add("zyt_active");
    });
  }
  zytBindVipPlans();

  /* ---------- 点击续费：toast 提示（正式环境方可续费） ---------- */
  document.getElementById("zytVipRenew").addEventListener("click", function () {
    zytToast(zytCurrentUser() ? "请在正式环境完成续费" : "请先登录");
  });

  /* ---------- 立即抢购：toast 提示 ---------- */
  document.getElementById("zytVipBuy").addEventListener("click", function () {
    zytToast(zytCurrentUser() ? "请在正式环境完成抢购" : "请先登录");
  });

  /* ---------- 《会员服务协议》点击提示 ---------- */
  document.getElementById("zytVipAgree").addEventListener("click", function () {
    zytToast("《会员服务协议》详情建设中");
  });

  /* ---------- 快捷入口：查资产/兑福利/升等级/换装扮 点击 toast ---------- */
  var quickItems = document.querySelectorAll(".zyt_vip_quick_item");
  for (var i = 0; i < quickItems.length; i++) {
    quickItems[i].addEventListener("click", function () {
      zytToast(this.getAttribute("data-name") + "功能建设中");
    });
  }

  /* ---------- 底部TabBar：深色底 + 金色选中（第三参为主题定制，不影响其他页面默认橙色） ---------- */
  zytRenderTabbar("vip", true, { accent: "#e9b969", bg: "#1a1208", text: "#c9bda8" });
})();
