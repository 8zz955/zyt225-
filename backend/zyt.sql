-- ============================================================
-- 文件名: zyt.sql
-- 说明: 芒果TV移动端网站数据库建表脚本 + 测试数据（可完整重建）
-- 作者: zyt  学号: XXXXXXXX
-- 时间: 2026-12-05
-- ============================================================

-- ---------- 清理旧表 ----------
DROP TABLE IF EXISTS zyt_history;
DROP TABLE IF EXISTS zyt_favorites;
DROP TABLE IF EXISTS zyt_videos;
DROP TABLE IF EXISTS zyt_categories;
DROP TABLE IF EXISTS zyt_users;

-- ---------- 分类表 ----------
CREATE TABLE IF NOT EXISTS zyt_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1
);
-- 前6个启用分类（与前台 cid 对应），后4个停用分类
INSERT INTO zyt_categories (id, name, sort, status) VALUES
(1,  '短剧',   1, 1),
(2,  '综艺',   2, 1),
(3,  '电视剧', 3, 1),
(4,  '动漫',   4, 1),
(5,  '纪录片', 5, 1),
(6,  '电影',   6, 1),
(7,  '音乐',   7, 0),
(8,  '少儿',   8, 0),
(9,  '教育',   9, 0),
(10, '游戏',  10, 0);

