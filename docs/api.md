# docs/api.md — 芒果TV移动端网站 接口文档

> 作者: 朱禹同  学号: 24002120225  时间: 2026-12-05
> 依据实际代码 `backend/server.js`、`backend/db.js` 编写，接口路径、参数名、字段名均与代码一致。
> 服务地址：`http://127.0.0.1:8225`（Express 统一服务，端口 8225）。

---

## 1. 统一响应格式

所有 `/api/*` 接口返回统一 JSON 结构：

```json
{ "code": 0, "message": "ok", "data": { ... } }
```

| 字段 | 类型 | 说明 |
|---|---|---|
| code | number | `0` 成功；`1` 业务失败；`401` 未登录 / token 无效 / 无管理员权限 |
| message | string | 提示信息，成功默认 `ok`，失败为中文错误原因 |
| data | object / null | 业务数据，失败时为 `null` |

> 注意：业务接口的 HTTP 状态码恒为 `200`（错误中间件亦返回 JSON），**成功与否看 `code` 字段**，前端 `js/zyt_common.js` 的 `zytRequest()` 据此统一处理。

## 2. 鉴权说明

- **token 获取**：`POST /api/user/login` 登录成功后返回。
- **token 结构**：`base64url(JSON{uid, exp})` + `.` + `HMAC-SHA256` 签名（密钥 `AUTH_SECRET`，默认 `zyt_mangotv_secret_2026`，可由 `backend/.env` 覆盖）。无状态 token，服务端不存储会话。
- **有效期**：7 天（`TOKEN_DAYS = 7`），过期返回 401。
- **携带方式**：请求头 `Authorization: Bearer <token>`。
- **401 行为**：所有需要登录的接口在未登录 / token 无效 / token 过期 / 用户不存在时返回：

```json
{ "code": 401, "message": "未登录或token缺失", "data": null }
```

  401 的 `message` 共 5 种：`未登录或token缺失`、`token无效`、`登录已过期，请重新登录`、`用户不存在`、`需要管理员权限`（最后一种为管理员中间件 `zytAdminAuth` 校验 `is_admin !== 1` 时返回）。
- **前端处理**：`zytRequest()` 拦截 `code === 401`，清除 `localStorage` 中的登录态并跳转 `login.html`。

## 3. 接口总览

| 模块 | 方法 | 路径 | 鉴权 |
|---|---|---|---|
| 公共 | GET | /api/categories | 无 |
| 公共 | GET | /api/videos/list | 无 |
| 公共 | GET | /api/videos/detail | 无 |
| 公共 | GET | /api/videos/search | 无 |
| 公共 | POST | /api/user/register | 无 |
| 公共 | POST | /api/user/login | 无 |
| 用户中心 | GET | /api/user/favorites | 登录 |
| 用户中心 | POST | /api/user/favorites | 登录 |
| 用户中心 | DELETE | /api/user/favorites | 登录 |
| 用户中心 | GET | /api/user/history | 登录 |
| 用户中心 | POST | /api/user/history | 登录 |
| AI 推荐 | POST | /api/ai/recommend | 登录 |
| 后台管理 | GET | /api/admin/videos | 管理员 |
| 后台管理 | POST | /api/admin/videos | 管理员 |
| 后台管理 | PUT | /api/admin/videos/:id | 管理员 |
| 后台管理 | DELETE | /api/admin/videos/:id | 管理员 |
| 后台管理 | GET | /api/admin/categories | 管理员 |
| 后台管理 | POST | /api/admin/categories | 管理员 |
| 后台管理 | PUT | /api/admin/categories/:id | 管理员 |
| 后台管理 | DELETE | /api/admin/categories/:id | 管理员 |
| 后台管理 | GET | /api/admin/users | 管理员 |
| 后台管理 | POST | /api/admin/users | 管理员 |
| 后台管理 | PUT | /api/admin/users/:id | 管理员 |
| 后台管理 | DELETE | /api/admin/users/:id | 管理员 |
| 后台管理 | GET | /api/admin/stat/overview | 管理员 |

---

## 4. 公共模块（无需登录）

### 4.1 GET /api/categories — 分类列表（仅启用）

查询启用的分类（`status=1`），按 `sort` 升序，供首页频道入口、列表页 tab 使用。

**请求参数**：无

