# 芒果TV移动端网站（仿芒果TV高保真还原）

> 作者: 朱禹同  学号: 24002120225  时间: 2026-12-05

## 一、项目概况

本项目为「仿芒果TV移动端网站」课程设计作品：以芒果TV App 为参考进行**高保真还原**，面向移动端（以 **375px 视口**为准，不要求响应式），包含前台 10 个页面与后台管理系统（另有 db_view.html 数据库查看页，不计入前台页数），前后端分离——前台页面只做结构与样式，数据一律通过 `fetch` 调用 `/api/*` 接口渲染，不写死数据。

- 项目选题：仿「芒果TV」移动端网站（一人一题，独立完成）
- 项目规则：见 `agents.md`（命名前缀 `zyt`、无框架、无 CDN 等硬性约束）
- 本地访问地址：`http://localhost:8225`（前台静态页面与后端 Express 服务统一端口）

## 二、技术架构

| 层次 | 技术 | 说明 |
|---|---|---|
| 前端 | HTML5 + CSS3 + 原生 JavaScript (ES6+) | 不使用 Vue/React/jQuery/Bootstrap 及任何 UI 组件库；页面共用外部样式 `css/zhuyutong.css` |
| 图标 | iconfont 本地字体包 | 存放于 `font_5258064_syhimd27dy/`（Symbol 引用，全本地，底部导航/搜索/播放/收藏等多处使用） |
| 图表 | ECharts（本地 `js/lib/echarts.min.js`） | 仅后台仪表盘使用，禁止 CDN |
| 后端 | Node.js + Express 4 | `backend/server.js` 统一提供静态托管与全部 API，端口 **8225** |
| 数据库 | SQLite（better-sqlite3 驱动，WAL 模式） | 单文件库 `backend/mangotv.db`，首次启动自动执行 `backend/zyt.sql` 建表灌数据 |
| 鉴权 | HMAC-SHA256 无状态 token | 登录返回 `token`，请求头 `Authorization: Bearer <token>`，有效期 7 天 |
| AI | 硅基流动 LLM（`Qwen/Qwen2.5-7B-Instruct`） | AI 智能推荐，后端代理调用，密钥仅存 `backend/.env` |

接口风格接近 RESTful，统一响应格式 `{ "code": 0, "message": "ok", "data": {...} }`，未登录/无权限返回 `code: 401`。

## 三、目录结构

```
mm/
├── start.bat                  # 一键启动脚本（首次运行自动 npm install）
├── agents.md                  # 项目规则文件
├── README.md                  # 本文件
├── frontend/                  # 前端（移动端前台 + PC端管理后台，全部静态页面）
│   ├── index.html             # 首页（轮播图/频道入口/猜你喜欢/全部节目上拉加载）
│   ├── list.html              # 短剧频道列表页（分类tab/卡片列表/分页）
│   ├── search.html            # 搜索页（关键词搜索/热门搜索/结果分页）
│   ├── play.html              # 播放/详情页（Canvas扫光/详情/选集/评论/AI推荐）
│   ├── login.html             # 登录页（表单校验/SHA-256/token保持）
│   ├── register.html          # 注册页（表单校验/用户名唯一性）
│   ├── profile.html           # 个人中心（用户信息/收藏/观看历史/退出登录）
│   ├── vip.html               # 会员页（深色主题）
│   ├── mall.html              # 周边商城页
│   ├── ai.html                # AI助手聊天页
│   ├── css/                   # zhuyutong.css（公共）、zyt_home.css、zyt_play.css、zyt_user.css
│   ├── js/                    # zyt_common.js（公共）、zyt_data.js、按页面拆分的 zyt_*.js
│   │   └── lib/echarts.min.js # ECharts 本地库
│   ├── images/                # 本地海报、轮播图、头像等图片资源
│   ├── font_5258064_syhimd27dy/ # iconfont 本地字体包（iconfont.js Symbol 方式引入）
│   └── admin/                 # PC端管理后台（login.html 登录 + index.html 单页应用 + zyt_admin_*.js + zyt_admin.css）
├── backend/                   # 后端：server.js（Express）、db.js、zyt.sql（建表+测试数据）、mangotv.db、.env
└── docs/                      # api.md（接口文档）、database.md（数据库文档）、prompts.md（提示词记录）
```

## 四、本地运行步骤

1. **安装 Node.js**（建议 16 及以上版本，自带 npm）。
2. **启动服务**（二选一）：
   - 双击项目根目录的 `start.bat`——首次运行自动执行 `npm install` 安装依赖，然后启动服务；
   - 或命令行手动执行：
     ```bash
     cd backend
     npm install
     node server.js
     ```
   启动成功后控制台输出 `[server] 芒果TV后端已启动: http://localhost:8225`；数据库为空时会自动执行 `zyt.sql` 完成初始化。
