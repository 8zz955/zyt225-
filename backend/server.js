/* ============================================================
   文件名: server.js
   说明: 芒果TV移动端网站 Express 统一服务（静态托管 + 全部 API）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { db, zytOk, zytFail, zytQueries } = require('./db');
const { zytKbAnswer } = require('./zyt_kb');

const app = express();
const PORT = process.env.PORT || 8225;
const AUTH_SECRET = process.env.AUTH_SECRET || 'zyt_mangotv_secret_2026';
const TOKEN_DAYS = 7;

/* JSON body 解析中间件 */
app.use(express.json());

/* CORS 跨域支持：允许前台页面在非 8225 源（编辑器预览/file://）下也能调用 /api */
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

/* ---------- token 工具（HMAC-SHA256 无状态） ---------- */
/* 生成 token：payload = base64url(JSON{uid,exp})，签名取 AUTH_SECRET */
function zytMakeToken(uid) {
  const payload = Buffer.from(
    JSON.stringify({ uid, exp: Date.now() + TOKEN_DAYS * 24 * 3600 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
/* 校验 payload 签名 */
function zytVerifySig(payload, sig) {
  const expect = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return sig === expect;
}

/* 登录鉴权中间件：解析 Bearer token */
function zytAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return res.json(zytFail(401, '未登录或token缺失'));
  const parts = token.split('.');
  if (parts.length !== 2 || !zytVerifySig(parts[0], parts[1]))
    return res.json(zytFail(401, 'token无效'));
  let obj;
  try {
    obj = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8'));
  } catch (e) {
    return res.json(zytFail(401, 'token无效'));
  }
  if (!obj || typeof obj.uid !== 'number' || !obj.exp || Date.now() >= obj.exp)
    return res.json(zytFail(401, '登录已过期，请重新登录'));
  const user = db
    .prepare('SELECT id, username, nickname, avatar, is_admin FROM zyt_users WHERE id=?')
    .get(obj.uid);
  if (!user) return res.json(zytFail(401, '用户不存在'));
  req.user = user;
  next();
}
/* 管理员鉴权中间件：在 zytAuth 之上额外校验 is_admin */
function zytAdminAuth(req, res, next) {
  if (!req.user || req.user.is_admin !== 1) return res.json(zytFail(401, '需要管理员权限'));
  next();
}

/* ==================== 公开接口 ==================== */

/* 分类列表（仅启用） */
app.get('/api/categories', (req, res) => {
  res.json(zytOk({ list: zytQueries.categories() }));
});

/* 视频分页列表 */
app.get('/api/videos/list', (req, res) => {
  const cid = Number(req.query.cid) || 0;
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.max(1, Number(req.query.size) || 10);
  res.json(zytOk(zytQueries.videoList({ cid, page, size })));
});

/* 视频详情（含分类名） */
app.get('/api/videos/detail', (req, res) => {
  const v = zytQueries.videoDetail(Number(req.query.id));
  if (!v) return res.json(zytFail(1, '视频不存在'));
  res.json(zytOk(v));
});

/* 关键词搜索 */
app.get('/api/videos/search', (req, res) => {
  const kw = String(req.query.kw || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.max(1, Number(req.query.size) || 10);
  res.json(zytOk(zytQueries.videoSearch({ kw, page, size })));
});

/* 用户注册（password 为前端 SHA-256 hex，直接存储） */
app.post('/api/user/register', (req, res) => {
  const { username, password, nickname } = req.body || {};
  if (!username || !password) return res.json(zytFail(1, '用户名和密码不能为空'));
  const exists = db.prepare('SELECT id FROM zyt_users WHERE username=?').get(username);
  if (exists) return res.json(zytFail(1, '用户名已存在'));
  const info = db
    .prepare("INSERT INTO zyt_users (username, password, nickname, avatar, is_admin) VALUES (?,?,?,'',0)")
    .run(username, password, nickname || username);
  res.json(zytOk({ id: info.lastInsertRowid, username, nickname: nickname || username }, '注册成功'));
});

/* 用户登录：比对 password 字段相等 */
app.post('/api/user/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = db.prepare('SELECT * FROM zyt_users WHERE username=?').get(username || '');
  if (!user || user.password !== password)
    return res.json(zytFail(1, '用户名或密码错误'));
  res.json(
    zytOk(
      {
        token: zytMakeToken(user.id),
        user: { username: user.username, nickname: user.nickname, is_admin: user.is_admin },
      },
      '登录成功'
    )
  );
});

/* ==================== 用户中心（需登录） ==================== */

/* 收藏列表（JOIN videos） */
function zytFavList(uid) {
  return db
    .prepare(
      `SELECT f.id, f.video_id, f.created_at, v.title, v.cover, v.score
       FROM zyt_favorites f LEFT JOIN zyt_videos v ON f.video_id=v.id
       WHERE f.user_id=? ORDER BY f.created_at DESC, f.id DESC`
    )
    .all(uid);
}
app.get('/api/user/favorites', zytAuth, (req, res) => {
  res.json(zytOk({ list: zytFavList(req.user.id) }));
});
/* 新增收藏（幂等不重复插） */
app.post('/api/user/favorites', zytAuth, (req, res) => {
  const video_id = Number((req.body || {}).video_id);
  if (!video_id) return res.json(zytFail(1, 'video_id 不能为空'));
  const exists = db
    .prepare('SELECT id FROM zyt_favorites WHERE user_id=? AND video_id=?')
    .get(req.user.id, video_id);
  if (!exists) db.prepare('INSERT INTO zyt_favorites (user_id, video_id) VALUES (?,?)').run(req.user.id, video_id);
  res.json(zytOk({ list: zytFavList(req.user.id) }));
});
/* 删除收藏 */
app.delete('/api/user/favorites', zytAuth, (req, res) => {
  const video_id = Number(req.query.video_id);
  if (!video_id) return res.json(zytFail(1, 'video_id 不能为空'));
  db.prepare('DELETE FROM zyt_favorites WHERE user_id=? AND video_id=?').run(req.user.id, video_id);
  res.json(zytOk({ list: zytFavList(req.user.id) }));
});

/* 观看历史列表 */
app.get('/api/user/history', zytAuth, (req, res) => {
  const list = db
    .prepare(
      `SELECT h.id, h.video_id, h.created_at, v.title, v.cover
       FROM zyt_history h LEFT JOIN zyt_videos v ON h.video_id=v.id
       WHERE h.user_id=? ORDER BY h.created_at DESC, h.id DESC LIMIT 100`
    )
    .all(req.user.id);
  res.json(zytOk({ list }));
});
/* 记录观看历史（同一视频当天不重复插） */
app.post('/api/user/history', zytAuth, (req, res) => {
  const video_id = Number((req.body || {}).video_id);
  if (!video_id) return res.json(zytFail(1, 'video_id 不能为空'));
  const exists = db
    .prepare(
      "SELECT id FROM zyt_history WHERE user_id=? AND video_id=? AND date(created_at)=date('now','localtime')"
    )
    .get(req.user.id, video_id);
  if (!exists)
    db.prepare('INSERT INTO zyt_history (user_id, video_id) VALUES (?,?)').run(req.user.id, video_id);
  res.json(zytOk({ ok: true }));
});

/* ==================== AI 智能推荐（需登录，后端代理调用） ==================== */

/* 解析模型返回内容中的 JSON（兼容 markdown 围栏与数组格式） */
function zytParseAi(content) {
  if (!content) return null;
  let s = String(content).replace(/```json|```/g, '').trim();
  const mObj = s.match(/\{[\s\S]*\}/);
  if (mObj) {
    try {
      const o = JSON.parse(mObj[0]);
      if (Array.isArray(o.titles) && o.titles.length) return { text: o.text || '', titles: o.titles };
    } catch (e) {}
  }
  const mArr = s.match(/\[[\s\S]*\]/);
  if (mArr) {
    try {
      const arr = JSON.parse(mArr[0]);
      if (Array.isArray(arr) && arr.every((x) => typeof x === 'string'))
        return { text: '', titles: arr };
    } catch (e) {}
  }
  return null;
}

/* 按模型返回标题在库内模糊匹配真实视频（最多5条） */
function zytMatchVideos(titles) {
  const seen = new Set();
  const out = [];
  for (const t of titles) {
    if (typeof t !== 'string') continue;
    const clean = t.replace(/^["'「『《]|["'」』》]$/g, '').trim();
    if (!clean) continue;
    let v = db.prepare('SELECT * FROM zyt_videos WHERE title=? LIMIT 1').get(clean);
    if (!v) v = db.prepare('SELECT * FROM zyt_videos WHERE title LIKE ? LIMIT 1').get(`%${clean}%`);
    if (!v)
      v = db.prepare("SELECT * FROM zyt_videos WHERE ? LIKE ('%' || title || '%') LIMIT 1").get(clean);
    if (v && !seen.has(v.id)) {
      seen.add(v.id);
      out.push(v);
    }
    if (out.length >= 5) break;
  }
  return out;
}

/* AI 推荐：不足按播放量补齐；失败回退本地热门推荐 */
app.post('/api/ai/recommend', zytAuth, async (req, res) => {
  const uid = req.user.id;
  const video_id = Number((req.body || {}).video_id) || 0;

  /* 组装用户画像（观看历史 + 收藏 + 当前视频） */
  const hist = db
    .prepare(
      'SELECT DISTINCT v.title FROM zyt_history h JOIN zyt_videos v ON h.video_id=v.id WHERE h.user_id=? ORDER BY h.created_at DESC LIMIT 10'
    )
    .all(uid)
    .map((r) => r.title);
  const favs = db
    .prepare(
      'SELECT DISTINCT v.title FROM zyt_favorites f JOIN zyt_videos v ON f.video_id=v.id WHERE f.user_id=? ORDER BY f.created_at DESC LIMIT 10'
    )
    .all(uid)
    .map((r) => r.title);
  const current = video_id ? zytQueries.videoDetail(video_id) : null;

  /* 本地回退：按播放量排序推荐（code 0，数据可用） */
  function fallback() {
    const list = db
      .prepare('SELECT * FROM zyt_videos ORDER BY plays DESC LIMIT 5')
      .all();
    return res.json({
      code: 0,
      message: 'AI调用失败，已回退本地推荐',
      data: { text: '根据全网热播为你精选的片单', list },
    });
  }

  const histStr = hist.length ? hist.join('、') : '暂无观看记录';
  const favStr = favs.length ? favs.join('、') : '暂无收藏';
  const curStr = current
    ? `，当前正在看《${current.title}》（${current.intro}）`
    : '';
  const userMsg = `用户最近观看过：${histStr}；收藏过：${favStr}${curStr}。请据此推断用户口味，推荐 5 部芒果TV风格的热门视频（短剧/综艺/电视剧/动漫/纪录片/电影均可）。只返回一个 JSON 对象，不要任何多余文字，格式：{"text":"一句话推荐语","titles":["标题1","标题2","标题3","标题4","标题5"]}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const resp = await fetch(process.env.SILICONFLOW_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SILICONFLOW_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.SILICONFLOW_MODEL,
        messages: [
          {
            role: 'system',
            content:
              '你是芒果TV的智能推荐助手。只输出一个 JSON 对象，包含 text（一句话中文推荐语）和 titles（5 个推荐标题字符串数组），不要输出其他任何内容。',
          },
          { role: 'user', content: userMsg },
        ],
        temperature: 0.8,
        max_tokens: 512,
        stream: false,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return fallback();
    const json = await resp.json();
    const content = json.choices && json.choices[0] && json.choices[0].message.content;
    const parsed = zytParseAi(content);
    if (!parsed) return fallback();

    const matched = zytMatchVideos(parsed.titles);
    if (matched.length < 5) {
      /* 不足则按播放量补齐 */
      const hot = db.prepare('SELECT * FROM zyt_videos ORDER BY plays DESC LIMIT 10').all();
      for (const v of hot) {
        if (matched.length >= 5) break;
        if (!matched.some((m) => m.id === v.id)) matched.push(v);
      }
    }
    res.json(
      zytOk({ text: parsed.text || '为你推荐的专属片单', list: matched })
    );
  } catch (e) {
    console.error('[ai] recommend error:', e.message);
    fallback();
  }
});

/* AI 聊天助手（需登录，后端代理调用）：携带用户画像与最近上下文，失败回退兜底文案 */
app.post('/api/ai/chat', zytAuth, async (req, res) => {
  const uid = req.user.id;
  const message = String((req.body || {}).message || '').trim().slice(0, 500);
  const history = Array.isArray((req.body || {}).history)
    ? (req.body.history)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 500) }))
    : [];
  if (!message) return res.json(zytFail(400, '消息不能为空'));

  /* 用户画像：观看历史 + 收藏 + 库内热门片名（供模型推荐时引用真实存在的片名） */
  const hist = db
    .prepare(
      'SELECT DISTINCT v.title FROM zyt_history h JOIN zyt_videos v ON h.video_id=v.id WHERE h.user_id=? ORDER BY h.created_at DESC LIMIT 10'
    )
    .all(uid)
    .map((r) => r.title);
  const favs = db
    .prepare(
      'SELECT DISTINCT v.title FROM zyt_favorites f JOIN zyt_videos v ON f.video_id=v.id WHERE f.user_id=? ORDER BY f.created_at DESC LIMIT 10'
    )
    .all(uid)
    .map((r) => r.title);
  const hot = db.prepare('SELECT title FROM zyt_videos ORDER BY plays DESC LIMIT 8').all().map((r) => r.title);
  const profile =
    `用户最近观看：${hist.length ? hist.join('、') : '暂无'}；收藏：${favs.length ? favs.join('、') : '暂无'}；` +
    `站内热播片（推荐时可引用）：${hot.join('、')}。`;

  const systemMsg =
    '你是芒果TV的AI助手「小芒」，语气亲切活泼，偶尔用emoji。回答限于影视推荐、剧情讨论、平台功能与会员权益等观剧相关话题，中文回复不超过200字。' +
    '推荐影片时优先引用站内热播片名单里真实存在的片名。';

  try {
    if (!process.env.SILICONFLOW_BASE_URL || !process.env.SILICONFLOW_API_KEY)
      throw new Error('LLM未配置');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const resp = await fetch(process.env.SILICONFLOW_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SILICONFLOW_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.SILICONFLOW_MODEL,
        messages: [
          { role: 'system', content: systemMsg },
          { role: 'system', content: profile },
          ...history,
          { role: 'user', content: message },
        ],
        temperature: 0.8,
        max_tokens: 400,
        stream: false,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) throw new Error('LLM HTTP ' + resp.status);
    const json = await resp.json();
    const reply =
      json.choices && json.choices[0] && json.choices[0].message
        ? String(json.choices[0].message.content || '').trim()
        : '';
    if (!reply) throw new Error('LLM空回复');
    return res.json(zytOk({ reply }));
  } catch (e) {
    console.error('[ai] chat error:', e.message);
    /* 大模型不可用：回退本地知识库，保证用户提问必有回复 */
    return res.json(zytOk({ reply: zytKbAnswer(message), source: 'kb' }));
  }
});

/* ==================== 后台管理（需管理员） ==================== */

/* 视频管理：分页 + kw 模糊标题 */
app.get('/api/admin/videos', zytAuth, zytAdminAuth, (req, res) => {
  const kw = String(req.query.kw || '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.max(1, Number(req.query.size) || 10);
  const like = `%${kw}%`;
  const total = db.prepare('SELECT COUNT(*) AS c FROM zyt_videos WHERE title LIKE ?').get(like).c;
  const list = db
    .prepare(
      `SELECT v.*, c.name AS category_name FROM zyt_videos v
       LEFT JOIN zyt_categories c ON v.category_id=c.id
       WHERE v.title LIKE ? ORDER BY v.id DESC LIMIT ? OFFSET ?`
    )
    .all(like, size, (page - 1) * size);
  res.json(zytOk({ total, list }));
});
/* 视频新增 */
app.post('/api/admin/videos', zytAuth, zytAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.json(zytFail(1, '标题不能为空'));
  const info = db
    .prepare(
      `INSERT INTO zyt_videos (category_id, title, sub, cover, badge, score, year, area, actors, intro, plays, is_recommend)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      Number(b.category_id) || 1, b.title, b.sub || '', b.cover || '', b.badge || '',
      Number(b.score) || 0, Number(b.year) || 2026, b.area || '内地', b.actors || '',
      b.intro || '', Number(b.plays) || 0, Number(b.is_recommend) || 0
    );
  res.json(zytOk({ id: info.lastInsertRowid }, '新增成功'));
});
/* 视频编辑 */
app.put('/api/admin/videos/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT id FROM zyt_videos WHERE id=?').get(id);
  if (!old) return res.json(zytFail(1, '视频不存在'));
  const b = req.body || {};
  const fields = ['category_id', 'title', 'sub', 'cover', 'badge', 'score', 'year', 'area', 'actors', 'intro', 'plays', 'is_recommend'];
  const sets = [];
  const vals = [];
  for (const f of fields) {
    if (b[f] !== undefined) {
      sets.push(`${f}=?`);
      vals.push(f === 'category_id' || f === 'year' || f === 'is_recommend' || f === 'plays' ? Number(b[f]) : f === 'score' ? Number(b[f]) : b[f]);
    }
  }
  if (!sets.length) return res.json(zytFail(1, '无可更新字段'));
  vals.push(id);
  db.prepare(`UPDATE zyt_videos SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json(zytOk({ id }, '更新成功'));
});
/* 视频删除 */
app.delete('/api/admin/videos/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM zyt_videos WHERE id=?').run(id);
  if (!info.changes) return res.json(zytFail(1, '视频不存在'));
  res.json(zytOk({ id }, '删除成功'));
});

/* 分类管理：分页列表 */
app.get('/api/admin/categories', zytAuth, zytAdminAuth, (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.max(1, Number(req.query.size) || 10);
  const total = db.prepare('SELECT COUNT(*) AS c FROM zyt_categories').get().c;
  const list = db
    .prepare('SELECT * FROM zyt_categories ORDER BY sort ASC LIMIT ? OFFSET ?')
    .all(size, (page - 1) * size);
  res.json(zytOk({ total, list }));
});
/* 分类新增 */
app.post('/api/admin/categories', zytAuth, zytAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.json(zytFail(1, '分类名不能为空'));
  const info = db
    .prepare('INSERT INTO zyt_categories (name, sort, status) VALUES (?,?,?)')
    .run(b.name, Number(b.sort) || 0, Number(b.status) || 0);
  res.json(zytOk({ id: info.lastInsertRowid }, '新增成功'));
});
/* 分类编辑 */
app.put('/api/admin/categories/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT id FROM zyt_categories WHERE id=?').get(id);
  if (!old) return res.json(zytFail(1, '分类不存在'));
  const b = req.body || {};
  const sets = [];
  const vals = [];
  if (b.name !== undefined) { sets.push('name=?'); vals.push(b.name); }
  if (b.sort !== undefined) { sets.push('sort=?'); vals.push(Number(b.sort)); }
  if (b.status !== undefined) { sets.push('status=?'); vals.push(Number(b.status)); }
  if (!sets.length) return res.json(zytFail(1, '无可更新字段'));
  vals.push(id);
  db.prepare(`UPDATE zyt_categories SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json(zytOk({ id }, '更新成功'));
});
/* 分类删除（有视频引用则拒绝） */
app.delete('/api/admin/categories/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const used = db.prepare('SELECT COUNT(*) AS c FROM zyt_videos WHERE category_id=?').get(id).c;
  if (used) return res.json(zytFail(1, `该分类下仍有 ${used} 个视频，无法删除`));
  const info = db.prepare('DELETE FROM zyt_categories WHERE id=?').run(id);
  if (!info.changes) return res.json(zytFail(1, '分类不存在'));
  res.json(zytOk({ id }, '删除成功'));
});

/* 用户管理：分页列表（不返回密码） */
app.get('/api/admin/users', zytAuth, zytAdminAuth, (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.max(1, Number(req.query.size) || 10);
  const total = db.prepare('SELECT COUNT(*) AS c FROM zyt_users').get().c;
  const list = db
    .prepare('SELECT id, username, nickname, avatar, is_admin, created_at FROM zyt_users ORDER BY id ASC LIMIT ? OFFSET ?')
    .all(size, (page - 1) * size);
  res.json(zytOk({ total, list }));
});
/* 用户新增（password 为前端生成的 SHA-256 hex） */
app.post('/api/admin/users', zytAuth, zytAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.username || !b.password) return res.json(zytFail(1, '用户名和密码不能为空'));
  const exists = db.prepare('SELECT id FROM zyt_users WHERE username=?').get(b.username);
  if (exists) return res.json(zytFail(1, '用户名已存在'));
  const info = db
    .prepare('INSERT INTO zyt_users (username, password, nickname, avatar, is_admin) VALUES (?,?,?,?,?)')
    .run(b.username, b.password, b.nickname || b.username, b.avatar || '', Number(b.is_admin) || 0);
  res.json(zytOk({ id: info.lastInsertRowid }, '新增成功'));
});
/* 用户编辑 */
app.put('/api/admin/users/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT id FROM zyt_users WHERE id=?').get(id);
  if (!old) return res.json(zytFail(1, '用户不存在'));
  const b = req.body || {};
  const sets = [];
  const vals = [];
  if (b.nickname !== undefined) { sets.push('nickname=?'); vals.push(b.nickname); }
  if (b.avatar !== undefined) { sets.push('avatar=?'); vals.push(b.avatar); }
  if (b.is_admin !== undefined) { sets.push('is_admin=?'); vals.push(Number(b.is_admin)); }
  if (b.password !== undefined) {
    if (!/^[0-9a-f]{64}$/.test(b.password)) return res.json(zytFail(1, '密码必须为 SHA-256 hex'));
    sets.push('password=?'); vals.push(b.password);
  }
  if (!sets.length) return res.json(zytFail(1, '无可更新字段'));
  vals.push(id);
  db.prepare(`UPDATE zyt_users SET ${sets.join(',')} WHERE id=?`).run(...vals);
  res.json(zytOk({ id }, '更新成功'));
});
/* 用户删除（不允许删除 admin 自己） */
app.delete('/api/admin/users/:id', zytAuth, zytAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.json(zytFail(1, '不能删除当前登录的管理员账号'));
  const info = db.prepare('DELETE FROM zyt_users WHERE id=?').run(id);
  if (!info.changes) return res.json(zytFail(1, '用户不存在'));
  res.json(zytOk({ id }, '删除成功'));
});

