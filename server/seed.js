/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   种子数据：分区、海货/菜品、笔记、账号 */
'use strict';

const zones = [
  {
    code: 'intertidal',
    name: '礁石潮间带',
    depth: '0 至 −2 m',
    temp: '6.8 °C',
    substrate: '片麻岩礁',
    flow: '潮差 3.2 m',
    note: '落潮时露出来两个小时。采它要算准潮时，走慢了就被水堵在礁石上。',
    sort: 1
  },
  {
    code: 'shallow',
    name: '浅海砂底',
    depth: '−2 至 −8 m',
    temp: '7.2 °C',
    substrate: '细砂夹贝壳',
    flow: '流速 0.4 m/s',
    note: '沙底的东西干净，但吐沙要一夜。蛤蜊在池子里养十二个小时才上灶。',
    sort: 2
  },
  {
    code: 'raft',
    name: '筏养区',
    depth: '−8 至 −15 m',
    temp: '9.1 °C',
    substrate: '悬绳养殖',
    flow: '流速 0.6 m/s',
    note: '筏子是海上的田。绳子垂下去三米，扇贝挂在上面长，不碰底，不带泥。',
    sort: 3
  },
  {
    code: 'deep',
    name: '深水礁',
    depth: '−15 至 −30 m',
    temp: '11.4 °C',
    substrate: '岩礁缝隙',
    flow: '流速 0.8 m/s',
    note: '这一带要潜水下去。海胆吃裙带菜长大，鲍鱼躲在缝里，得用手摸。',
    sort: 4
  },
  {
    code: 'mountain',
    name: '山与河口',
    depth: '陆地一侧',
    temp: '—',
    substrate: '棕壤土',
    flow: '不受潮汐',
    note: '海边的山也进菜单。玉米面、山野菜、苹果，都是船上人家里种的。',
    sort: 5
  }
];

