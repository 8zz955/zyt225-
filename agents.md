# agents.md — 芒果TV移动端网站 项目规则

> 项目选题：仿「芒果TV」移动端网站（路径：高精度还原参考网站，需保存参考截图）
> 命名前缀：`zyt225`（本人姓/名拼音，评分项，全项目统一）
> 后端路径：A —— Node.js (Express) + SQLite 真实数据库
> 本文件为 AI 编程工具的项目规则文件，所有生成代码必须遵守。

---

## 1. 项目概况

- 选题：芒果TV移动端网站（一人一题，独立完成）
- 端：移动端（不要求响应式，以 375px 视口为准）
- 技术栈：HTML5 + CSS3 + 原生 JavaScript (ES6+)，前后端分离
- 本地访问端口：**8225**（前台静态预览与后端 Express 服务统一使用 `http://127.0.0.1:8225`）
- 后端：Express + SQLite（better-sqlite3），接口风格接近 RESTful
- LLM 功能：AI 智能推荐（根据浏览/观看记录生成推荐语与片单）

## 2. 硬性约束（违反即扣分）

1. **禁止**：Vue、React、jQuery、Bootstrap、任何 UI 组件库 / CSS 框架。
2. **禁止 CDN**：图片、图标、字体全部本地存放；允许本地下载的 ECharts、Swiper、animate.css、iconfont 字体文件及配套 CSS。
3. 每页结构完整：页头、主体、页脚；`<head>` 中 viewport 设置正确：
   `<meta name="viewport" content="width=device-width, initial-scale=1.0">`
4. 所有页面引用同一个外部 CSS：`css/zhuyutong.css`；不允许页面内大段内联样式代替外部样式。
5. 图片不得使用带文字的截图充当页面图片，页面文字一律由 HTML/CSS 实现。
6. iconfont 自定义图标使用不少于 3 处（底部导航、搜索、播放、收藏等）。
7. 项目根目录不含 node_modules、.env、无关文件；文件与目录全部英文命名。
8. 每个文件头部注释包含：姓名、学号、时间（HTML 用 `<!-- -->`，CSS/JS 用 `/* */`）。

## 3. 目录约定

```
project/
├── index.html          # 首页（一级）
├── list.html           # 频道/栏目列表页（二级）
├── detail.html         # 视频/内容详情页（三级）
├── login.html          # 登录页
├── register.html       # 注册页
├── profile.html        # 个人中心（我的）
├── search.html         # 搜索结果页
├── play.html           # 播放页（自选，凑足8页）
├── agents.md
├── README.md           # 项目概况、技术架构、本地运行步骤
├── css/                # zhuyutong.css、iconfont.css
├── js/                 # zyt_common.js、zyt_index.js、zyt_list.js ... 按页面拆分
├── images/             # 海报、轮播图、占位图
├── fonts/              # iconfont 字体文件
├── backend/            # server.js（Express）、db.js、zyt.sql（建表+测试数据导出）
└── docs/               # 接口文档、数据库文档、提示词记录
```

- 前后端分离：前台页面只做结构与样式，数据一律通过 fetch 调 `/api/*` 接口渲染，不写死数据。
- 首页必须是 `index.html`。

## 4. 命名约定（前缀 zyt）

- CSS 类名：`zyt_` 开头，BEM 风格小写：`zyt_nav`、`zyt_card`、`zyt_card_title`
- JS 变量/函数：小驼峰，`zyt` 开头：`zytVideoList`、`zytGetVideoList()`、`zytRenderSwiper()`
- 数据库表名：`zyt_` 开头：`zyt_users`、`zyt_videos`、`zyt_categories`、`zyt_favorites`
- 文件名：全小写英文，多词用下划线；图片：`zyt_poster_01.jpg`
- 注释：关键函数写一行用途注释，中文即可

## 5. 页面规划（前台 8 页）

| 页面 | 层级 | 主要功能 |
|---|---|---|
| index.html | 一级 | 底部导航、轮播图、频道入口、推荐列表、页脚 |
| list.html | 二级 | 频道分类筛选（tab）、卡片列表、分页/上拉加载 |
| detail.html | 三级 | URL 传参取 id（detail.html?id=3），海报、简介、演员、相关推荐 |
| play.html | 自选 | 播放器区域（Canvas 遮罩动效）、选集、评论列表 |
| login.html | — | 表单校验、登录接口、token 状态保持 |
| register.html | — | 表单校验、注册接口、用户名唯一性 |
| profile.html | — | 用户信息、收藏列表、观看历史、退出登录 |
| search.html | — | 关键词搜索、热门搜索、结果过滤 |

- 列表页 Flex/Grid 布局；详情页内容必须多于列表项（简介、演员、评分、相关推荐等）。

## 6. 数据库与实体（≥3 个实体，路径A）

SQLite 库文件：`backend/mangotv.db`；建表脚本与测试数据导出到 `backend/zyt.sql`。

