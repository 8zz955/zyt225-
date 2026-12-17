/* ============================================================
   文件名: zyt_ai.js
   说明: 芒果TV移动端网站 - AI助手页脚本（欢迎语/快捷提问/气泡渲染/会话历史本地保存，调 /api/ai/chat）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-09
   ============================================================ */
(function () {
  var chatBox = document.getElementById("zytAiChat");
  var input = document.getElementById("zytAiInput");
  var sendBtn = document.getElementById("zytAiSend");
  var clearBtn = document.getElementById("zytAiClear");

  /* 会话历史（localStorage 按用户隔离，最多保留 20 条） */
  var user = zytCurrentUser();
  var storeKey = "ai_chat_" + (user && user.username ? user.username : "guest");
  var history = zytGetStorage(storeKey, []);
  if (history.length > 20) history = history.slice(history.length - 20);

  var AI_ICON = '<i>AI</i>';
  var USER_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';

  /* 欢迎语 + 快捷提问 */
  var WELCOME = "你好呀，我是小芒 🍊 你的观剧小助手～可以让我帮你推荐好剧、聊剧情、解答会员问题。今晚想看点什么？";
  var CHIPS = ["推荐几部热播剧", "今晚看什么好？", "会员有什么权益", "帮我找治愈系综艺"];

  /* HTML 转义，防止消息内容注入 */
  function zytEscape(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* 渲染一条消息（role: ai | user） */
  function zytAddBubble(role, text, withChips) {
    var row = document.createElement("div");
    row.className = "zyt_ai_row" + (role === "user" ? " zyt_ai_row_user" : "");
    var avatarCls = role === "user" ? "zyt_ai_avatar_user" : "zyt_ai_avatar";
    row.innerHTML =
      '<span class="' + avatarCls + '">' + (role === "user" ? USER_ICON : AI_ICON) + "</span>" +
      '<div class="zyt_ai_bubble">' + (role === "ai" && withChips ? '<div class="zyt_ai_welcome"><b>小芒AI助手</b>' + zytEscape(text) + '</div>' : zytEscape(text)) +
      (withChips ? '<div class="zyt_ai_chips">' + CHIPS.map(function (c) { return '<button class="zyt_ai_chip">' + zytEscape(c) + "</button>"; }).join("") + "</div>" : "") +
      "</div>";
    chatBox.appendChild(row);
    chatBox.scrollTop = chatBox.scrollHeight;
    return row;
  }

  /* 打字中占位（返回气泡节点供后续填充） */
  function zytShowTyping() {
    var row = zytAddBubble("ai", "");
    row.querySelector(".zyt_ai_bubble").innerHTML = '<span class="zyt_ai_typing"><i></i><i></i><i></i></span>';
    return row;
  }

  /* 渲染全部历史（刷新/重进保留） */
  function zytRenderHistory() {
    chatBox.innerHTML = "";
    if (!history.length) {
      zytAddBubble("ai", WELCOME, true);
      return;
    }
    history.forEach(function (m) { zytAddBubble(m.role, m.text); });
  }

  /* 保存历史 */
  function zytSaveChat(role, text) {
    history.push({ role: role, text: text });
    if (history.length > 20) history = history.slice(history.length - 20);
    zytSetStorage(storeKey, history);
  }

  /* 发送一条消息 */
  var sending = false;
  function zytSend(text) {
    text = String(text || "").trim();
    if (!text || sending) return;
    var u = zytCurrentUser();
    if (!(u && u.token)) {
      zytToast("请先登录");
      setTimeout(function () {
        location.href = "login.html?back=" + encodeURIComponent("ai.html");
      }, 600);
      return;
    }
    /* 首次真实提问时移除欢迎胶囊 */
    if (chatBox.querySelector(".zyt_ai_chips")) {
      chatBox.querySelector(".zyt_ai_chips").remove();
    }
    zytAddBubble("user", text);
    zytSaveChat("user", text);
    input.value = "";
    sending = true;
    sendBtn.disabled = true;
    var typingRow = zytShowTyping();

    /* 携带最近 6 轮上下文，接口失败时给出兜底回复 */
    var context = history.slice(-7, -1).map(function (m) {
      return { role: m.role === "ai" ? "assistant" : "user", content: m.text };
    });
    zytRequest("/api/ai/chat", { method: "POST", body: { message: text, history: context } })
      .then(function (data) {
        sending = false;
        sendBtn.disabled = false;
        var reply = (data && data.reply) || "我好像走神了，再问一次好吗～";
        typingRow.querySelector(".zyt_ai_bubble").textContent = reply;
        chatBox.scrollTop = chatBox.scrollHeight;
        zytSaveChat("ai", reply);
      })
      .catch(function (err) {
        sending = false;
        sendBtn.disabled = false;
        var reply = err.message || "AI 助手暂时不可用，请稍后再试～";
        typingRow.querySelector(".zyt_ai_bubble").textContent = reply;
        chatBox.scrollTop = chatBox.scrollHeight;
        zytSaveChat("ai", reply);
      });
  }

  /* 事件：发送按钮 / 回车 / 快捷胶囊 / 清空会话 */
  sendBtn.addEventListener("click", function () { zytSend(input.value); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") zytSend(input.value);
  });
  chatBox.addEventListener("click", function (e) {
    var chip = e.target.closest(".zyt_ai_chip");
    if (chip) zytSend(chip.textContent);
  });
  clearBtn.addEventListener("click", function () {
    history = [];
    zytSetStorage(storeKey, history);
    zytRenderHistory();
    zytToast("会话已清空");
  });

  /* 初始化 */
  zytRenderHistory();
  input.focus();
})();