-- ---------- 视频表 ----------
CREATE TABLE IF NOT EXISTS zyt_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  sub TEXT DEFAULT '',
  cover TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  score REAL DEFAULT 0,
  year INTEGER DEFAULT 2026,
  area TEXT DEFAULT '内地',
  actors TEXT DEFAULT '',
  intro TEXT DEFAULT '',
  plays REAL DEFAULT 0,
  is_recommend INTEGER NOT NULL DEFAULT 0
);
-- 原 14 条前台测试数据迁移
INSERT INTO zyt_videos (id, category_id, title, sub, cover, badge, score, year, area, actors, intro, plays, is_recommend) VALUES
(1,  2, '后会友期',            '更新至12-04期',              'images/card_hhyq.jpg',  '正在追', 8.8, 2026, '内地',   '许飞,白小纯,海棠',       '芒果TV全新全景式环游竞演综艺，好友结伴出发，在旅途中用歌声记录友情与故事。', 885.7, 1),
(2,  2, '密室大逃脱8大神版',   '观看至08-05期 27%',          'images/card_msd.jpg',   '全52期', 8.5, 2026, '内地',   '杨幂,邓伦,黄明昊',       '大神版密逃团回归，脑洞与胆量的双重考验，沉浸式密室逃脱闯关综艺。', 632.4, 1),
(3,  2, '后会友期·第8期(下)',  '第8期(下)',                  'images/card_hhyq2.jpg', 'HOT',    8.8, 2026, '内地',   '许飞,白小纯',            '第8期下半程：真心话大冒险环节全面升级，老友重聚名场面不断。', 402.1, 0),
(4,  3, '古乐风华录',          '观看至12集',                 'images/card_gl.jpg',    '至12集', 7.9, 2026, '内地',   '李兰迪,陈哲远',          '以国乐为主题的古装传奇剧，少女执笛踏歌而行，重现千年古乐风华。', 358.9, 1),
(5,  3, '你好我是警察',        '观看至5集',                  'images/card_jc.jpg',    '至5集',  8.2, 2026, '内地',   '张若昀,白鹿',            '基层派出所成长实录，年轻民警在琐碎警情中守护一方平安。', 276.3, 0),
(6,  1, '天命成凰',            '短剧 · 热播中',              'images/card_tm.jpg',    '短剧',   7.6, 2026, '内地',   '李沐宸,何聪睿',          '她从微末中崛起，以谋略与勇气逆天改命，终成一代凰后。', 198.6, 1),
(7,  2, '名侦探学院第十季',    '益智 · 剧本杀 · 游戏',       'images/card_mzt.jpg',   '正在追', 9.1, 2026, '内地',   '文韬,齐思钧,蒲熠星',     '名学男团十年之约，高能推理与欢乐团建并存的神仙综艺。', 512.0, 1),
(8,  1, '不夜港',              '狡诈狂环？任运杰控住心爱女人', 'images/d_byg.jpg',    'HOT',    7.8, 2026, '东南亚', '阳兵,卓田轩,宁宁',       '东南亚往事题材短剧，夜色下的港口暗流涌动，爱与阴谋交织。', 145.2, 1),
(9,  1, '追捕',                '狙击枪法，法网地不睿擒',     'images/d_zb.jpg',       '',       7.4, 2026, '内地',   '王劲松,刘奕君',          '刑警队长跨国追凶，枪火与智谋的正面较量。', 96.8, 0),
(10, 1, '邑城风云',            '陈皮世家入局，硬闯行业困局', 'images/d_ycfy.jpg',     '',       7.2, 2026, '内地',   '陈皮,阿云',              '民国商战短剧，陈皮世家临危受命，力挽行业狂澜。', 64.3, 0),
(11, 1, '从邪恶中拯救我',      '一夜倒景！尘念怎知被设千金局', 'images/d_cxe.jpg',    '',       7.0, 2026, '内地',   '尘念,金主',              '悬疑复仇短剧，一场千金局背后的救赎与反转。', 58.1, 0),
(12, 2, '爱的修学旅行',        '每周三20:00提前看大结局',    'images/banner2.jpg',    '预告',   8.0, 2026, '内地',   '陆毅,鲍蕾',              '夫妻旅行观察真人秀，在旅途中重识彼此。', 220.5, 0),
(13, 2, '灿烂如野',            '先出发再说 · 22点开播',      'images/banner3.jpg',    '预告',   7.7, 2026, '内地',   '马思纯,李沁,张晚意',     '三位挚友开启一场随心之旅，P人团出发永不内耗。', 180.2, 0),
(14, 2, '声生不息·天涯共此时', '第3期',                      'images/banner4.jpg',    'HOT',    8.9, 2026, '内地',   '林俊杰,孙燕姿',          '港乐季之后再启新篇，用歌声连接天涯。', 660.9, 1);
-- 新增补充测试数据（复用本地图片，散布各分类）
INSERT INTO zyt_videos (id, category_id, title, sub, cover, badge, score, year, area, actors, intro, plays, is_recommend) VALUES
(15, 6, '大浪淘沙',            '热血年代大片',               'images/zyt_poster_15.jpg', '热映',   8.6, 2026, '内地',   '黄晓明,王凯',            '年代史诗电影，小人物在大时代浪潮中乘风破浪、逆流而上。', 530.4, 1),
(16, 6, '星河入梦',            '科幻视效巨制',               'images/zyt_poster_16.jpg', '热映',   8.3, 2026, '内地',   '吴京,章子怡',            '当梦境可以被下载，人类开始在星河尽头寻找真实与虚妄的边界。', 415.7, 0),
(17, 4, '灵笼纪元',            '国漫巅峰续作',               'images/zyt_poster_17.jpg', '更新中', 9.0, 2026, '内地',   '马克,冉冰',              '末世灯塔之下，猎荒者小队穿行于危险地表，守护人类最后的火种。', 388.2, 1),
(18, 4, '山海小妖怪',          '萌趣治愈番',                 'images/zyt_poster_18.jpg', '热播',   8.1, 2026, '内地',   '小九,阿丘',              '山海经里的小妖怪下山打工，笑点与泪点齐飞的治愈系动画。', 256.8, 0),
(19, 5, '大地私宴',            '美食人文纪录片',             'images/zyt_poster_19.jpg', '精选',   9.2, 2026, '内地',   '陈晓卿团队',             '从山野到餐桌，寻访大地上最朴素的私房美味与人间烟火。', 205.9, 1),
(20, 5, '航拍中国·湘',         '俯瞰三湘四水',               'images/zyt_poster_20.jpg', '独家',   9.4, 2026, '内地',   '旁白:李立宏',            '以空中视角俯瞰湖南，从洞庭碧波到武陵奇峰，山河尽收眼底。', 340.5, 0),
(21, 6, '孤城谜案',            '悬疑犯罪佳作',               'images/zyt_poster_21.jpg', '热映',   7.9, 2026, '港台',   '张家辉,任贤齐',          '暴雨围困的孤城里，一桩陈年悬案被重新揭开，真相扑朔迷离。', 168.4, 0),
(22, 3, '长风渡月',            '古装言情新剧',               'images/zyt_poster_22.jpg', '热播',   8.4, 2026, '内地',   '白敬亭,宋轶',            '布商之女与将门公子的错位姻缘，共渡风雨后终见月明。', 486.2, 1),
(23, 1, '锦绣长安',            '古风逆袭短剧',               'images/zyt_poster_23.jpg', '短剧',   7.5, 2026, '内地',   '苏晚,沈惊鸿',            '绣娘孤身闯长安，一针一线绣出传奇人生，国风古韵励志短剧。', 132.6, 0),
(24, 1, '重生之快乐练习生',    '娱乐逆袭短剧',               'images/zyt_poster_24.jpg', 'HOT',    7.3, 2026, '内地',   '林一诺,程野',            '过气艺人重生回出道前夜，这次他要快乐追梦不内耗，甜蜜爱恋轻喜剧。', 118.9, 0),
(25, 2, '大侦探·时空迷案',     '推理综艺新季',               'images/zyt_poster_25.jpg', '正在追', 9.0, 2026, '内地',   '何炅,撒贝宁',            '时空折叠的多重诡计，名侦探团重返迷案现场寻找唯一真相。', 574.3, 1),
(26, 2, '花儿与少年·丝路季',   '旅行真人秀',                 'images/zyt_poster_26.jpg', '预告',   8.2, 2026, '内地',   '秦岚,辛芷蕾',            '少年团重走丝绸之路，在千年古道遇见最鲜活的风景与人。', 265.0, 0),
(27, 3, '江城警事',            '都市刑侦剧',                 'images/zyt_poster_27.jpg', '至8集',  8.0, 2026, '内地',   '王阳,李兰迪',            '江城刑警重案组以细节破局，守护万家灯火的平凡英雄故事。', 322.7, 0),
(28, 4, '星轨信使',            '原创科幻动漫',               'images/zyt_poster_28.jpg', '更新中', 8.6, 2026, '日本',   '星野源,花泽香菜',        '跨越星轨的信件送达之日，少年少女踏上寻找银河尽头的旅程。', 289.5, 0),
(30, 1, '第二次初恋',          '旧识重逢，学霸少女赛场情生', 'images/zyt_drama_card1.jpg', '',     7.8, 2026, '内地',   '陈飞宇,张婧仪',          '体育特长少女与青梅竹马在大学赛场重逢，甜蜜爱恋青春心动上线。', 520.4, 0),
(31, 1, '凤栖',                '她逃他追 俏娇娘拿捏傲娇太子', 'images/zyt_drama_card2.jpg', '',     7.9, 2026, '内地',   '赵嘉敏,王弘毅',          '俏皮娇娘一路出逃，傲娇太子追妻火葬场，国风古韵甜宠短剧欢喜过招。', 486.8, 0),
(32, 1, '此处通往繁星',        '世另我？职业之外也是追光女孩', 'images/zyt_drama_card3.jpg', '',    8.1, 2026, '内地',   '周也,翟潇闻',            '平凡女孩在另一个自己身上找到追光的勇气，浪漫文旅夏日之旅双线成长。', 452.1, 0),
(33, 1, '了不起啊朋友 第一季', '落魄菜道天才为弟弟重返赛场', 'images/zyt_drama_card4.jpg', '',     8.3, 2026, '内地',   '许凯,张凌赫',            '曾经的料理天才为守护弟弟重返竞技场，浪漫文旅美食之旅热血笑泪齐飞。', 430.5, 0);