**成功响应**：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      { "id": 1, "name": "短剧", "sort": 1 },
      { "id": 2, "name": "综艺", "sort": 2 },
      { "id": 3, "name": "电视剧", "sort": 3 },
      { "id": 4, "name": "动漫", "sort": 4 },
      { "id": 5, "name": "纪录片", "sort": 5 },
      { "id": 6, "name": "电影", "sort": 6 }
    ]
  }
}
```

### 4.2 GET /api/videos/list — 视频分页列表

按分类过滤、按 `id` 倒序分页；`cid=0` 或不传时返回全部视频。

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| cid | number | 否 | 0 | `1` | 分类 id（1=短剧、2=综艺…） |
| page | number | 否 | 1 | `1` | 页码，最小 1 |
| size | number | 否 | 10 | `10` | 每页条数，最小 1 |

**请求示例**：`GET /api/videos/list?cid=1&page=1&size=10`

**成功响应**（短剧分类共 7 条测试数据，此处节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 7,
    "list": [
      {
        "id": 24, "category_id": 1, "title": "重生之快乐练习生",
        "sub": "娱乐逆袭短剧", "cover": "images/d_cxe.jpg", "badge": "HOT",
        "score": 7.3, "year": 2026, "area": "内地", "actors": "林一诺,程野",
        "intro": "过气艺人重生回出道前夜，这次他要快乐追梦不内耗。",
        "plays": 118.9, "is_recommend": 0
      },
      { "id": 23, "category_id": 1, "title": "锦绣长安", "...": "……" }
    ]
  }
}
```

### 4.3 GET /api/videos/detail — 视频详情

按 id 返回单条完整数据，`LEFT JOIN` 分类表附带头部多一个 `category_name` 字段。

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| id | number | 是 | `1` | 视频 id |

**请求示例**：`GET /api/videos/detail?id=1`

**成功响应**：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "id": 1, "category_id": 2, "title": "后会友期",
    "sub": "更新至12-04期", "cover": "images/card_hhyq.jpg", "badge": "正在追",
    "score": 8.8, "year": 2026, "area": "内地", "actors": "许飞,白小纯,海棠",
    "intro": "芒果TV全新全景式环游竞演综艺，好友结伴出发，在旅途中用歌声记录友情与故事。",
    "plays": 885.7, "is_recommend": 1, "category_name": "综艺"
  }
}
```

**失败响应**（id 不存在）：

```json
{ "code": 1, "message": "视频不存在", "data": null }
```

### 4.4 GET /api/videos/search — 关键词搜索

对 `title` / `actors` / `intro` 三字段做 `LIKE %kw%` 模糊匹配并分页，按 `id` 倒序。

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| kw | string | 否 | 空 | `侦探` | 关键词（自动 trim） |
| page | number | 否 | 1 | `1` | 页码 |
| size | number | 否 | 10 | `10` | 每页条数 |

**请求示例**：`GET /api/videos/search?kw=侦探&page=1&size=10`

**成功响应**（测试数据中命中 2 条）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 2,
    "list": [
      {
        "id": 25, "category_id": 2, "title": "大侦探·时空迷案",
        "sub": "推理综艺新季", "cover": "images/card_msd.jpg", "badge": "正在追",
        "score": 9.0, "year": 2026, "area": "内地", "actors": "何炅,撒贝宁",
        "intro": "时空折叠的多重诡计，名侦探团重返迷案现场寻找唯一真相。",
        "plays": 574.3, "is_recommend": 1
      },
      {
        "id": 7, "category_id": 2, "title": "名侦探学院第十季",
        "sub": "益智 · 剧本杀 · 游戏", "cover": "images/card_mzt.jpg", "badge": "正在追",
        "score": 9.1, "year": 2026, "area": "内地", "actors": "文韬,齐思钧,蒲熠星",
        "intro": "名学男团十年之约，高能推理与欢乐团建并存的神仙综艺。",
        "plays": 512.0, "is_recommend": 1
      }
    ]
  }
}
```

### 4.5 POST /api/user/register — 用户注册

用户名唯一性校验；`password` 为**前端已计算好的 SHA-256 hex 字符串**，后端直接入库（见 docs/database.md 密码说明）。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| username | string | 是 | `user09` | 用户名，唯一 |
| password | string | 是 | `8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92` | 前端 SHA-256 hex（示例为 `123456` 的摘要） |
| nickname | string | 否 | `小新` | 昵称，缺省取 username |

**请求示例**：

```json
POST /api/user/register
Content-Type: application/json

{ "username": "user09", "password": "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", "nickname": "小新" }
```

**成功响应**：