const items = [
  {
    slug: 'zi-haidan',
    name: '紫海胆',
    alias: '大连紫海胆',
    type: 'catch',
    zone: 'deep',
    season: '4 至 6 月',
    method: '潜水',
    flavor: '黄满，回甘，尾段有一点奶味。',
    spec: '一只约 60 g',
    price: 128,
    unit: '只',
    stock: 24,
    status: 'on',
    inSeason: 0,
    img: 'ingredient-urchin.jpg',
    gallery: ['ingredient-urchin.jpg', 'dish-01.jpg'],
    summary: '四到六月的黄最厚，过了七月就开始散。潜水员一天只带上来三十来只。',
    story:
      '海胆吃裙带菜长大，所以它的黄是什么颜色，取决于它住的那片礁上长什么。獐子岛北面的礁石水清、流急，海胆的刺是深紫近黑，黄却亮得像蛋黄。捞它要下到十五米，一次憋气一分半，一天来回四十趟。',
    steps: [
      { t: '−18 m', title: '潜水', text: '清晨下水，用手一只只抠下来，太小和太瘦的留在原地。' },
      { t: '06:40', title: '上岸', text: '装进带冰的泡沫箱，不洗海水，保持原味。' },
      { t: '11:30', title: '上桌', text: '现开现做。开壳后十分钟内不用，黄就会塌。' }
    ]
  },
  {
    slug: 'zhouwen-panbao',
    name: '皱纹盘鲍',
    alias: '三龄鲍 / 鲍鱼',
    type: 'catch',
    zone: 'deep',
    season: '5 至 8 月',
    method: '潜水',
    flavor: '厚、弹，久煮不柴。',
    spec: '一只约 120 g',
    price: 88,
    unit: '只',
    stock: 16,
    status: 'on',
    inSeason: 0,
    img: 'ingredient-abalone.jpg',
    gallery: ['ingredient-abalone.jpg', 'dish-02.jpg'],
    summary: '只收三龄以上的。壳长不到八厘米的，我们让它再长一年。',
    story:
      '鲍鱼长得慢，三年才够厚。它们白天躲在礁缝里，晚上出来啃海带，所以潜水员要在礁石背面摸。旅顺这边的礁是片麻岩，缝多，鲍鱼吸得紧，撬的时候得用薄铲，伤了裙边就卖不上价。',
    steps: [
      { t: '−12 m', title: '摸礁', text: '沿礁缝一个一个摸，不看，全靠手。' },
      { t: '07:10', title: '静养', text: '回店后用海水静养六小时，吐净沙。' },
      { t: '11:30', title: '上桌', text: '带壳蒸六分钟，只放葱丝和一点酱油。' }
    ]
  },
  {
    slug: 'xiayi-shanbei',
    name: '虾夷扇贝',
    alias: '长海扇贝',
    type: 'catch',
    zone: 'raft',
    season: '3 至 6 月',
    method: '筏绳',
    flavor: '闭壳肌厚，甜。',
    spec: '一斤约 8 只',
    price: 36,
    unit: '斤',
    stock: 40,
    status: 'on',
    inSeason: 0,
    img: 'ingredient-scallop.jpg',
    gallery: ['ingredient-scallop.jpg', 'dish-05.jpg'],
    summary: '长海筏区的货，壳上不带泥。养殖三年才收，一年只收一季。',
    story:
      '扇贝挂在筏绳上长，不碰底，所以壳干净。长海的筏区水深十米上下，流速快，饵料足，贝柱比近岸的厚一圈。收的时候整串提上来，在船上就脱壳，只留贝柱和裙边。',
    steps: [
      { t: '05:30', title: '起筏', text: '整串绳提上船，现场脱壳，冰水洗净。' },
      { t: '08:00', title: '分拣', text: '按贝柱大小分三档，四厘米以上进厨房。' },
      { t: '11:30', title: '上桌', text: '炭火四分钟，刚断生就离火。' }
    ]
  },
  {
    slug: 'huang-xianzi',
    name: '黄蚬子',
    alias: '金州湾黄蚬',
    type: 'catch',
    zone: 'shallow',
    season: '5 至 9 月',
    method: '耙网',
    flavor: '汤色乳白，鲜得直白。',
    spec: '一斤约 40 只',
    price: 28,
    unit: '斤',
    stock: 60,
    status: 'on',
    inSeason: 0,
    img: 'ingredient-clam.jpg',
    gallery: ['ingredient-clam.jpg', 'dish-04.jpg'],
    summary: '金州湾的砂底货，壳薄，肉甜。吐沙要一整夜，急不得。',
    story:
      '黄蚬子住在砂底，靠水管滤食。金州湾的砂细，混着碎贝壳，长出来的蚬子壳薄、肉甜。耙网拖过砂面，蚬子进网，小个的从网眼漏回去。回店后放在流水池里养一夜，吐净沙才能上灶。',
    steps: [
      { t: '05:50', title: '耙网', text: '小船拖网四十分钟，一网三四十斤。' },
      { t: '08:30', title: '吐沙', text: '流水池养十二小时，水温压在 12 度。' },
      { t: '11:30', title: '上桌', text: '滚水下锅三分钟，只放姜和一点盐。' }
    ]
  },
  {
    slug: 'zi-yibei',
    name: '紫贻贝',
    alias: '海虹',
    type: 'catch',
    zone: 'intertidal',
    season: '11 至 3 月',
    method: '手采',
    flavor: '肉紧，煮汤发甜。',
    spec: '一斤约 30 只',
    price: 12,
    unit: '斤',
    stock: 80,
    status: 'on',
    inSeason: 1,
    img: 'ingredient-mussel.jpg',
    gallery: ['ingredient-mussel.jpg'],
    summary: '天越冷越肥。落潮时下礁石，两个人一小时能采三十斤。',
    story:
      '紫贻贝长在潮间带的礁石上，一簇一簇。冬天水冷，肉最紧，煮出来的汤发甜。采它要算潮时，退潮后两个小时是窗口，走慢了就被水堵在礁石上，得等下一轮。',
    steps: [
      { t: '低潮前 1 h', title: '下礁', text: '穿防滑靴，沿着礁石边走边撬。' },
      { t: '回潮前 1 h', title: '上岸', text: '两小时必须撤，海水一涨就没路。' },
      { t: '11:30', title: '上桌', text: '清水煮开，只放姜片，汤白就关火。' }
    ]
  },
  {
    slug: 'ba-yu',
    name: '鲅鱼',
    alias: '蓝点马鲛',
    type: 'catch',
    zone: 'shallow',
    season: '4 至 6 月 / 9 至 11 月',
    method: '流网',
    flavor: '肉厚，刺少，适合做馅。',
    spec: '一条约 1.5 kg',
    price: 46,
    unit: '斤',
    stock: 30,
    status: 'on',
    inSeason: 1,
    img: 'ingredient-mackerel.jpg',
    gallery: ['ingredient-mackerel.jpg', 'dish-03.jpg'],
    summary: '秋天的鱼肉最紧。包饺子要用当天回的，隔一夜就散。',
    story:
      '鲅鱼是洄游鱼，春天北上产卵，秋天南下越冬，一年两汛。秋天的鱼吃得多，肉紧、油足，最适合打馅。流网放在水下十几米，鱼撞上去缠住，凌晨收网，天亮前回港。',
    steps: [
      { t: '03:50', title: '收网', text: '摸黑起网，鱼还在跳，直接进冰舱。' },
      { t: '05:40', title: '靠港', text: '3 号泊位卸货，按大小分两档。' },
      { t: '11:30', title: '上桌', text: '当天打馅包饺子，隔夜的不做馅。' }
    ]
  },

  {
    slug: 'haidan-zhengdan',
    name: '海胆蒸蛋',
    alias: '一只海胆，两个蛋',
    type: 'dish',
    zone: 'deep',
    season: '4 至 6 月',
    method: '60°C 蒸 8 分钟',
    flavor: '嫩、鲜，黄还是软的。',
    spec: '一人份',
    price: 68,
    unit: '份',
    stock: 8,
    status: 'on',
    inSeason: 0,
    img: 'dish-01.jpg',
    gallery: ['dish-01.jpg', 'ingredient-urchin.jpg'],
    summary: '蛋液过筛两遍，蒸到刚凝就离火。海胆最后放，靠余温烫到半熟。',
    story:
      '这道菜的关键不是海胆，是蛋。蛋液和水的比例一比一点五，过筛两遍去泡，小火蒸八分钟，中间不能开盖。海胆最后放，靠余温烫到半熟，黄还是软的，入口才不腥。',
    steps: [
      { t: '10:40', title: '打蛋', text: '蛋液过筛两遍，撇净浮沫。' },
      { t: '11:10', title: '蒸', text: '60 度蒸八分钟，关火焖两分钟。' },
      { t: '11:30', title: '铺海胆', text: '三瓣海胆摆在面上，撒一点盐。' }
    ]
  },
  {
    slug: 'qingzheng-baoyu',
    name: '清蒸鲍鱼',
    alias: '带壳上',
    type: 'dish',
    zone: 'deep',
    season: '5 至 8 月',
    method: '带壳蒸 6 分钟',
    flavor: '弹，汁水自己出。',
    spec: '三只一份',
    price: 88,
    unit: '份',
    stock: 5,
    status: 'on',
    inSeason: 0,
    img: 'dish-02.jpg',
    gallery: ['dish-02.jpg', 'ingredient-abalone.jpg'],
    summary: '只放葱丝和一点酱油。鲍鱼自己出汤，不用加高汤。',
    story:
      '鲍鱼蒸久了就老，六分钟是上限。带壳蒸，壳里的汁水不会跑。出锅后泼一勺热油，葱丝一激就香。酱油只用一点，多了压味。',
    steps: [
      { t: '11:00', title: '刷壳', text: '硬刷刷净裙边，不改刀。' },
      { t: '11:20', title: '蒸', text: '大火六分钟，出锅倒掉腥水。' },
      { t: '11:26', title: '泼油', text: '葱丝铺面，热油一勺，酱油几滴。' }
    ]
  },
  {
    slug: 'bayu-jiaozi',
    name: '鲅鱼饺子',
    alias: '手打鱼糜',
    type: 'dish',
    zone: 'shallow',
    season: '4 至 6 月 / 9 至 11 月',
    method: '手打鱼糜，现包',
    flavor: '皮薄，咬开有汤。',
    spec: '十二只一份',
    price: 42,
    unit: '份',
    stock: 14,
    status: 'on',
    inSeason: 1,
    img: 'dish-03.jpg',
    gallery: ['dish-03.jpg', 'ingredient-mackerel.jpg'],
    summary: '鱼肉和猪肥膘三七开，顺一个方向搅上劲。',
    story:
      '鲅鱼去皮去刺，用刀背刮成茸，加三成猪肥膘，顺一个方向搅。搅到发黏、能挂住筷子，馅才算好。皮要薄，包的时候留一点空气，煮出来才有汤。',
    steps: [
      { t: '09:00', title: '刮茸', text: '刀背顺纹刮，筋和刺都挑掉。' },
      { t: '10:30', title: '打馅', text: '三七开，加姜水，顺一个方向搅。' },
      { t: '11:40', title: '现包', text: '现包现煮，一锅十二只。' }
    ]
  },
  {
    slug: 'huangxianzi-doufu',
    name: '黄蚬子豆腐汤',
    alias: '汤色乳白',
    type: 'dish',
    zone: 'shallow',
    season: '5 至 9 月',
    method: '滚水下锅，三分钟',
    flavor: '白汤，鲜得直接。',
    spec: '一盅',
    price: 48,
    unit: '份',
    stock: 9,
    status: 'on',
    inSeason: 0,
    img: 'dish-04.jpg',
    gallery: ['dish-04.jpg', 'ingredient-clam.jpg'],
    summary: '蚬子吐沙一夜。汤只用姜和一点盐，白得像牛奶是蚬子自己的事。',
    story:
      '黄蚬子的汤本来就白，不用加奶，也不用高汤。关键是蚬子要吐净沙，火要大，水滚了下锅，三分钟就关。豆腐用卤水的，切大块，煮久了也不碎。',
    steps: [
      { t: '10:20', title: '吐沙', text: '流水养一夜，下锅前再冲两遍。' },
      { t: '11:15', title: '滚汤', text: '水滚下蚬子，开口就捞。' },
      { t: '11:28', title: '下豆腐', text: '卤水豆腐切块，煮两分钟，撒葱花。' }
    ]
  },
  {
    slug: 'tankao-shanbei',
    name: '炭烤虾夷扇贝',
    alias: '两只起',
    type: 'dish',
    zone: 'raft',
    season: '3 至 6 月',
    method: '炭火 4 分钟',
    flavor: '蒜香，贝柱刚断生。',
    spec: '两只一份',
    price: 36,
    unit: '份',
    stock: 2,
    status: 'on',
    inSeason: 0,
    img: 'dish-05.jpg',
    gallery: ['dish-05.jpg', 'ingredient-scallop.jpg'],
    summary: '壳先烤热，贝柱刚断生就离火。蒜蓉里掺一点剁椒，压腥。',
    story:
      '炭烤的难点是火候。壳先上架烤热，再放贝柱，四面受热。蒜蓉提前炒过，生蒜的冲味去掉一半，掺一点剁椒，只提香不提辣。贝柱中间还有点透明的时候就离火，余温会把它做完。',
    steps: [
      { t: '10:50', title: '炒蒜', text: '蒜蓉小火炒香，加剁椒和一点糖。' },
      { t: '11:20', title: '上架', text: '壳烤热，铺粉丝，放贝柱。' },
      { t: '11:26', title: '离火', text: '四分钟，贝柱刚断生就上桌。' }
    ]
  },
  {
    slug: 'xianyu-bingzi',
    name: '咸鱼饼子',
    alias: '船上的早饭',
    type: 'dish',
    zone: 'mountain',
    season: '全年',
    method: '铁锅煎，现贴',
    flavor: '粗粮配咸鲜。',
    spec: '三块饼，两块鱼',
    price: 38,
    unit: '份',
    stock: 11,
    status: 'on',
    inSeason: 1,
    img: 'dish-06.jpg',
    gallery: ['dish-06.jpg', 'article-mountain.jpg'],
    summary: '鱼是秋天自己晒的，饼子是现贴的。本来是船上人的早饭。',
    story:
      '咸鱼是秋天晒的鲅鱼，抹盐、压石、晾七天，收进坛子里。饼子用粗玉米面，开水烫一半，凉水和一半，贴锅边，小火烙出焦壳。粗粮配咸鲜，是船上人的早饭，现在全天都有。',
    steps: [
      { t: '09:30', title: '烫面', text: '玉米面开水烫一半，揉成团醒半小时。' },
      { t: '10:40', title: '煎鱼', text: '咸鱼泡两小时去盐，铁锅煎到两面焦。' },
      { t: '11:20', title: '贴饼', text: '锅边贴饼，盖盖小火八分钟。' }
    ]
  }
];