-- ---------- 用户表（密码均为 SHA-256('123456') 的 hex） ----------
CREATE TABLE IF NOT EXISTS zyt_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  nickname TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
INSERT INTO zyt_users (id, username, password, nickname, avatar, is_admin, created_at) VALUES
(1,  'admin',  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '管理员', 'images/m_s1.jpg', 1, datetime('now','-30 day','localtime')),
(2,  'zyt',    '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'nezyt',  'images/m_s2.jpg', 0, datetime('now','-29 day','localtime')),
(3,  'user01', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '小明',   'images/m_s3.jpg', 0, datetime('now','-28 day','localtime')),
(4,  'user02', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '小圆',   'images/m_s4.jpg', 0, datetime('now','-26 day','localtime')),
(5,  'user03', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '阿橙',   'images/m_s1.jpg', 0, datetime('now','-24 day','localtime')),
(6,  'user04', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '芒果控', 'images/m_s2.jpg', 0, datetime('now','-21 day','localtime')),
(7,  'user05', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '追剧星人', 'images/m_s3.jpg', 0, datetime('now','-18 day','localtime')),
(8,  'user06', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '夜猫子', 'images/m_s4.jpg', 0, datetime('now','-15 day','localtime')),
(9,  'user07', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '柠檬精', 'images/m_s1.jpg', 0, datetime('now','-12 day','localtime')),
(10, 'user08', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '小飞侠', 'images/m_s2.jpg', 0, datetime('now','-9 day','localtime'));

-- ---------- 收藏表（seed 若干条） ----------
CREATE TABLE IF NOT EXISTS zyt_favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  video_id INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
INSERT INTO zyt_favorites (id, user_id, video_id, created_at) VALUES
(1, 1, 1,  datetime('now','-5 day','localtime')),
(2, 1, 7,  datetime('now','-4 day','localtime')),
(3, 1, 14, datetime('now','-3 day','localtime')),
(4, 2, 2,  datetime('now','-6 day','localtime')),
(5, 2, 4,  datetime('now','-2 day','localtime')),
(6, 3, 1,  datetime('now','-7 day','localtime'));

-- ---------- 观看历史表（覆盖近7天，供趋势图使用） ----------
CREATE TABLE IF NOT EXISTS zyt_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  video_id INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
INSERT INTO zyt_history (user_id, video_id, created_at) VALUES
(1, 1,  datetime('now','-6 day','localtime')),
(1, 2,  datetime('now','-6 day','localtime')),
(1, 7,  datetime('now','-5 day','localtime')),
(1, 14, datetime('now','-4 day','localtime')),
(1, 4,  datetime('now','-3 day','localtime')),
(1, 12, datetime('now','-2 day','localtime')),
(1, 25, datetime('now','-1 day','localtime')),
(2, 1,  datetime('now','-6 day','localtime')),
(2, 3,  datetime('now','-5 day','localtime')),
(2, 5,  datetime('now','-4 day','localtime')),
(2, 9,  datetime('now','-3 day','localtime')),
(2, 15, datetime('now','-2 day','localtime')),
(2, 22, datetime('now','-1 day','localtime')),
(2, 28, datetime('now','localtime')),
(3, 7,  datetime('now','-5 day','localtime')),
(3, 1,  datetime('now','-4 day','localtime')),
(3, 14, datetime('now','-2 day','localtime')),
(3, 17, datetime('now','-1 day','localtime')),
(4, 1,  datetime('now','-3 day','localtime')),
(4, 25, datetime('now','-1 day','localtime')),
(4, 1,  datetime('now','localtime')),
(5, 14, datetime('now','-4 day','localtime')),
(5, 2,  datetime('now','-1 day','localtime')),
(6, 7,  datetime('now','-2 day','localtime')),
(7, 1,  datetime('now','-1 day','localtime')),
(8, 17, datetime('now','-6 day','localtime')),
(8, 19, datetime('now','-2 day','localtime')),
(9, 1,  datetime('now','-1 day','localtime')),
(10, 25, datetime('now','localtime'));