```json
{ "code": 0, "message": "注册成功", "data": { "id": 11, "username": "user09", "nickname": "小新" } }
```

**失败响应**：

```json
{ "code": 1, "message": "用户名已存在", "data": null }
```

```json
{ "code": 1, "message": "用户名和密码不能为空", "data": null }
```

### 4.6 POST /api/user/login — 用户登录

比对密码字段（SHA-256 hex）相等后签发 token；`is_admin=1` 的账号可访问后台接口。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| username | string | 是 | `zyt` | 用户名（后台演示账号 `admin`） |
| password | string | 是 | `8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92` | 前端 SHA-256 hex |

**请求示例**：

```json
POST /api/user/login
Content-Type: application/json

{ "username": "zyt", "password": "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92" }
```

**成功响应**：

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJ1aWQiOjIsImV4cCI6MTc5MTIzNDU2Nzg5MH0.4Zx9…（base64url 载荷.HMAC 签名，此处省略）",
    "user": { "username": "zyt", "nickname": "nezyt", "is_admin": 0 }
  }
}
```

**失败响应**：

```json
{ "code": 1, "message": "用户名或密码错误", "data": null }
```

---

## 5. 用户中心模块（需登录，Header 携带 `Authorization: Bearer <token>`）

### 5.1 GET /api/user/favorites — 收藏列表

收藏表 `LEFT JOIN` 视频表，按收藏时间倒序返回。

**请求参数**：无（仅需 token）

**成功响应**（账号 `zyt` 的收藏）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      { "id": 5, "video_id": 4, "created_at": "2026-12-03 10:00:00", "title": "古乐风华录", "cover": "images/card_gl.jpg", "score": 7.9 },
      { "id": 4, "video_id": 2, "created_at": "2026-11-29 10:00:00", "title": "密室大逃脱8大神版", "cover": "images/card_msd.jpg", "score": 8.5 }
    ]
  }
}
```

> 注：`created_at` 由种子数据按 `datetime('now','-N day')` 生成，实际值随运行日期变化，此处为示例。

### 5.2 POST /api/user/favorites — 新增收藏

幂等操作：已收藏则不重复插入。成功后返回最新收藏列表。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| video_id | number | 是 | `7` | 视频 id |

**请求示例**：`{ "video_id": 7 }`

**成功响应**：同 5.1，返回更新后的完整收藏列表 `data.list`。

**失败响应**：

```json
{ "code": 1, "message": "video_id 不能为空", "data": null }
```

### 5.3 DELETE /api/user/favorites?video_id=7 — 删除收藏

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| video_id | number | 是 | `7` | 要取消收藏的视频 id |

**成功响应**：同 5.1，返回删除后的最新收藏列表 `data.list`（删除不存在的收藏同样返回成功）。

**失败响应**：

```json
{ "code": 1, "message": "video_id 不能为空", "data": null }
```

### 5.4 GET /api/user/history — 观看历史列表

按观看时间倒序，最多返回 100 条。

**请求参数**：无（仅需 token）

**成功响应**（账号 `zyt`，节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      { "id": 14, "video_id": 28, "created_at": "2026-12-05 09:30:00", "title": "星轨信使", "cover": "images/p_ep2.jpg" },
      { "id": 13, "video_id": 22, "created_at": "2026-12-04 09:30:00", "title": "长风渡月", "cover": "images/card_gl.jpg" }
    ]
  }
}
```

### 5.5 POST /api/user/history — 记录观看历史

同一用户对同一视频**当天只记一条**（`date(created_at)=date('now','localtime')` 去重）。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| video_id | number | 是 | `9` | 视频 id |

**请求示例**：`{ "video_id": 9 }`

**成功响应**：

```json
{ "code": 0, "message": "ok", "data": { "ok": true } }
```

**失败响应**：

```json
{ "code": 1, "message": "video_id 不能为空", "data": null }
```

---

## 6. AI 智能推荐模块（需登录）

### 6.1 POST /api/ai/recommend — AI 个性化推荐

后端代理调用硅基流动（SiliconFlow）大模型 `Qwen/Qwen2.5-7B-Instruct`：组装用户画像（最近观看 + 收藏 + 当前视频）→ 请求模型返回 JSON（推荐语 + 5 个标题）→ 标题与库内视频三级模糊匹配（精确 → LIKE → 反向 LIKE，去重，最多 5 条）→ 不足 5 条按播放量补齐。**任何环节失败（超时 15s / 接口非正常响应 / 解析失败）均回退本地热门推荐**（按 `plays` 倒序取 5 条），且回退响应 `code` 仍为 `0`，前端无感知。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
|---|---|---|---|---|
| video_id | number | 否 | `1` | 当前正在看的视频 id；传入时用户画像额外附带"当前正在看《…》"，不传仅按历史+收藏推荐 |

**请求示例**：

```json
POST /api/ai/recommend
Authorization: Bearer <token>
Content-Type: application/json