3. **访问前台**：浏览器打开 <http://localhost:8225/index.html>，按 F12 打开开发者工具切换到手机模拟（**375px 视口**体验最佳）。前台演示账号：`zyt / 123456`。
4. **访问后台**：浏览器打开 <http://localhost:8225/admin/index.html>，账号 `admin / 123456`（管理员）。
5. （可选）**AI 推荐配置**：在 `backend/.env` 中配置硅基流动的 `SILICONFLOW_API_KEY` / `SILICONFLOW_BASE_URL` / `SILICONFLOW_MODEL`；未配置或调用失败时自动回退本地热门推荐，页面功能不受影响。

> 注意：`backend/.env` 与 `backend/node_modules` 不随源码分发；`start.bat` 会自动安装依赖。数据库重建方法见 `docs/database.md`。

## 五、功能清单

### 前台 9 页

| 页面 | 主要功能 |
|---|---|
| index.html 首页 | 轮播图（自动播放/圆点/触摸切换）、圆形频道入口、「猜你喜欢」推荐、「全部节目」上拉加载分页 |
| list.html 短剧列表 | 分类 tab 筛选、卡片列表、分页/上拉加载 |
| search.html 搜索 | 关键词搜索（匹配标题/主演/简介）、热门搜索、结果分页 |
| play.html 播放/详情页 | Canvas 扫光动效、视频详情（海报/简介/演员/评分/分类）、页签（详情/讨论评论）、收藏与底部操作栏、**AI 智能推荐** |
| login.html 登录 | 表单正则校验、密码 SHA-256 摘要后传输、token 存入 localStorage 保持登录态 |
| register.html 注册 | 表单校验、调用注册接口校验用户名唯一性 |
| profile.html 个人中心 | 用户信息、收藏列表、观看历史、退出登录 |
| vip.html 会员 | 会员中心页（深色主题 TabBar 变体） |
| mall.html 周边 | 周边商城页 |

交互与动效：轮播图切换、tab 选项卡、搜索过滤、表单校验、localStorage 本地存储、滚动监听上拉加载/返回顶部；动画覆盖 transition（轮播/卡片）、animation（缩放反馈）、Canvas（播放页扫光）。

### 后台管理（admin/，不计入前台页面数）

- **仪表盘**：用户/视频/收藏总数与播放量总和统计卡片，ECharts 柱状图（各分类视频数量）+ 折线图（近 7 天观看趋势），数据全部来自真实接口 `/api/admin/stat/overview`，禁止写死。
- **视频管理**：分页列表 + 标题模糊搜索 + 新增/编辑/删除（字段覆盖前台列表与详情：分类、标题、副标题、封面、角标、评分、年份、地区、主演、简介、播放量、推荐位）。
- **分类管理**：分页列表 + 新增/编辑/删除（启用/停用状态；被视频引用的分类不可删除）。
- **用户管理**：分页列表（不返回密码）+ 新增/编辑/删除（密码须为 SHA-256 hex；不可删除当前登录管理员自己）。

后端接口共 25 个，详见 `docs/api.md`。

## 六、AI 智能推荐实现说明

- **功能入口**：播放页 `play.html` 的「AI 智能推荐」模块（需登录）。
- **调用链路**（后端代理模式）：
  1. 前端 `POST /api/ai/recommend`（携带登录 token，可选传当前 `video_id`）；
  2. 后端组装用户画像：最近观看历史（去重 10 条）+ 收藏（10 条）+ 当前正在看的视频；
  3. 后端代理调用硅基流动 `chat/completions`（模型 `Qwen/Qwen2.5-7B-Instruct`，temperature 0.8，15 秒超时），system 提示词约束模型只输出 `{"text":"推荐语","titles":[5 个标题]}` 格式 JSON（提示词原文见 `docs/prompts.md`）；
  4. 后端解析模型返回，将标题与库内 `zyt_videos` 做三级模糊匹配（精确 → LIKE → 反向 LIKE），去重取最多 5 条**真实视频**，不足按播放量补齐；
  5. 返回推荐语 + 真实片单给前端渲染。
- **安全性**：API 密钥仅存于后端 `backend/.env`，前端代码与接口响应中均不出现密钥；Express 已拦截 `/backend` 路径下 `.env`、`mangotv.db` 等敏感文件的直接访问（返回 403）。
- **降级策略**：模型调用超时/接口异常/解析失败时，自动回退本地推荐（按播放量倒序取 5 条热门视频），响应 `code` 仍为 0，前端无感知，页面不报错。

## 七、相关文档

| 文档 | 内容 |
|---|---|
| `docs/api.md` | 接口文档：统一响应格式、鉴权方式、全部 27 个接口的参数与响应示例、curl 调试示例 |
| `docs/database.md` | 数据库文档：5 张表结构与字段说明、表关联关系、测试数据规模、密码 SHA-256 存储说明、数据库重建方法 |
| `docs/prompts.md` | AI 提示词记录：130 条开发与运行时提示词（含 AI 推荐实际发送的 system/user 提示词原文） |

## 八、发布链接

- GitHub 仓库：<https://github.com/8zz955/zyt225->
- 本地访问：`http://localhost:8225`（运行 `start.bat` 后）
