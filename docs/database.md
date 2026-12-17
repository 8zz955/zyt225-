# docs/database.md — 芒果TV移动端网站 数据库文档

> 作者: 朱禹同  学号: 24002120225  时间: 2026-12-05
> 依据实际代码 `backend/db.js`、`backend/zyt.sql` 编写。
> 数据库类型：SQLite 3（驱动 better-sqlite3 ^12.4.1）；库文件：`backend/mangotv.db`；日志模式：WAL（运行期同目录会出现 `mangotv.db-wal` / `mangotv.db-shm` 附属文件，属正常现象）。

---

## 1. 数据库初始化机制（db.js）

- `db.js` 启动时打开 `backend/mangotv.db`（不存在则自动创建空库文件）。
- 通过查询 `sqlite_master` 判断 `zyt_categories` 表是否存在：**表不存在（空库）时自动读取并执行 `backend/zyt.sql`**，完成建表 + 灌入测试数据，控制台输出 `[db] 空库已执行 zyt.sql 完成初始化`。
- `zyt.sql` 开头按依赖顺序 `DROP TABLE IF EXISTS`（先 history/favorites，再 videos/categories/users），因此**重复执行 zyt.sql 会清空并重建全部数据**。

## 2. 表结构（共 5 张表，均以 `zyt_` 前缀命名）

### 2.1 zyt_categories — 视频分类表（10 条）

| 字段 | 类型 | 约束/默认 | 说明 |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 分类 id |
| name | TEXT | NOT NULL | 分类名（短剧/综艺/电视剧/动漫/纪录片/电影…） |
| sort | INTEGER | NOT NULL DEFAULT 0 | 排序权重，升序展示 |
| status | INTEGER | NOT NULL DEFAULT 1 | 1 启用（前台可见）/ 0 停用 |

种子数据：id 1–6 为启用分类（短剧、综艺、电视剧、动漫、纪录片、电影），id 7–10 为停用分类（音乐、少儿、教育、游戏）——前台分类接口只返回 `status=1` 的 6 条。

### 2.2 zyt_videos — 视频表（32 条）

| 字段 | 类型 | 约束/默认 | 说明 |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 视频 id |
| category_id | INTEGER | NOT NULL | 所属分类 id（逻辑外键 → zyt_categories.id） |
| title | TEXT | NOT NULL | 视频标题 |
| sub | TEXT | DEFAULT '' | 副标题（如"更新至12-04期"） |
| cover | TEXT | DEFAULT '' | 封面图相对路径（如 images/card_hhyq.jpg） |
| badge | TEXT | DEFAULT '' | 角标文案（正在追/HOT/预告…） |
| score | REAL | DEFAULT 0 | 评分（如 8.8） |
| year | INTEGER | DEFAULT 2026 | 年份 |
| area | TEXT | DEFAULT '内地' | 地区（内地/港台/东南亚/日本…） |
| actors | TEXT | DEFAULT '' | 主演，逗号分隔字符串（如"许飞,白小纯,海棠"） |
| intro | TEXT | DEFAULT '' | 一句话简介 |
| plays | REAL | DEFAULT 0 | 播放量（单位：万，如 885.7） |
| is_recommend | INTEGER | NOT NULL DEFAULT 0 | 1 首页推荐位 / 0 普通 |

种子数据：id 1–14 为前台初始测试数据，id 15–28 为补充数据，id 30–33 为补录短剧；id 29 为空号（脚本未插入该 id），故现有 32 条。覆盖 6 个启用分类（短剧 11、综艺 9、电视剧 4、动漫 3、纪录片 2、电影 3），保证分页与搜索效果。

### 2.3 zyt_users — 用户表（13 条）

| 字段 | 类型 | 约束/默认 | 说明 |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 用户 id |
| username | TEXT | NOT NULL UNIQUE | 用户名，唯一 |
| password | TEXT | NOT NULL | 密码的 SHA-256 hex 摘要（见 §5） |
| nickname | TEXT | DEFAULT '' | 昵称 |
| avatar | TEXT | DEFAULT '' | 头像图片路径 |
| is_admin | INTEGER | NOT NULL DEFAULT 0 | 1 管理员 / 0 普通用户 |
| created_at | TEXT | DEFAULT (datetime('now','localtime')) | 注册时间（本地时间字符串） |

种子数据：`admin`（id=1，管理员）+ `zyt`（id=2）+ `user01`–`user08`（id=3–10），**种子账号密码均为 `123456` 的 SHA-256 摘要**；id 11、12、14 为测试期间真实注册的账号（`nezyt`、`1111`、`k999`，id 13 为删除后的空号），故现有 13 条。

### 2.4 zyt_favorites — 收藏表（6 条）

| 字段 | 类型 | 约束/默认 | 说明 |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 收藏记录 id |
| user_id | INTEGER | NOT NULL | 用户 id（逻辑外键 → zyt_users.id） |
| video_id | INTEGER | NOT NULL | 视频 id（逻辑外键 → zyt_videos.id） |
| created_at | TEXT | DEFAULT (datetime('now','localtime')) | 收藏时间 |

唯一性由应用层保证：新增收藏前先查 `user_id + video_id` 是否已存在，存在则跳过插入（幂等）。

### 2.5 zyt_history — 观看历史表（45 条）