{ "video_id": 1 }
```

**成功响应（AI 调用成功）**：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "text": "追完竞演综艺还想看？这几部高分综艺和短剧同样上头！",
    "list": [
      { "id": 14, "category_id": 2, "title": "声生不息·天涯共此时", "sub": "第3期", "cover": "images/banner4.jpg", "badge": "HOT", "score": 8.9, "year": 2026, "area": "内地", "actors": "林俊杰,孙燕姿", "intro": "港乐季之后再启新篇，用歌声连接天涯。", "plays": 660.9, "is_recommend": 1 },
      { "id": 7, "category_id": 2, "title": "名侦探学院第十季", "…": "……" }
    ]
  }
}
```

> `text` 为模型生成的一句话推荐语（动态内容，每次可能不同）；`list` 为库内真实视频记录（最多 5 条，含完整视频字段）。

**成功响应（AI 调用失败，自动回退本地推荐）**：

```json
{
  "code": 0,
  "message": "AI调用失败，已回退本地推荐",
  "data": {
    "text": "根据全网热播为你精选的片单",
    "list": [
      { "id": 1, "title": "后会友期", "plays": 885.7, "…": "……" },
      { "id": 14, "title": "声生不息·天涯共此时", "plays": 660.9, "…": "……" },
      { "id": 2, "title": "密室大逃脱8大神版", "plays": 632.4, "…": "……" },
      { "id": 25, "title": "大侦探·时空迷案", "plays": 574.3, "…": "……" },
      { "id": 15, "title": "大浪淘沙", "plays": 530.4, "…": "……" }
    ]
  }
}
```

**失败响应（未登录）**：

```json
{ "code": 401, "message": "未登录或token缺失", "data": null }
```

> 配置说明：硅基流动接口地址、密钥、模型名由 `backend/.env` 的 `SILICONFLOW_BASE_URL` / `SILICONFLOW_API_KEY` / `SILICONFLOW_MODEL` 配置，密钥仅存在于后端，不暴露给前端。

---

## 7. 后台管理模块（需登录且 `is_admin=1`）

统一携带 `Authorization: Bearer <admin_token>`；普通用户 token 访问返回：

```json
{ "code": 401, "message": "需要管理员权限", "data": null }
```

### 7.1 GET /api/admin/videos — 视频分页列表（管理）

按标题 `LIKE %kw%` 模糊搜索（kw 为空即全量），`id` 倒序分页，附 `category_name`。

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| kw | string | 否 | 空 | `综艺` | 标题模糊关键词 |
| page | number | 否 | 1 | `1` | 页码 |
| size | number | 否 | 10 | `10` | 每页条数 |

**请求示例**：`GET /api/admin/videos?kw=&page=1&size=10`

