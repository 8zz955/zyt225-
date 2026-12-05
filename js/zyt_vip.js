/* ============================================================
   文件名: zyt_vip.js
   说明: 芒果TV移动端网站 - 会员页脚本（会员包页签/套餐切换/动态续费说明/协议勾选/活动图关闭/深色TabBar）
   作者: zyt  学号: XXXXXXXX
   时间: 2026-12-04
   ============================================================ */

(function () {
  /* ---------- 头部搜索图标（点击提示建设中） ---------- */
  var searchBtn = document.getElementById("zytVipSearch");
  searchBtn.innerHTML = ZYT_ICONS.search;
  searchBtn.addEventListener("click", function () { zytToast("搜索功能建设中"); });

  /* ---------- 点击续费：未登录跳登录页 ---------- */
  document.getElementById("zytVipRenew").addEventListener("click", function () {
    if (!zytCurrentUser()) {
      zytToast("请先登录");
      setTimeout(function () { location.href = "login.html"; }, 600);
    } else {
      zytToast("续费成功");
    }
  });

  /* ================= 会员包页签（会员/SVIP/超品俱乐部/全屏会员，带副标题） ================= */
  var vipTabs = [
    { name: "会员",       sub: "" },
    { name: "SVIP",      sub: "SVIP剧场免费看" },
    { name: "超品俱乐部", sub: "内容全免费" },
    { name: "全屏会员",   sub: "电视端也能用" }
  ];
  var curTab = 0;
  var tabsEl = document.getElementById("zytVipTabs");
  var fitEl = document.getElementById("zytVipFit");

  function zytRenderVipTabs() {
    tabsEl.innerHTML = vipTabs.map(function (t, i) {
      return '<span class="zyt_vip_tab' + (i === curTab ? " zyt_active" : "") + '" data-i="' + i + '">' +
        t.name + (t.sub ? '<em>' + t.sub + '</em>' : '') + '</span>';
    }).join("");
    /* 切换页签联动"适用设备"说明 */
    fitEl.textContent = ["适用手机/Pad/电脑", "适用手机/Pad/电脑/电视", "全场内容免费看", "适用电视/平板"][curTab];
  }
  tabsEl.addEventListener("click", function (e) {
    var tab = e.target.closest(".zyt_vip_tab");
    if (!tab) return;
    curTab = Number(tab.getAttribute("data-i"));
    zytRenderVipTabs();
  });
  zytRenderVipTabs();

  /* ================= 套餐卡（三列，默认连续包季选中，切换联动续费说明） ================= */
  var plans = [
    { name: "连续包季", price: 43,  old: 63,  note: "到期前自动续费63元/季，可随时取消。" },
    { name: "连续包月", price: 19,  old: 22,  note: "到期前自动续费22元/月，可随时取消。" },
    { name: "连续包年", price: 148, old: 248, note: "到期前自动续费248元/年，可随时取消。" }
  ];
  var curPlan = 0;
  var plansEl = document.getElementById("zytVipPlans");
  var noteEl = document.getElementById("zytVipNote");

  function zytRenderPlans() {
    plansEl.innerHTML = plans.map(function (p, i) {
      return '<div class="zyt_vip_plan' + (i === curPlan ? " zyt_active" : "") + '" data-i="' + i + '">' +
        '<p class="zyt_plan_name">' + p.name + '</p>' +
        '<p class="zyt_plan_price">¥' + p.price + '</p>' +
        '<p class="zyt_plan_old">¥' + p.old + '</p></div>';
    }).join("");
    noteEl.textContent = plans[curPlan].note;
  }
  plansEl.addEventListener("click", function (e) {
    var plan = e.target.closest(".zyt_vip_plan");
    if (!plan) return;
    curPlan = Number(plan.getAttribute("data-i"));
    zytRenderPlans();
  });
  zytRenderPlans();

  /* ---------- 立即抢购：未登录先提示并跳登录页，已登录提示开通成功 ---------- */
  document.getElementById("zytVipBuy").addEventListener("click", function () {
    if (!zytCurrentUser()) {
      zytToast("请先登录");
      setTimeout(function () { location.href = "login.html"; }, 600);
    } else {
      zytToast("开通成功");
    }
  });

  /* ---------- 协议圆圈勾选切换 ---------- */
  var circle = document.getElementById("zytVipCircle");
  circle.addEventListener("click", function () {
    circle.classList.toggle("zyt_checked");
  });

  /* ---------- 底部活动图关闭 ---------- */
  document.getElementById("zytVipActClose").addEventListener("click", function () {
    document.getElementById("zytVipAct").style.display = "none";
  });

  /* ================= 底部TabBar（深色） ================= */
  zytRenderTabbar("vip", true);
})();
