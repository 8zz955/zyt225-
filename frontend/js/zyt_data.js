/* ============================================================
   文件名: zyt_data.js
   说明: 芒果TV移动端网站 - 本地静态运营数据（视频/分类/用户已改走 /api 接口，此处仅存纯静态数据）
   作者: 朱禹同  学号: 24002120225
   时间: 2026-12-05
   ============================================================ */

window.ZYT_DATA = {
  /* 首页轮播图 */
  banners: [
    { id: 1, img: "images/banner1.jpg", badge: "预告", title: "先出发再说·22点开播", sub: "马思纯李沁张婉意开启“P人”随心之旅！" },
    { id: 2, img: "images/banner2.jpg", title: "爱的修学旅行", sub: "每周三20:00提前看大结局" },
    { id: 3, img: "images/banner3.jpg", title: "灿烂如野", sub: "看了不燃心 · 全网首播" },
    { id: 4, img: "images/banner4.jpg", title: "声生不息·天涯共此时", sub: "第3期 · 独家冠名" }
  ],

  /* 首页圆形频道入口 */
  circles: [
    { id: 1, img: "images/c_hhyq.jpg", name: "后会友期",   vid: 1 },
    { id: 2, img: "images/c_tjc.jpg",  name: "檀健次动态", vid: 7 },
    { id: 3, img: "images/c_xf.jpg",   name: "许飞来声生", vid: 14 },
    { id: 4, img: "images/c_bxc.jpg",  name: "白小纯",     vid: 4 },
    { id: 5, img: "images/c_lc.jpg",   name: "灵创剧场",   vid: 6 }
  ],

  /* 短剧页筛选 */
  dramaTabs: ["全部短剧", "浪漫文旅", "国风古韵", "甜蜜爱恋", "悬疑复仇", "都市逆袭"],

  /* 播放页选集 */
  episodes: [
    { id: 1, img: "images/card_hhyq.jpg",  title: "抢鲜版：真心话抢先看", date: "2026-10-30", vip: true, playing: true },
    { id: 2, img: "images/p_ep2.jpg", title: "第4期上：我们能翻篇吗？", date: "2026-11-05", vip: true, playing: false },
    { id: 3, img: "images/zyt_drama_card1.jpg", title: "第4期下：答案揭晓！",     date: "2026-11-05", vip: true, playing: false },
    { id: 4, img: "images/zyt_drama_slide2.jpg", title: "第3期：重逢即是队友",   date: "2026-10-29", vip: false, playing: false }
  ],

  /* 热门作品（播放页横滑，取不同剧集封面避免与精彩短片重复） */
  hotWorks: [
    { id: 25, title: "大侦探·时空迷案" },
    { id: 26, title: "花儿与少年·丝路季" },
    { id: 28, title: "星轨信使" },
    { id: 22, title: "长风渡月" }
  ],

  /* 评论 */
  comments: [
    { id: 1, user: "芒果小星球", avatar: "images/m_s1.jpg", content: "真心话环节太好哭了，这就是友情的样子！", time: "12-04", likes: 3281 },
    { id: 2, user: "清风徐来",   avatar: "images/m_s2.jpg", content: "每周四蹲点更新，下期预告速安排！", time: "12-03", likes: 1567 },
    { id: 3, user: "爱吃橘子的猫", avatar: "images/m_s3.jpg", content: "白小纯这段vlog氛围感绝了。", time: "12-02", likes: 903 }
  ],
  discussionCount: 1213,

  /* 周边商城 */
  mallTabs: ["精选", "后会友期", "生日画室", "声生不息", "大侦探"],
  mallGoods: [
    { id: 1, img: "images/m_item1.jpg", name: "后会友期 发光按键",  price: 29.9, tag: "新品" },
    { id: 2, img: "images/m_item2.jpg", name: "友友手持镜",        price: 33.9, tag: "热卖" },
    { id: 3, img: "images/m_item3.jpg", name: "小芒手机壳",        price: 39.0, tag: "" }
  ],
  mallIcons: [
    { img: "images/m_i1.jpg", name: "御廷谣" },
    { img: "images/m_i2.jpg", name: "今天是太子" },
    { img: "images/m_i3.jpg", name: "模界封神榜" },
    { img: "images/m_i4.jpg", name: "积分中心" },
    { img: "images/m_i5.jpg", name: "签到赢门票" }
  ],
  mallStars: [
    { img: "images/m_s1.jpg", name: "罗云熙" },
    { img: "images/m_s2.jpg", name: "董思成" },
    { img: "images/m_s3.jpg", name: "杨超越" },
    { img: "images/m_s4.jpg", name: "毕雯珺" }
  ],

  /* 热门搜索 */
  hotSearches: ["后会友期", "名侦探学院", "不夜港", "声生不息", "古乐风华录", "天命成凰"]
};
