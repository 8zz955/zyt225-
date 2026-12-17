/* ============================================================
   文件名: db.js
   说明: 数据库初始化连接与常用查询封装（首次运行自动建库灌数据）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const Database = require('better-sqlite3');

/* 数据库文件路径 */
const DB_PATH = path.join(__dirname, 'mangotv.db');

/* 初始化连接（无则自动创建文件） */
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

/* 首次运行：库为空则执行 zyt.sql 建表并灌入测试数据 */
function zytInit() {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='zyt_categories'")
    .get();
  if (!row) {
    const sql = fs.readFileSync(path.join(__dirname, 'zyt.sql'), 'utf-8');
    db.exec(sql);
    console.log('[db] 空库已执行 zyt.sql 完成初始化');
  }
}
zytInit();

/* 统一响应成功封装（供 server.js 使用） */
const zytOk = (data = null, message = 'ok') => ({ code: 0, message, data });
/* 统一响应失败封装 */
const zytFail = (code = 1, message = 'fail') => ({ code, message, data: null });

/* 常用查询封装 */
const zytQueries = {
  /* 查全部分类（仅启用，按 sort 排序） */
  categories: () =>
    db.prepare('SELECT id, name, sort FROM zyt_categories WHERE status=1 ORDER BY sort ASC').all(),

  /* 视频分页列表（可按分类过滤，按 id desc） */
  videoList: ({ cid = 0, page = 1, size = 10 }) => {
    const offset = (page - 1) * size;
    let rows, total;
    if (cid) {
      total = db.prepare('SELECT COUNT(*) AS c FROM zyt_videos WHERE category_id=?').get(cid).c;
      rows = db
        .prepare('SELECT * FROM zyt_videos WHERE category_id=? ORDER BY plays DESC LIMIT ? OFFSET ?')
        .all(cid, size, offset);
    } else {
      total = db.prepare('SELECT COUNT(*) AS c FROM zyt_videos').get().c;
      rows = db.prepare('SELECT * FROM zyt_videos ORDER BY id DESC LIMIT ? OFFSET ?').all(size, offset);
    }
    return { total, list: rows };
  },

  /* 视频详情（含分类名） */
  videoDetail: (id) =>
    db
      .prepare(
        'SELECT v.*, c.name AS category_name FROM zyt_videos v LEFT JOIN zyt_categories c ON v.category_id=c.id WHERE v.id=?'
      )
      .get(id),

  /* 关键词模糊搜索（title/actors/intro） */
  videoSearch: ({ kw = '', page = 1, size = 10 }) => {
    const like = `%${kw}%`;
    const where = 'title LIKE ? OR actors LIKE ? OR intro LIKE ?';
    const total = db.prepare(`SELECT COUNT(*) AS c FROM zyt_videos WHERE ${where}`).get(like, like, like).c;
    const list = db
      .prepare(`SELECT * FROM zyt_videos WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(like, like, like, size, (page - 1) * size);
    return { total, list };
  },

  /* 按播放量倒序取热门视频 */
  hotVideos: (limit = 5) =>
    db.prepare('SELECT * FROM zyt_videos ORDER BY plays DESC LIMIT ?').all(limit),
};

module.exports = { db, zytOk, zytFail, zytQueries };
