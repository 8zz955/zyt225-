/* ============================================================
   文件名: zyt_admin_dashboard.js
   说明: 芒果TV移动端网站 - 后台仪表盘（统计卡片 + ECharts 分类柱状图/近7天趋势折线图，数据全部来自接口）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

var zytAdmBarChart = null;      // 分类视频数量柱状图实例
var zytAdmLineChart = null;     // 近7天观看趋势折线图实例
var zytAdmResizeBound = false;  // 窗口 resize 监听只绑一次

// 仪表盘初始化：拉取统计总览并渲染卡片与图表
function zytAdmDashboardInit() {
  zytAdmRequest("/api/admin/stat/overview").then(function (data) {
    data = data || {};
    var totals = data.totals || {};
    zytAdmSetStat("zytAdmStatUsers", totals.users);
    zytAdmSetStat("zytAdmStatVideos", totals.videos);
    zytAdmSetStat("zytAdmStatFavs", totals.favorites);
    zytAdmSetStat("zytAdmStatPlays", totals.plays_sum);
    zytAdmRenderCharts(data.categoryStats || [], data.trend || []);
  }).catch(function (err) {
    zytAdmToast(err.message || "统计接口请求失败", "error");
  });
}

// 填充单个统计卡片数值
function zytAdmSetStat(id, val) {
  var el = document.getElementById(id);
  if (el) el.textContent = zytAdmFmtNum(val);
}

// 渲染两张 ECharts 图表（每次进入页面重新 init，保证容器尺寸正确）
function zytAdmRenderCharts(categoryStats, trend) {
  if (typeof echarts === "undefined") {
    zytAdmToast("本地图表组件 echarts.min.js 加载失败", "error");
    return;
  }
  var barEl = document.getElementById("zytAdmChartBar");
  var lineEl = document.getElementById("zytAdmChartLine");
  if (!barEl || !lineEl) return;

  // 柱状图：各分类视频数量
  if (zytAdmBarChart) { zytAdmBarChart.dispose(); zytAdmBarChart = null; }
  zytAdmBarChart = echarts.init(barEl);
  zytAdmBarChart.setOption({
    tooltip: { trigger: "axis" },
    grid: { left: 42, right: 20, top: 32, bottom: 34 },
    xAxis: {
      type: "category",
      data: categoryStats.map(function (c) { return c.name; }),
      axisLabel: { color: "#66708a", interval: 0, rotate: categoryStats.length > 6 ? 30 : 0 },
      axisLine: { lineStyle: { color: "#dfe3ea" } },
      axisTick: { show: false }
    },
    yAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: { color: "#8a93a6" },
      splitLine: { lineStyle: { color: "#f0f2f7" } }
    },
    series: [{
      name: "视频数量",
      type: "bar",
      barMaxWidth: 34,
      data: categoryStats.map(function (c) { return c.count; }),
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: "#ffa14d" },
          { offset: 1, color: "#ff7b29" }
        ])
      }
    }]
  });

  // 折线图：近7天观看趋势（date 为 MM-DD）
  if (zytAdmLineChart) { zytAdmLineChart.dispose(); zytAdmLineChart = null; }
  zytAdmLineChart = echarts.init(lineEl);
  zytAdmLineChart.setOption({
    tooltip: { trigger: "axis" },
    grid: { left: 42, right: 24, top: 32, bottom: 34 },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: trend.map(function (t) { return t.date; }),
      axisLabel: { color: "#66708a" },
      axisLine: { lineStyle: { color: "#dfe3ea" } },
      axisTick: { show: false }
    },
    yAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: { color: "#8a93a6" },
      splitLine: { lineStyle: { color: "#f0f2f7" } }
    },
    series: [{
      name: "观看次数",
      type: "line",
      smooth: true,
      symbolSize: 7,
      data: trend.map(function (t) { return t.count; }),
      itemStyle: { color: "#ff7b29" },
      lineStyle: { width: 3, color: "#ff7b29" },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: "rgba(255,123,41,0.28)" },
          { offset: 1, color: "rgba(255,123,41,0.02)" }
        ])
      }
    }]
  });

  // 图表随窗口缩放自适应（只绑定一次）
  if (!zytAdmResizeBound) {
    zytAdmResizeBound = true;
    window.addEventListener("resize", function () {
      if (zytAdmBarChart) zytAdmBarChart.resize();
      if (zytAdmLineChart) zytAdmLineChart.resize();
    });
  }
}

// 注册到页面切换钩子：每次切到仪表盘都重新拉取最新数据
zytAdmRegisterPage("dashboard", zytAdmDashboardInit);