/* 统计总览：总数 + 分类统计 + 近7天趋势 */
app.get('/api/admin/stat/overview', zytAuth, zytAdminAuth, (req, res) => {
  const totals = {
    users: db.prepare('SELECT COUNT(*) AS c FROM zyt_users').get().c,
    videos: db.prepare('SELECT COUNT(*) AS c FROM zyt_videos').get().c,
    favorites: db.prepare('SELECT COUNT(*) AS c FROM zyt_favorites').get().c,
    plays_sum: Math.round((db.prepare('SELECT SUM(plays) AS s FROM zyt_videos').get().s || 0) * 10) / 10,
  };
  const categoryStats = db
    .prepare(
      `SELECT c.name, COUNT(v.id) AS count FROM zyt_categories c
       LEFT JOIN zyt_videos v ON v.category_id=c.id GROUP BY c.id ORDER BY c.sort ASC`
    )
    .all();
  /* 近7天观看趋势（按天计数，补零） */
  const rows = db
    .prepare(
      "SELECT date(created_at) AS dt, COUNT(*) AS c FROM zyt_history WHERE date(created_at) >= date('now','-6 day','localtime') GROUP BY date(created_at)"
    )
    .all();
  const map = {};
  rows.forEach((r) => (map[r.dt] = r.c));
  const trend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const ymd = `${d.getFullYear()}-${mm}-${dd}`;
    trend.push({ date: `${mm}-${dd}`, count: map[ymd] || 0 });
  }
  res.json(zytOk({ totals, categoryStats, trend }));
});