const notes = [
  {
    slug: 'laohutan-4am',
    title: '凌晨四点的老虎滩',
    category: '渔港',
    cover: 'hero-port.jpg',
    excerpt: '船比天亮得早。四点十分，第一盏灯从防波堤后面转出来，码头上的人才开始说话。',
    author: '周德海',
    readMin: 6,
    views: 1284,
    publishedAt: '2026-11-18',
    body: [
      '四点十分，第一盏灯从防波堤后面转出来。那是老李的船，二十吨，木壳，跑了十九年。灯是暖黄的，在海雾里晕开一团，像有人提着一盏灯笼走近。',
      '码头上的人这时候才开口。之前大家都站着，手插在袖子里，谁也不说话。冰早就铺好了，白色的碎冰堆在水泥地上，冒着一点凉气。',
      '靠港的顺序是固定的，先到先卸。老李把缆绳甩上来，绳子湿的，落在水泥地上啪一声。舱盖掀开，一股冷腥味涌出来，混着柴油。',
      '分拣在五点四十开始。三个人一组，按大小和状态分三档。够格的进厨房，剩下的进门口冰台。粉笔写在水泥地上，写完就擦。',
      '天亮是六点二十左右。那时候最后一船也卸完了，码头安静下来，只剩海鸥和抽水机的声音。我们把最后一箱冰盖上，回去烧水。'
    ]
  },
  {
    slug: 'sorting-table',
    title: '分拣台上的三档',
    category: '渔港',
    cover: 'provenance.jpg',
    excerpt: '一档进厨房，二档进冰台，三档送回海里。分档的标准写在老陈的手上，不在纸上。',
    author: '陈守业',
    readMin: 4,
    views: 863,
    publishedAt: '2026-11-06',
    body: [
      '分拣台是不锈钢的，一米二宽，六米长，上面永远有一层水。手伸进去是冷的，指关节一会儿就僵。',
      '一档看三样：眼睛、鳃、按下去能不能弹回来。眼睛清亮、鳃是暗红、按下去有弹性，进厨房。',
      '二档是差一点的，还能吃，但不适合做刺身和清蒸。进门口冰台，按斤卖，价格是厨房的一半。',
      '三档直接送回海里。这不是浪费，是规矩。太小的、带籽的、壳破了的，都放回去。老陈说，你今天多留一只，明年就少一窝。',
      '这套标准不在纸上，在老陈的手上。他摸一下就知道，说不清，但从来没判错过。'
    ]
  },
  {
    slug: 'corn-field',
    title: '山那边的玉米地',
    category: '山海',
    cover: 'article-mountain.jpg',
    excerpt: '海边的山不长很多东西，但玉米、地瓜和苹果长得很好。咸鱼饼子的饼，用的是山那边的面。',
    author: '王秀兰',
    readMin: 5,
    views: 642,
    publishedAt: '2026-10-24',
    body: [
      '从渔港往北走二十公里，就是山。山不高，坡陡，土层薄，种不了细粮，但玉米和地瓜长得很好。',
      '玉米是五月种的，九月底收。收下来晒半个月，脱粒，磨成面。粗面带着胚芽，颜色发黄，闻着有一点甜。',
      '咸鱼饼子的饼，用的就是这种面。开水烫一半，凉水和一半，揉成团，贴锅边。烙出来的饼外焦里软，配咸鱼正好。',
      '山上还有苹果，国光，酸度高，现在种的人少了。我们收一点做酱，配鱼吃，解腻。',
      '海边的人吃海，也吃山。这两样凑在一起，才是一顿饭。'
    ]
  },
  {
    slug: 'urchin-six-months',
    title: '海胆的六个月',
    category: '时令',
    cover: 'ingredient-urchin.jpg',
    excerpt: '四月黄最厚，六月开始散，十月只剩一层薄壳。同一片礁，同一种海胆，味道差得很远。',
    author: '林珊',
    readMin: 7,
    views: 2013,
    publishedAt: '2026-09-30',
    body: [
      '海胆的黄，其实是生殖腺。它随季节胀缩，一年里只有几个月是满的。',
      '四月到六月，水温回升，海胆吃得多，黄最厚，颜色也最亮。这时候生吃最好，甜，尾段有一点奶味。',
      '七月开始产卵，黄变稀，颜色发暗。八月到九月几乎不能看，我们就不卖了。',
      '十月以后慢慢恢复，但长不到春天那个程度。冬天的海胆黄偏薄，适合蒸蛋，不适合生吃。',
      '所以菜单上写“4 至 6 月”不是客气话，是它真的只有这几个月。过了季，我们宁可不做。'
    ]
  }
];

const users = [
  {
    name: '管理员',
    phone: '13800000000',
    password: '123456',
    role: 'admin',
    avatar: '#2E4B47',
    bio: '负责上架和下架。'
  },
  {
    name: '林珊',
    phone: '13900000000',
    password: '123456',
    role: 'user',
    avatar: '#A9761B',
    bio: '常客，第十四次来。'
  },
  {
    name: '陈默',
    phone: '13700000000',
    password: '123456',
    role: 'user',
    avatar: '#4A5753',
    bio: '周末带女儿来。'
  }
];

module.exports = { zones, items, notes, users };
