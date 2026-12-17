/* ============================================================
   文件名: zyt_admin_users.js
   说明: 芒果TV移动端网站 - 后台用户管理（分页列表/防抖搜索/新增编辑模态框/密码SHA-256/删除）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

var zytAdmUserPage = 1;        // 当前页码
var zytAdmUserSize = 10;       // 每页条数
var zytAdmUserKw = "";         // 搜索关键词
var zytAdmUserList = [];       // 当前页用户数据
var zytAdmUserEditId = null;   // 编辑中的用户 id（null 表示新增）

// 加载用户分页列表
function zytAdmLoadUsers() {
  zytAdmRequest("/api/admin/users", {
    params: { page: zytAdmUserPage, size: zytAdmUserSize, kw: zytAdmUserKw }
  }).then(function (data) {
    zytAdmUserList = (data && data.list) || [];
    zytAdmRenderUserTable(zytAdmUserList);
    zytAdmRenderPager("zytAdmUserPager", zytAdmUserPage, zytAdmUserSize, (data && data.total) || 0, function (p) {
      zytAdmUserPage = p;
      zytAdmLoadUsers();
    });
  }).catch(function (err) {
    zytAdmToast(err.message || "用户列表请求失败", "error");
  });
}

// 渲染用户表格（列表不含密码字段）
function zytAdmRenderUserTable(list) {
  var tbody = document.getElementById("zytAdmUserTbody");
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = '<tr><td class="zyt_adm_empty" colspan="7">暂无用户数据</td></tr>';
    return;
  }
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    var avatar = u.avatar
      ? '<img class="zyt_adm_avatar" src="' + zytAdmEsc(zytAdmImgSrc(u.avatar)) + '" alt="头像" onerror="this.style.visibility=\'hidden\'">'
      : '<span class="zyt_adm_avatar_fallback">' + zytAdmEsc((u.nickname || u.username || "?").trim().charAt(0).toUpperCase()) + '</span>';
    html += '<tr>'
      + '<td>' + u.id + '</td>'
      + '<td>' + avatar + '</td>'
      + '<td>' + zytAdmEsc(u.username) + '</td>'
      + '<td>' + zytAdmEsc(u.nickname || "-") + '</td>'
      + '<td>' + (u.is_admin === true || Number(u.is_admin) === 1
        ? '<span class="zyt_adm_tag zyt_adm_tag_on">管理员</span>'
        : '<span class="zyt_adm_tag zyt_adm_tag_off">普通用户</span>') + '</td>'
      + '<td>' + (u.created_at ? zytAdmEsc(u.created_at) : "-") + '</td>'
      + '<td class="zyt_adm_actions">'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_ghost" data-act="edit" data-id="' + u.id + '">编辑</button>'
      + '<button type="button" class="zyt_adm_btn zyt_adm_btn_sm zyt_adm_btn_danger" data-act="del" data-id="' + u.id + '">删除</button>'
      + '</td></tr>';
  }
  tbody.innerHTML = html;
}

// 打开用户模态框：user 为空表示新增
function zytAdmOpenUserModal(user) {
  zytAdmUserEditId = user ? user.id : null;
  var usernameEl = document.getElementById("zytAdmUUsername");
  usernameEl.value = user && user.username ? user.username : "";
  usernameEl.disabled = !!user; // 编辑时用户名不可改
  document.getElementById("zytAdmUNickname").value = user && user.nickname ? user.nickname : "";
  document.getElementById("zytAdmUAvatar").value = user && user.avatar ? user.avatar : "";
  document.getElementById("zytAdmUAdmin").checked = !!(user && (user.is_admin === true || Number(user.is_admin) === 1));
  var pwd = document.getElementById("zytAdmUPwd");
  pwd.value = "";
  document.getElementById("zytAdmUPwdLabel").className = "zyt_adm_label" + (user ? "" : " zyt_adm_req");
  document.getElementById("zytAdmUPwdTip").textContent = user
    ? "留空表示不修改密码；填写则至少 6 位，提交时前端以 SHA-256 加密传输"
    : "新增用户必填，至少 6 位，提交时前端以 SHA-256 加密传输";
  document.getElementById("zytAdmUserModalTitle").textContent = user ? "编辑用户 #" + user.id : "新增用户";
  zytAdmMarkError(usernameEl, false);
  zytAdmMarkError(pwd, false);
  zytAdmOpenModal("zytAdmModalUser");
}

// 保存用户（新增 POST / 编辑 PUT）；密码填写时先 SHA-256 转 hex 再提交
function zytAdmSaveUser() {
  var usernameEl = document.getElementById("zytAdmUUsername");
  var pwdEl = document.getElementById("zytAdmUPwd");
  var username = usernameEl.value.trim();
  var pwd = pwdEl.value;
  var bad = false;
  if (!zytAdmUserEditId) {
    zytAdmMarkError(usernameEl, !/^\w{3,16}$/.test(username));
    if (!/^\w{3,16}$/.test(username)) bad = true;
    if (pwd.length < 6) { zytAdmMarkError(pwdEl, true); bad = true; }
    else zytAdmMarkError(pwdEl, false);
  } else if (pwd && pwd.length < 6) {
    zytAdmMarkError(pwdEl, true);
    zytAdmToast("新密码至少 6 位", "warn");
    return;
  } else {
    zytAdmMarkError(pwdEl, false);
  }
  if (bad) {
    zytAdmToast("请检查用户名（3~16位字母/数字/下划线）与密码（至少6位）", "warn");
    return;
  }
  // 组装请求体：编辑时仅提交可改字段（nickname/avatar/is_admin，密码可选）
  var body = {
    nickname: document.getElementById("zytAdmUNickname").value.trim(),
    avatar: document.getElementById("zytAdmUAvatar").value.trim(),
    is_admin: document.getElementById("zytAdmUAdmin").checked ? 1 : 0
  };
  if (!zytAdmUserEditId) body.username = username;
  var req;
  if (pwd) {
    // 前端 crypto.subtle SHA-256 加密后再传
    req = zytAdmSha256Hex(pwd).then(function (hex) {
      body.password = hex;
      return zytAdmUserEditId
        ? zytAdmRequest("/api/admin/users/" + zytAdmUserEditId, { method: "PUT", body: body })
        : zytAdmRequest("/api/admin/users", { method: "POST", body: body });
    });
  } else {
    req = zytAdmUserEditId
      ? zytAdmRequest("/api/admin/users/" + zytAdmUserEditId, { method: "PUT", body: body })
      : zytAdmRequest("/api/admin/users", { method: "POST", body: body });
  }
  req.then(function () {
    zytAdmToast(zytAdmUserEditId ? "用户修改成功" : "用户新增成功", "success");
    zytAdmCloseModal("zytAdmModalUser");
    zytAdmLoadUsers();
  }).catch(function (err) {
    zytAdmToast(err.message || "保存失败", "error");
  });
}

// 删除用户（管理员账号前端直接拦截；后端再次校验）
function zytAdmDelUser(id) {
  var hit = null;
  for (var i = 0; i < zytAdmUserList.length; i++) {
    if (Number(zytAdmUserList[i].id) === Number(id)) { hit = zytAdmUserList[i]; break; }
  }
  if (hit && (hit.is_admin === true || Number(hit.is_admin) === 1)) {
    zytAdmToast("管理员账号不可删除", "warn");
    return;
  }
  zytAdmConfirm("确定删除用户「" + (hit ? hit.username : "#" + id) + "」吗？删除后不可恢复").then(function (ok) {
    if (!ok) return;
    zytAdmRequest("/api/admin/users/" + id, { method: "DELETE" }).then(function () {
      zytAdmToast("删除成功", "success");
      if (zytAdmUserList.length <= 1 && zytAdmUserPage > 1) zytAdmUserPage--;
      zytAdmLoadUsers();
    }).catch(function (err) {
      zytAdmToast(err.message || "删除失败", "error");
    });
  });
}

/* ---------- 事件绑定 ---------- */
(function zytAdmBindUsers() {
  var kw = document.getElementById("zytAdmUserKw");
  if (kw) {
    // 关键词搜索：300ms 防抖
    kw.addEventListener("input", zytAdmDebounce(function () {
      zytAdmUserKw = this.value.trim();
      zytAdmUserPage = 1;
      zytAdmLoadUsers();
    }, 300));
  }
  var add = document.getElementById("zytAdmUserAdd");
  if (add) add.addEventListener("click", function () { zytAdmOpenUserModal(null); });

  var save = document.getElementById("zytAdmUserSave");
  if (save) save.addEventListener("click", zytAdmSaveUser);

  var tbody = document.getElementById("zytAdmUserTbody");
  if (tbody) {
    tbody.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      if (!btn) return;
      var id = Number(btn.getAttribute("data-id"));
      if (btn.getAttribute("data-act") === "edit") {
        for (var i = 0; i < zytAdmUserList.length; i++) {
          if (Number(zytAdmUserList[i].id) === id) { zytAdmOpenUserModal(zytAdmUserList[i]); return; }
        }
      } else {
        zytAdmDelUser(id);
      }
    });
  }

  // 头像路径提示下拉选项
  var dl = document.getElementById("zytAdmAvatarList");
  if (dl) {
    var tips = ["images/zyt_p2_avatar.jpg", "images/logo_study.jpg", "images/m_i1.jpg", "images/m_i2.jpg", "images/m_i3.jpg", "images/m_i4.jpg", "images/m_i5.jpg"];
    var opts = "";
    for (var j = 0; j < tips.length; j++) opts += '<option value="' + tips[j] + '"></option>';
    dl.innerHTML = opts;
  }
})();

// 注册页面切换钩子
zytAdmRegisterPage("users", zytAdmLoadUsers);