/* 数据库只读查看：按表名返回行数据（仅管理员，表名白名单，防注入） */
app.get('/api/admin/table/:name', zytAuth, zytAdminAuth, (req, res) => {
  const tables = ['zyt_users', 'zyt_videos', 'zyt_categories', 'zyt_favorites', 'zyt_history'];
  const name = String(req.params.name);
  if (!tables.includes(name)) return res.json(zytFail(1, '非法表名'));
  const rows = db.prepare(`SELECT * FROM ${name} LIMIT 200`).all();
  res.json(zytOk({ name, count: rows.length, rows }));
});

/* ==================== 静态资源 ==================== */
/* 禁止外部直接访问敏感文件 */
app.use('/backend', (req, res, next) => {
  if (/\.env$|mangotv\.db|\.db-/.test(req.path)) return res.status(403).end('Forbidden');
  next();
});
/* API 路由之后托管 frontend 目录（前后端分离目录结构） */
app.use(express.static(path.join(__dirname, '..', 'frontend')));

/* 统一错误处理 */
app.use((err, req, res, next) => {
  console.error('[server] error:', err.message);
  res.json(zytFail(1, err.message || '服务器错误'));
});

/* 启动服务 */
app.listen(PORT, () => {
  console.log(`[server] 芒果TV后端已启动: http://localhost:${PORT}`);
});