| 字段 | 类型 | 约束/默认 | 说明 |
|---|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 历史记录 id |
| user_id | INTEGER | NOT NULL | 用户 id（逻辑外键 → zyt_users.id） |
| video_id | INTEGER | NOT NULL | 视频 id（逻辑外键 → zyt_videos.id） |
| created_at | TEXT | DEFAULT (datetime('now','localtime')) | 观看时间 |

同一用户同一视频**当天只记一条**（插入前按 `date(created_at)=date('now','localtime')` 去重）。种子数据 29 条刻意覆盖近 7 天，供后台仪表盘"近 7 天观看趋势"折线图使用；id 30–45 为测试期间真实播放新增的记录，故现有 45 条。

## 3. 表关系（文字 ER 描述）

```
zyt_categories (1) ─────< (N) zyt_videos         _videos.category_id → categories.id
zyt_users      (1) ─────< (N) zyt_favorites       favorites.user_id   → users.id
zyt_videos     (1) ─────< (N) zyt_favorites       favorites.video_id  → videos.id
zyt_users      (1) ─────< (N) zyt_history         history.user_id     → users.id
zyt_videos     (1) ─────< (N) zyt_history         history.video_id    → videos.id
```

- **分类 ↔ 视频**：一对多。一个分类下有多个视频；视频详情/后台列表通过 `LEFT JOIN zyt_categories` 取出 `category_name`。删除分类前校验引用数，有视频则拒绝删除。
- **用户 ↔ 收藏**：一对多；**视频 ↔ 收藏**：一对多。收藏列表查询 `zyt_favorites LEFT JOIN zyt_videos` 联出 `title/cover/score` 供个人中心渲染。
- **用户 ↔ 历史**：一对多；**视频 ↔ 历史**：一对多。历史列表同样 `LEFT JOIN zyt_videos` 联出 `title/cover`；AI 推荐的用户画像也通过这两组关联取用户最近观看/收藏的视频标题。
- **实现说明**：SQLite 建表语句中未声明 `FOREIGN KEY` 约束，上述关联均为"逻辑外键"，完整性由应用层（server.js 的校验与 JOIN 查询）维护，这是 SQLite 轻量应用的常见做法。

## 4. 测试数据规模

| 表 | 条数 | 说明 |
|---|---|---|
| zyt_categories | 10 | 6 条启用 + 4 条停用 |
| zyt_videos | 32 | 覆盖 6 个启用分类，满足分页（size=10 共 4 页）与搜索测试 |
| zyt_users | 13 | 种子 10 条（1 管理员 + 9 普通用户）+ 测试期真实注册 3 条 |
| zyt_favorites | 6 | 分布在 admin / zyt / user01 |
| zyt_history | 45 | 种子 29 条（覆盖近 7 天）+ 测试期真实播放新增 16 条 |

> 上表为 `backend/mangotv.db` 当前实际行数，与数据库查看页 `frontend/db_view.html`（接口 `/api/admin/table/:name`，内部执行 `SELECT * FROM 表名 LIMIT 200`）一致。

演示账号：前台 `zyt / 123456`，后台 `admin / 123456`。

## 5. 密码加密说明（SHA-256）

- **存储形式**：`zyt_users.password` 存储的是明文密码的 **SHA-256 hex 摘要（64 位小写十六进制字符串）**，数据库中不落明文。
- **计算位置**：在**前端**用 Web Crypto / JS 实现对明文求摘要后上传（注册、登录、后台新增/编辑用户均传 hex）。后端不做"摘要还原"，仅做字符串比对或格式校验。
- **登录校验**：`POST /api/user/login` 直接比较请求中的 hex 与库中 `password` 字段是否相等，相等即签发 token。
- **后台校验**：编辑用户密码时服务端校验格式 `/^[0-9a-f]{64}$/`，不合法返回 `密码必须为 SHA-256 hex`。
- **种子数据摘要**：`SHA-256("123456") = 8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92`，全部 10 个种子用户共用该值。
- 验证方式（任选其一）：

```bash
# PowerShell
$sha=[System.Security.Cryptography.SHA256]::Create();
[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes("123456"))).Replace("-","").ToLower()
# Linux / macOS
echo -n "123456" | sha256sum
```

## 6. 重建方法

**方法一：删除库文件后启动服务（推荐，零命令行）**

1. 停止正在运行的服务（关闭 start.bat 窗口或 Ctrl+C）。
2. 删除 `backend/mangotv.db`；若存在 `backend/mangotv.db-wal`、`backend/mangotv.db-shm` 一并删除。
3. 重新运行 `start.bat`（或 `node backend/server.js`）——`db.js` 检测到空库后自动执行 `zyt.sql`，日志输出 `[db] 空库已执行 zyt.sql 完成初始化`。

**方法二：sqlite3 命令行执行 zyt.sql**

```bash
# 在项目根目录执行（需已安装 sqlite3 命令行工具）
sqlite3 backend/mangotv.db ".read backend/zyt.sql"
# 或
sqlite3 backend/mangotv.db < backend/zyt.sql
```

> 注意：执行前先停服务并删除旧库文件，避免 WAL 中未合并的旧数据残留；zyt.sql 自带 DROP 语句，重复执行即完整重建。重建后全部账号密码恢复为 `123456`。
