/* ============================================================
   文件名: zyt_admin_categories.js
   说明: 芒果TV移动端网站 - 后台分类管理（分页列表/新增编辑模态框/删除，被视频引用时后端返回 code:1 并 toast 提示）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

var zytAdmCatPage = 1;       // 当前页码
var zytAdmCatSize = 10;      // 每页条数
var zytAdmCatList = [];      // 当前页分类数据
var zytAdmCatEditId = null;  // 编辑中的分类 id（null 表示新增）

// 加载分类分页列表
function zytAdmLoadCats() {
  zytAdmRequest("/api/admin/categories", {
    params: { page: zytAdmCatPage, size: zytAdmCatSize }
  }).then(function (data) {
    zytAdmCatList = (data && data.list) || [];
    zytAdmRenderCatTable(zytAdmCatList);
    zytAdmRenderPager("zytAdmCatPager", zytAdmCatPage, zytAdmCatSize, (data && data.total) || 0, function (p) {
      zytAdmCatPage = p;
      zytAdmLoadCats();
    });
  }).catch(function (err) {
    zytAdmToast(err.message || "分类列表请求失败", "error");
  });
}

// 渲染分类表格
function zytAdmRenderCatTable(list) {
  var tbody = document.getElementById("zytAdmCatTbody");
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = '<tr><td class="zyt_adm_empty" colspan="5">暂无分类数据</td></tr>';
    return;
  }
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    html += '<tr>'
      + '<td>' + c.id + '</td>'
      + '<td>' + zytAdmEsc(c.name) + '</td>'
      + '<td>' + (c.sort === null || c.sort === undefined ? 0 : zytAdmEsc(c.sort)) + '</td>'
      + '<td>' + (Number(c.status) === 0
        ? '<span class="zyt_adm_tag zyt_adm_tag_off">隐藏</span>'
        : '<span class="zyt_adm_tag zyt_adm_tag_on">显示</span>') + '</td>'
      + '<td class="zyt_adm_actions">'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_ghost" data-act="edit" data-id="' + c.id + '">编辑</button>'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_danger" data-act="del" data-id="' + c.id + '">删除</button>'
      + '</td></tr>';
  }
  tbody.innerHTML = html;
}

// 打开分类模态框：cat 为空表示新增
function zytAdmOpenCatModal(cat) {
  zytAdmCatEditId = cat ? cat.id : null;
  document.getElementById("zytAdmCName").value = cat && cat.name ? cat.name : "";
  document.getElementById("zytAdmCSort").value = cat && cat.sort !== null && cat.sort !== undefined ? cat.sort : "";
  document.getElementById("zytAdmCStatus").value = cat && Number(cat.status) === 0 ? "0" : "1";
  document.getElementById("zytAdmCatModalTitle").textContent = cat ? "编辑分类 #" + cat.id : "新增分类";
  zytAdmMarkError(document.getElementById("zytAdmCName"), false);
  zytAdmOpenModal("zytAdmModalCat");
}

// 保存分类（新增 POST / 编辑 PUT），必填：名称
function zytAdmSaveCat() {
  var name = document.getElementById("zytAdmCName");
  zytAdmMarkError(name, !name.value.trim());
  if (!name.value.trim()) {
    zytAdmToast("请填写分类名称", "warn");
    return;
  }
  var body = {
    name: name.value.trim(),
    sort: Math.round(zytAdmNum("zytAdmCSort")),
    status: Number(document.getElementById("zytAdmCStatus").value) === 0 ? 0 : 1
  };
  var req = zytAdmCatEditId
    ? zytAdmRequest("/api/admin/categories/" + zytAdmCatEditId, { method: "PUT", body: body })
    : zytAdmRequest("/api/admin/categories", { method: "POST", body: body });
  req.then(function () {
    zytAdmToast(zytAdmCatEditId ? "分类修改成功" : "分类新增成功", "success");
    zytAdmCloseModal("zytAdmModalCat");
    zytAdmLoadCats();
  }).catch(function (err) {
    zytAdmToast(err.message || "保存失败", "error");
  });
}

// 删除分类（确认后 DELETE；被视频引用时后端返回 code:1，将 message toast 出来）
function zytAdmDelCat(id) {
  var hit = null;
  for (var i = 0; i < zytAdmCatList.length; i++) {
    if (Number(zytAdmCatList[i].id) === Number(id)) { hit = zytAdmCatList[i]; break; }
  }
  zytAdmConfirm("确定删除分类「" + (hit ? hit.name : "#" + id) + "」吗？").then(function (ok) {
    if (!ok) return;
    zytAdmRequest("/api/admin/categories/" + id, { method: "DELETE" }).then(function () {
      zytAdmToast("删除成功", "success");
      if (zytAdmCatList.length <= 1 && zytAdmCatPage > 1) zytAdmCatPage--;
      zytAdmLoadCats();
    }).catch(function (err) {
      // code:1（如：该分类下仍有视频）等业务错误统一 toast 后端 message
      zytAdmToast(err.message || "删除失败", "error");
    });
  });
}

/* ---------- 事件绑定 ---------- */
(function zytAdmBindCats() {
  var add = document.getElementById("zytAdmCatAdd");
  if (add) add.addEventListener("click", function () { zytAdmOpenCatModal(null); });

  var save = document.getElementById("zytAdmCatSave");
  if (save) save.addEventListener("click", zytAdmSaveCat);

  var tbody = document.getElementById("zytAdmCatTbody");
  if (tbody) {
    tbody.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      if (!btn) return;
      var id = Number(btn.getAttribute("data-id"));
      if (btn.getAttribute("data-act") === "edit") {
        for (var i = 0; i < zytAdmCatList.length; i++) {
          if (Number(zytAdmCatList[i].id) === id) { zytAdmOpenCatModal(zytAdmCatList[i]); return; }
        }
      } else {
        zytAdmDelCat(id);
      }
    });
  }
})();

// 注册页面切换钩子
zytAdmRegisterPage("categories", zytAdmLoadCats);
