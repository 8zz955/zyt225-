/* ============================================================
   文件名: zyt_admin_videos.js
   说明: 芒果TV移动端网站 - 后台视频管理（分页列表/关键词防抖搜索/新增编辑模态框/删除）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

var zytAdmVideoPage = 1;       // 当前页码
var zytAdmVideoSize = 10;      // 每页条数
var zytAdmVideoKw = "";        // 搜索关键词
var zytAdmVideoList = [];      // 当前页视频数据
var zytAdmVideoCats = [];      // 分类下拉数据（来自 /api/categories）
var zytAdmVideoEditId = null;  // 编辑中的视频 id（null 表示新增）

// 封面路径提示下拉（项目 images/ 下已有图片，均为本地资源）
var ZYT_ADM_COVER_TIPS = [
  "images/card_gl.jpg", "images/card_hhyq.jpg", "images/card_hhyq2.jpg", "images/card_jc.jpg",
  "images/card_msd.jpg", "images/card_mzt.jpg", "images/card_tm.jpg",
  "images/c_bxc.jpg", "images/c_hhyq.jpg", "images/c_lc.jpg", "images/c_tjc.jpg", "images/c_xf.jpg",
  "images/d_byg.jpg", "images/d_cxe.jpg", "images/d_ycfy.jpg", "images/d_zb.jpg",
  "images/banner1.jpg", "images/banner2.jpg", "images/banner3.jpg", "images/banner4.jpg"
];

// 加载视频分页列表
function zytAdmLoadVideos() {
  zytAdmRequest("/api/admin/videos", {
    params: { page: zytAdmVideoPage, size: zytAdmVideoSize, kw: zytAdmVideoKw }
  }).then(function (data) {
    zytAdmVideoList = (data && data.list) || [];
    zytAdmRenderVideoTable(zytAdmVideoList);
    zytAdmRenderPager("zytAdmVideoPager", zytAdmVideoPage, zytAdmVideoSize, (data && data.total) || 0, function (p) {
      zytAdmVideoPage = p;
      zytAdmLoadVideos();
    });
  }).catch(function (err) {
    zytAdmToast(err.message || "视频列表请求失败", "error");
  });
  zytAdmLoadVideoCats();
}

// 拉取公开分类列表（表格分类名映射 + 新增/编辑下拉）
function zytAdmLoadVideoCats() {
  return zytAdmRequest("/api/categories").then(function (data) {
    zytAdmVideoCats = (data && data.list) || [];
    return zytAdmVideoCats;
  }).catch(function () { return []; });
}

// 按 id 取分类名
function zytAdmCatName(id) {
  for (var i = 0; i < zytAdmVideoCats.length; i++) {
    if (Number(zytAdmVideoCats[i].id) === Number(id)) return zytAdmVideoCats[i].name;
  }
  return "-";
}

// 渲染视频表格
function zytAdmRenderVideoTable(list) {
  var tbody = document.getElementById("zytAdmVideoTbody");
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = '<tr><td class="zyt_adm_empty" colspan="9">暂无视频数据</td></tr>';
    return;
  }
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var v = list[i];
    var cover = v.cover
      ? '<img class="zyt_adm_cover" src="' + zytAdmEsc(zytAdmImgSrc(v.cover)) + '" alt="封面" onerror="this.style.visibility=\'hidden\'">'
      : '<span class="zyt_adm_cover zyt_adm_cover_none">无</span>';
    var rec = (v.is_recommend === true || Number(v.is_recommend) === 1)
      ? '<span class="zyt_adm_tag zyt_adm_tag_on">推荐</span>'
      : '<span class="zyt_adm_tag zyt_adm_tag_off">普通</span>';
    html += '<tr>'
      + '<td>' + v.id + '</td>'
      + '<td>' + cover + '</td>'
      + '<td><div class="zyt_adm_vtitle" title="' + zytAdmEsc(v.title) + '">' + zytAdmEsc(v.title) + '</div>'
      + (v.sub ? '<div class="zyt_adm_vsub">' + zytAdmEsc(v.sub) + '</div>' : '') + '</td>'
      + '<td>' + zytAdmEsc(zytAdmCatName(v.category_id)) + '</td>'
      + '<td>' + (v.score === null || v.score === undefined || v.score === "" ? "-" : zytAdmEsc(v.score)) + '</td>'
      + '<td>' + (v.year ? zytAdmEsc(v.year) : "-") + ' / ' + (v.area ? zytAdmEsc(v.area) : "-") + '</td>'
      + '<td>' + zytAdmFmtNum(v.plays) + '</td>'
      + '<td>' + rec + '</td>'
      + '<td class="zyt_adm_actions">'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_ghost" data-act="edit" data-id="' + v.id + '">编辑</button>'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_danger" data-act="del" data-id="' + v.id + '">删除</button>'
      + '</td></tr>';
  }
  tbody.innerHTML = html;
}

// 打开视频模态框：video 为空表示新增
function zytAdmOpenVideoModal(video) {
  zytAdmVideoEditId = video ? video.id : null;
  var cid = document.getElementById("zytAdmVCid");
  var opts = '<option value="">请选择分类</option>';
  for (var i = 0; i < zytAdmVideoCats.length; i++) {
    opts += '<option value="' + zytAdmVideoCats[i].id + '">' + zytAdmEsc(zytAdmVideoCats[i].name) + '</option>';
  }
  cid.innerHTML = opts;
  cid.value = video && video.category_id ? String(video.category_id) : "";
  document.getElementById("zytAdmVTitle").value = video && video.title ? video.title : "";
  document.getElementById("zytAdmVSub").value = video && video.sub ? video.sub : "";
  document.getElementById("zytAdmVCover").value = video && video.cover ? video.cover : "";
  document.getElementById("zytAdmVBadge").value = video && video.badge ? video.badge : "";
  document.getElementById("zytAdmVScore").value = video && video.score !== null && video.score !== undefined ? video.score : "";
  document.getElementById("zytAdmVYear").value = video && video.year ? video.year : "";
  document.getElementById("zytAdmVArea").value = video && video.area ? video.area : "";
  document.getElementById("zytAdmVPlays").value = video && video.plays !== null && video.plays !== undefined ? video.plays : "";
  document.getElementById("zytAdmVActors").value = video && video.actors ? video.actors : "";
  document.getElementById("zytAdmVIntro").value = video && video.intro ? video.intro : "";
  document.getElementById("zytAdmVRec").checked = !!(video && (video.is_recommend === true || Number(video.is_recommend) === 1));
  document.getElementById("zytAdmVideoModalTitle").textContent = video ? "编辑视频 #" + video.id : "新增视频";
  zytAdmMarkError(cid, false);
  zytAdmMarkError(document.getElementById("zytAdmVTitle"), false);
  zytAdmOpenModal("zytAdmModalVideo");
}

// 保存视频（新增 POST / 编辑 PUT），必填：分类、标题
function zytAdmSaveVideo() {
  var cid = document.getElementById("zytAdmVCid");
  var title = document.getElementById("zytAdmVTitle");
  zytAdmMarkError(cid, !cid.value);
  zytAdmMarkError(title, !title.value.trim());
  if (!cid.value || !title.value.trim()) {
    zytAdmToast("请填写必填项：所属分类、标题", "warn");
    return;
  }
  var body = {
    category_id: Number(cid.value),
    title: title.value.trim(),
    sub: zytAdmVal("zytAdmVSub").trim(),
    cover: zytAdmVal("zytAdmVCover").trim(),
    badge: zytAdmVal("zytAdmVBadge").trim(),
    score: zytAdmNum("zytAdmVScore"),
    year: Math.round(zytAdmNum("zytAdmVYear")),
    area: zytAdmVal("zytAdmVArea").trim(),
    actors: zytAdmVal("zytAdmVActors").trim(),
    intro: zytAdmVal("zytAdmVIntro").trim(),
    plays: Math.round(zytAdmNum("zytAdmVPlays")),
    is_recommend: document.getElementById("zytAdmVRec").checked ? 1 : 0
  };
  var req = zytAdmVideoEditId
    ? zytAdmRequest("/api/admin/videos/" + zytAdmVideoEditId, { method: "PUT", body: body })
    : zytAdmRequest("/api/admin/videos", { method: "POST", body: body });
  req.then(function () {
    zytAdmToast(zytAdmVideoEditId ? "视频修改成功" : "视频新增成功", "success");
    zytAdmCloseModal("zytAdmModalVideo");
    zytAdmLoadVideos();
  }).catch(function (err) {
    zytAdmToast(err.message || "保存失败", "error");
  });
}

// 删除视频（确认后 DELETE）
function zytAdmDelVideo(id) {
  var hit = null;
  for (var i = 0; i < zytAdmVideoList.length; i++) {
    if (Number(zytAdmVideoList[i].id) === Number(id)) { hit = zytAdmVideoList[i]; break; }
  }
  zytAdmConfirm("确定删除视频「" + (hit ? hit.title : "#" + id) + "」吗？删除后不可恢复").then(function (ok) {
    if (!ok) return;
    zytAdmRequest("/api/admin/videos/" + id, { method: "DELETE" }).then(function () {
      zytAdmToast("删除成功", "success");
      if (zytAdmVideoList.length <= 1 && zytAdmVideoPage > 1) zytAdmVideoPage--;
      zytAdmLoadVideos();
    }).catch(function (err) {
      zytAdmToast(err.message || "删除失败", "error");
    });
  });
}

/* ---------- 事件绑定（脚本在 body 末尾加载，元素已就绪） ---------- */
(function zytAdmBindVideos() {
  var kw = document.getElementById("zytAdmVideoKw");
  if (kw) {
    // 关键词搜索：300ms 防抖，输入即查询
    kw.addEventListener("input", zytAdmDebounce(function () {
      zytAdmVideoKw = this.value.trim();
      zytAdmVideoPage = 1;
      zytAdmLoadVideos();
    }, 300));
  }
  var add = document.getElementById("zytAdmVideoAdd");
  if (add) add.addEventListener("click", function () { zytAdmOpenVideoModal(null); });

  var save = document.getElementById("zytAdmVideoSave");
  if (save) save.addEventListener("click", zytAdmSaveVideo);

  var tbody = document.getElementById("zytAdmVideoTbody");
  if (tbody) {
    // 表格操作按钮事件委托
    tbody.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      if (!btn) return;
      var id = Number(btn.getAttribute("data-id"));
      if (btn.getAttribute("data-act") === "edit") {
        for (var i = 0; i < zytAdmVideoList.length; i++) {
          if (Number(zytAdmVideoList[i].id) === id) { zytAdmOpenVideoModal(zytAdmVideoList[i]); return; }
        }
      } else {
        zytAdmDelVideo(id);
      }
    });
  }

  // 封面路径提示下拉选项
  var dl = document.getElementById("zytAdmCoverList");
  if (dl) {
    var opts = "";
    for (var j = 0; j < ZYT_ADM_COVER_TIPS.length; j++) opts += '<option value="' + ZYT_ADM_COVER_TIPS[j] + '"></option>';
    dl.innerHTML = opts;
  }
})();

// 注册页面切换钩子
zytAdmRegisterPage("videos", zytAdmLoadVideos);