**成功响应**（当前库共 32 条，按 id 倒序，节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 32,
    "list": [
      {
        "id": 33, "category_id": 1, "title": "了不起啊朋友 第一季", "sub": "落魄菜道天才为弟弟重返赛场",
        "cover": "images/zyt_drama_card4.jpg", "badge": "", "score": 8.3, "year": 2026,
        "area": "内地", "actors": "许凯,张凌赫",
        "intro": "曾经的料理天才为守护弟弟重返竞技场，浪漫文旅美食之旅热血笑泪齐飞。",
        "plays": 430.5, "is_recommend": 0, "category_name": "短剧"
      },
      { "id": 32, "category_id": 1, "title": "此处通往繁星", "…": "……", "category_name": "短剧" }
    ]
  }
}
```

### 7.2 POST /api/admin/videos — 视频新增

**请求参数**（JSON Body，`title` 必填，其余有默认值）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| category_id | number | 否 | 1 | `1` | 分类 id |
| title | string | 是 | — | `雪线救援` | 标题 |
| sub | string | 否 | `''` | `都市救援短剧` | 副标题 |
| cover | string | 否 | `''` | `images/d_zb.jpg` | 封面图路径 |
| badge | string | 否 | `''` | `HOT` | 角标文案 |
| score | number | 否 | 0 | `8.1` | 评分 |
| year | number | 否 | 2026 | `2026` | 年份 |
| area | string | 否 | `内地` | `港台` | 地区 |
| actors | string | 否 | `''` | `王劲松,刘奕君` | 主演（顿号/逗号分隔字符串） |
| intro | string | 否 | `''` | `一句话简介…` | 简介 |
| plays | number | 否 | 0 | `100.5` | 播放量（单位：万） |
| is_recommend | number | 否 | 0 | `1` | 是否首页推荐位 0/1 |

**请求示例**：

```json
{ "category_id": 1, "title": "雪线救援", "sub": "高原救援短剧", "badge": "NEW", "score": 7.9, "actors": "李现,周依然", "intro": "雪山救援队的生死时刻。", "plays": 50.0, "is_recommend": 0 }
```

**成功响应**：

```json
{ "code": 0, "message": "新增成功", "data": { "id": 29 } }
```

**失败响应**：

```json
{ "code": 1, "message": "标题不能为空", "data": null }
```

### 7.3 PUT /api/admin/videos/:id — 视频编辑

部分更新：Body 中出现哪些字段（`!== undefined`）就更新哪些，数字字段自动转 number。

**请求参数**：路径 `id`（视频 id）+ JSON Body（字段同 7.2，全部可选）。

**请求示例**：`PUT /api/admin/videos/28`，Body：`{ "score": 8.8, "badge": "热播" }`

**成功响应**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 28 } }
```

**失败响应**：

```json
{ "code": 1, "message": "视频不存在", "data": null }
```

```json
{ "code": 1, "message": "无可更新字段", "data": null }
```

### 7.4 DELETE /api/admin/videos/:id — 视频删除

**请求示例**：`DELETE /api/admin/videos/29`

**成功响应**：

```json
{ "code": 0, "message": "删除成功", "data": { "id": 29 } }
```

**失败响应**：

```json
{ "code": 1, "message": "视频不存在", "data": null }
```

### 7.5 GET /api/admin/categories — 分类分页列表（含停用）

按 `sort` 升序分页，返回全部字段（含 `status`）。

**请求参数**（Query）：`page`（默认 1）、`size`（默认 10）。

**成功响应**（共 10 条，节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 10,
    "list": [
      { "id": 1, "name": "短剧", "sort": 1, "status": 1 },
      { "id": 2, "name": "综艺", "sort": 2, "status": 1 }
    ]
  }
}
```

### 7.6 POST /api/admin/categories — 分类新增

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| name | string | 是 | — | `体育` | 分类名 |
| sort | number | 否 | 0 | `11` | 排序权重 |
| status | number | 否 | 0 | `1` | 1 启用 / 0 停用 |

**成功响应**：

```json
{ "code": 0, "message": "新增成功", "data": { "id": 11 } }
```

**失败响应**：

```json
{ "code": 1, "message": "分类名不能为空", "data": null }
```

### 7.7 PUT /api/admin/categories/:id — 分类编辑

部分更新 `name` / `sort` / `status`。

**请求示例**：`PUT /api/admin/categories/11`，Body：`{ "status": 1 }`

**成功响应**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 11 } }
```

**失败响应**：`分类不存在` / `无可更新字段`（code 1）。

### 7.8 DELETE /api/admin/categories/:id — 分类删除

该分类下仍有视频引用时拒绝删除（返回当前引用数）。

**请求示例**：`DELETE /api/admin/categories/1`

**失败响应**（分类 1「短剧」下有 7 个视频）：

```json
{ "code": 1, "message": "该分类下仍有 7 个视频，无法删除", "data": null }
```

**成功响应**（无引用的分类，如新增后未使用的 id=11）：

```json
{ "code": 0, "message": "删除成功", "data": { "id": 11 } }
```

另有失败情形：`分类不存在`（code 1）。

### 7.9 GET /api/admin/users — 用户分页列表

**不返回密码字段**，按 `id` 升序分页。

**请求参数**（Query）：`page`（默认 1）、`size`（默认 10）。

