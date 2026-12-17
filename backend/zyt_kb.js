/* ============================================================
   文件名: zyt_kb.js
   说明: 芒果TV移动端网站 - AI助手本地知识库（关键词匹配问答 + 数据库真实数据推荐，
         大模型不可用时兜底，保证用户提问必有回复）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-09
   ============================================================ */
const { db, zytQueries } = require('./db');

/* ---------- 静态知识条目（关键词 → 回复），命中关键词最多的一条胜出 ---------- */
const KB_STATIC = [
  {
    keys: ['你好', '您好', 'hi', 'hello', '在吗', '嗨', '哈喽'],
    reply: '你好呀！我是小芒 🍊 可以帮你推荐好剧、查片、聊剧情，也可以解答会员与平台功能问题，想了解什么尽管问～',
  },
  {
    keys: ['谢谢', '感谢', '多谢'],
    reply: '不客气～祝观剧愉快！有需要随时来找我 🍊',
  },
  {
    keys: ['再见', '拜拜', '晚安'],
    reply: '再见啦～记得常回来看剧哦，小芒一直都在 🍊',
  },
  {
    keys: ['会员', 'vip', 'VIP', 'svip', 'SVIP', '权益', '开通', '续费', '充值'],
    reply:
      '芒果TV会员权益有：\n1. 全站热播内容免广告观看\n2. 会员专享剧集、院线新片抢先看\n3. 蓝光画质与多设备同时观看\n4. 每月赠送观看券与积分翻倍\n价格参考：连续包月 ¥18/月、连续包季 ¥38/季、年卡 ¥82/年。\n可前往「我的-会员中心」开通或续费～',
  },
  {
    keys: ['积分', '奖励中心', '兑换'],
    reply: '积分在「我的-奖励中心」查看，可通过每日签到、观看视频、完成任务获得；积分可兑换会员、周边好礼，也能参与抽奖赢现金～',
  },
  {
    keys: ['怎么搜索', '如何搜索', '找片', '搜片', '查找', '搜索功能'],
    reply: '点击首页顶部搜索框，输入剧名、演员或关键词即可搜索；搜索页还提供热门搜索词，支持结果实时过滤。也可以直接把想看的片名告诉我，我帮你查！',
  },
  {
    keys: ['收藏', '喜欢', '想看'],
    reply: '在播放页点击右下角「收藏」即可加入收藏，之后可在「我的-我的收藏」中查看；观看历史会自动记录在「我的-播放记录」，方便继续追剧～',
  },
  {
    keys: ['下载', '离线', '缓存'],
    reply: '播放页支持离线缓存：点击播放器下方的「下载」按钮即可缓存当前剧集，下载内容在「我的-我的下载」中管理，无网络也能看。',
  },
  {
    keys: ['预约', '更新提醒', '追更'],
    reply: '进入剧集详情页点击「预约」，开播或更新时会推送提醒；「我的-追更日历」可以统一管理你在追的内容和更新时间～',
  },
  {
    keys: ['客服', '反馈', '帮助', '问题反馈', '人工'],
    reply: '遇到问题可前往「我的-帮助与客服」查看常见问题或联系人工客服；内容问题可通过「12377举报中心」反馈，我们会在第一时间处理～',
  },
  {
    keys: ['钱包', '支付', '退款'],
    reply: '「我的-我的钱包」支持查看余额、优惠券与交易记录；会员购买支持多种支付方式，未消费的余额可在钱包中申请退款。',
  },
  {
    keys: ['你是谁', '介绍', '什么助手', '能做什么', '你会什么'],
    reply: '我是芒果TV的AI助手「小芒」🍊 基于大模型和站内片库，可以：推荐热播好剧、按分类找片、查剧情和演员、解答会员权益与平台功能问题。试试问我"今晚看什么"吧！',
  },
];

/* ---------- 分类关键词映射（命中后查数据库取该分类真实热播片） ---------- */
const KB_CATEGORY = {
  短剧: 1,
  综艺: 2,
  电视剧: 3,
  动漫: 4,
  纪录片: 5,
  电影: 6,
};