| 表名 | 主要字段 | 关联 |
|---|---|---|
| zyt_users | id PK, username, password(加密), nickname, avatar, created_at | — |
| zyt_categories | id PK, name, sort | — |
| zyt_videos | id PK, category_id FK, title, cover, intro, actors, score, year, area, plays, is_recommend | 关联 zyt_categories |
| zyt_favorites | id PK, user_id FK, video_id FK, created_at | 关联 zyt_users / zyt_videos |

- 每表测试数据不少于 10 条（videos 建议不少于 24 条，保证分页效果）。
- 密码加密存储（如 SHA-256）或登录图形验证码——至少实现 1 项（高阶功能评分项）。

## 7. 接口设计（≥5 个，RESTful，统一响应格式）

统一响应：`{ "code": 0, "message": "ok", "data": {...} }`；未登录访问管理接口返回 `{ "code": 401, ... }`。

| 接口 | 方法 | 路径 | 说明 |
|---|---|---|---|
| 视频列表 | GET | /api/videos/list?cid=1&page=1&size=10 | 分页，返回 total 与 list |
| 视频详情 | GET | /api/videos/detail?id=3 | 按 id 返回单条完整数据 |
| 搜索 | GET | /api/videos/search?kw=xxx&page=1 | 关键词过滤并分页 |
| 登录 | POST | /api/user/login | 返回 token 与用户信息 |
| 注册 | POST | /api/user/register | 校验用户名唯一性 |
| 收藏 | GET/POST/DELETE | /api/user/favorites | 个人中心收藏，需 token |
| 后台 CRUD | POST/PUT/DELETE | /api/admin/videos、/api/admin/categories、/api/admin/users | 均需携带 token |
| 统计 | GET | /api/admin/stat/overview | 仪表盘图表数据 |

## 8. 交互与动效规划

JS 效果不少于 6 个（覆盖类型不少于 3 种）：

1. 轮播图 —— 首页推荐位自动/手动切换（Swiper 或原生）
2. tab 选项卡 —— 列表页频道分类切换
3. 搜索过滤 —— search.html 关键词实时过滤
4. 表单校验 —— 登录/注册正则校验（用户名、密码长度、手机号）
5. 本地存储 —— localStorage 保存 token、搜索历史、观看历史
6. 滚动监听 —— 列表页上拉加载更多 / 返回顶部按钮

动画不少于 3 处（canvas、transition、animation 至少覆盖 2 种）：

1. 轮播图切换 transition 动画
2. 卡片/按钮 hover/点击 animation 缩放反馈
3. play.html 播放页 Canvas 绘制动态遮罩/加载效果

每项在报告中记录：用途、触发方式、关键代码；动画标注触发条件、时长、缓动方式。

## 9. 登录与鉴权规则

- 登录成功后将 token 存入 localStorage；后续请求头携带 `Authorization: Bearer <token>`。
- 后台管理页面加载时校验 token，未登录跳转 login.html。
- 管理接口统一中间件校验 token，失败返回 401；前端统一拦截 401 并跳转登录页。

## 10. 后台管理（≥3 个实体）

- 后台页面（admin/ 目录，不计入前台 8 页）：仪表盘 + 视频/分类/用户 三实体管理。
- 每个实体：列表（分页）+ 搜索 + 新增 + 编辑 + 删除；管理字段覆盖前台列表与详情主要内容。
- 仪表盘：ECharts 图表（如各分类视频数量柱状图、播放量趋势），数据来自 /api/admin/stat/overview 真实接口，禁止写死。

## 11. LLM 调用：AI 智能推荐

- 功能：详情页/个人中心「为你推荐」，调用大模型根据用户观看历史与当前视频生成推荐语与片单。
- 要求：密钥不得暴露在前端代码；可后端代理调用，也可前端直连（需在报告中说明）；调用目的、实现方式与效果写入报告。
- 免费额度来源建议：阿里云百炼 / 火山引擎 / 七牛。

## 12. Git 与提交规范

- git init 后每完成一个功能提交一次：`feat: 首页轮播图`、`fix: 修复分页参数`、`docs: 补充接口文档`。
- 提交不少于 3 次，禁止一次性 push；推送至 GitHub/Gitee 公开仓库。
- 源码包不含 node_modules、.env，总大小 < 50M。

## 13. 成果物清单（对照评分自查）

- [ ] 前台 8 页 + 后台管理页，viewport 正确，结构完整
- [ ] agents.md（本文件）、README.md（概况/技术架构/运行步骤）
- [ ] 接口文档（请求参数 + 响应示例）、数据库文档（zyt.sql 可重建）、提示词记录 ≥10 条（含时间、模型、提示词）
- [ ] 演示视频 MP4，1–3 分钟，本人出镜或语音，含 AI 使用说明
- [ ] 项目报告：Git 链接、参考截图（页面相似度依据）、提示词截图、每页运行截图
- [ ] 无 CDN、无 node_modules、命名前缀 zyt、文件头注释齐全