**成功响应**（当前库共 13 条，节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 13,
    "list": [
      { "id": 1, "username": "admin", "nickname": "管理员", "avatar": "images/m_s1.jpg", "is_admin": 1, "created_at": "2026-11-05 10:00:00" },
      { "id": 2, "username": "zyt", "nickname": "nezyt", "avatar": "images/m_s2.jpg", "is_admin": 0, "created_at": "2026-11-06 10:00:00" }
    ]
  }
}
```

### 7.10 POST /api/admin/users — 用户新增

`password` 必须为前端生成的 SHA-256 hex（此处不做格式强校验，编辑接口校验）。

**请求参数**（JSON Body）：

| 参数 | 类型 | 必填 | 默认 | 示例 | 说明 |
|---|---|---|---|---|---|
| username | string | 是 | — | `user10` | 用户名，唯一 |
| password | string | 是 | — | `8d969eef…c92`（64 位 hex） | SHA-256 摘要 |
| nickname | string | 否 | 取 username | `小可爱` | 昵称 |
| avatar | string | 否 | `''` | `images/m_s3.jpg` | 头像路径 |
| is_admin | number | 否 | 0 | `0` | 1 管理员 / 0 普通用户 |

**成功响应**：

```json
{ "code": 0, "message": "新增成功", "data": { "id": 11 } }
```

**失败响应**：`用户名和密码不能为空` / `用户名已存在`（code 1）。

### 7.11 PUT /api/admin/users/:id — 用户编辑

部分更新 `nickname` / `avatar` / `is_admin` / `password`；`password` 若传入必须匹配 `/^[0-9a-f]{64}$/`。

**请求示例**：`PUT /api/admin/users/11`，Body：`{ "nickname": "新昵称", "is_admin": 0 }`

**成功响应**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 11 } }
```

**失败响应**：

```json
{ "code": 1, "message": "密码必须为 SHA-256 hex", "data": null }
```

另有：`用户不存在` / `无可更新字段`（code 1）。

### 7.12 DELETE /api/admin/users/:id — 用户删除

不允许删除当前登录的管理员账号自己。

**请求示例**：`DELETE /api/admin/users/11`

**成功响应**：

```json
{ "code": 0, "message": "删除成功", "data": { "id": 11 } }
```

**失败响应**：

```json
{ "code": 1, "message": "不能删除当前登录的管理员账号", "data": null }
```

```json
{ "code": 1, "message": "用户不存在", "data": null }
```

### 7.13 GET /api/admin/stat/overview — 统计总览（仪表盘）

返回四项总数、各分类视频数量（含停用分类，计数为 0 也返回）、近 7 天观看趋势（按天计数，缺失日期补 0）。

**请求参数**：无（仅需管理员 token）

**成功响应**（示例值基于种子数据，`trend` 日期随运行日变化）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "totals": { "users": 10, "videos": 28, "favorites": 6, "plays_sum": 9187.1 },
    "categoryStats": [
      { "name": "短剧", "count": 7 },
      { "name": "综艺", "count": 9 },
      { "name": "电视剧", "count": 4 },
      { "name": "动漫", "count": 3 },
      { "name": "纪录片", "count": 2 },
      { "name": "电影", "count": 3 },
      { "name": "音乐", "count": 0 },
      { "name": "少儿", "count": 0 },
      { "name": "教育", "count": 0 },
      { "name": "游戏", "count": 0 }
    ],
    "trend": [
      { "date": "11-29", "count": 2 },
      { "date": "11-30", "count": 4 },
      { "date": "12-01", "count": 4 },
      { "date": "12-02", "count": 6 },
      { "date": "12-03", "count": 4 },
      { "date": "12-04", "count": 5 },
      { "date": "12-05", "count": 5 }
    ]
  }
}
```

> `totals.plays_sum` 为全部视频播放量之和（`SUM(plays)` 四舍五入 1 位小数）；`trend` 的 `date` 格式 `MM-DD`，`count` 为当日 `zyt_history` 记录数。

---

## 8. 静态资源与其他

- 服务在 API 路由之后托管项目根目录（`express.static`），可直接访问 `index.html`、`admin/index.html`、`images/*` 等。
- `/backend` 路径下对 `.env`、`mangotv.db`、`.db-*`（WAL 附属文件）的访问返回 HTTP `403 Forbidden`，防止敏感文件外泄。
- 服务全局错误处理：任何未捕获异常返回 `{ "code": 1, "message": "<错误信息>", "data": null }`。

## 9. 调试示例（curl）

```bash
# 登录获取 token（密码为 123456 的 SHA-256 hex）
curl -X POST http://127.0.0.1:8225/api/user/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin\",\"password\":\"8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92\"}"

# 携带 token 访问后台统计
curl http://127.0.0.1:8225/api/admin/stat/overview \
  -H "Authorization: Bearer <上一步返回的token>"
```