/* 从视频行拼接一行推荐文案 */
function zytKbVideoLine(v, i) {
  const score = v.score !== undefined && v.score !== null && v.score !== '' ? `（${v.score}分）` : '';
  return `${i + 1}. 《${v.title}》${score} 播放量${v.plays}`;
}

/* 将视频列表格式化为推荐回复 */
function zytKbFormatList(list, lead) {
  return lead + '\n' + list.map(zytKbVideoLine).join('\n') + '\n点击首页对应分类即可观看～';
}

/* ---------- 知识库主入口：返回回复文本（必有回复） ---------- */
function zytKbAnswer(message) {
  const msg = String(message || '').trim();
  if (!msg) return '想了解什么呢？可以让我推荐好剧、查片，或解答会员问题哦 🍊';

  const lower = msg.toLowerCase();

  /* 1. 静态知识条目：命中关键词数最多者优先 */
  let best = null;
  let bestHits = 0;
  for (const item of KB_STATIC) {
    const hits = item.keys.reduce((n, k) => n + (lower.includes(k.toLowerCase()) ? 1 : 0), 0);
    if (hits > bestHits) {
      best = item;
      bestHits = hits;
    }
  }
  if (best) return best.reply;

  /* 2. 分类推荐：命中分类词（且带"推荐/看/播"等意图词）时查库返回真实热播片 */
  const intent = /推荐|看什么|看点|看啥|播什么|排行|热门|热播|好看|榜单|什么好/.test(msg);
  for (const [name, cid] of Object.entries(KB_CATEGORY)) {
    if (msg.includes(name)) {
      const list = db
        .prepare('SELECT * FROM zyt_videos WHERE category_id=? ORDER BY plays DESC LIMIT 5')
        .all(cid);
      if (list.length)
        return zytKbFormatList(list, `为你找到 ${name} 分类的人气内容 TOP5 🍊`);
    }
  }

  /* 3. 片名/演员/剧情查询：模糊匹配站内片库 */
  const kw = msg.replace(/[?？。！!，,的了吗呢吧~～]|推荐|好看|评分|多少|怎么样|剧情|介绍|演员|讲|什么/g, '').trim();
  if (kw.length >= 2) {
    const like = (p) =>
      db
        .prepare(
          'SELECT * FROM zyt_videos WHERE title LIKE ? OR actors LIKE ? OR intro LIKE ? ORDER BY plays DESC LIMIT 1'
        )
        .get(p, p, p);
    let hit = like(`%${kw}%`);
    if (!hit) {
      /* 宽松匹配：字间插入%，兼容片名中的间隔号/空格等分隔符（如"哈利波特"→"哈利·波特"） */
      hit = like(`%${kw.split('').join('%')}%`);
    }
    if (hit) {
      const actors = hit.actors ? `\n主演：${hit.actors}` : '';
      return `找到了！《${hit.title}》${hit.score ? `评分 ${hit.score}，` : ''}播放量 ${hit.plays}${actors}\n简介：${hit.intro || '暂无简介'}`;
    }
  }

  /* 4. 泛推荐意图：返回全站热播 TOP5 */
  if (intent) {
    const hot = zytQueries.hotVideos(5);
    if (hot.length) return zytKbFormatList(hot, '最近全站最火的就是它们啦 🍊');
  }

  /* 5. 兜底：任何问题都给出回复 + 热播推荐，保证"问啥都有回复" */
  const hot = zytQueries.hotVideos(3);
  const hotStr = hot.length ? '\n\n顺便安利最近的热播：《' + hot.map((v) => v.title).join('》《') + '》' : '';
  return `这个问题有点超出小芒的知识范围啦，我目前最擅长聊影视剧推荐、会员权益和平台功能～${hotStr}\n换个观剧相关的问题试试吧 🍊`;
}

module.exports = { zytKbAnswer };
