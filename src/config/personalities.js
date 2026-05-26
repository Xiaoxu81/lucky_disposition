// 6种性格类型定义（对应PSD结果页的6种吉祥签）
export const PERSONALITIES = {
  sunshine: {
    id: 'sunshine',
    name: '瑞气福寿星',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-ruiqi.webp',
    description: '沉稳平和、福气拉满，追求安康顺遂，心态豁达通透，稳稳握住生活的幸福，是自带福寿气场的安稳派。',
    shortDesc: '沉稳平和、福气拉满，追求安康顺遂，心态豁达通透，稳稳握住生活的幸福，是自带福寿气场的安稳派。',
    traitLabel: '·人格特点·',
    coinName: '·20克方孔圆形金质纪念币·',
    coinDescription: '20克方孔圆形金币背面图案为蝙蝠、桃云纹等装饰组合设计，并刊面额。设计以"福寿双全"为主题，传递健康长寿富贵顺遂的祈愿。背景以浅金色祥云纹层层铺展，既丰富层次以飘逸感烘托出吉祥氛围。',
    coinSpec: '20克方孔圆形金质纪念币为精制币，含纯金20克，直径30毫米，内孔6毫米x6毫米面额300元，成色99.9%，最大发行量2000枚',
    coinImage: '/assets/result/coin-ruiqi.webp',
    frontImage: '/assets/result/person-front-ruiqi.webp',
    backImage: '/assets/result/back-sunshine.webp',
  },
  moonlight: {
    id: 'moonlight',
    name: '暖系治愈宝',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-nuanxi.webp',
    description: '温柔又有力量，自带治愈 buff，擅长陪伴与守护，给身边人满满安全感，永远向阳生长是温暖靠谱的暖心担当。',
    shortDesc: '温柔又有力量，自带治愈 buff，擅长陪伴与守护，给身边人满满安全感，永远向阳生长是温暖靠谱的暖心担当。',
    traitLabel: '·人格特点·',
    coinName: '·5克如意形金质纪念币·',
    coinDescription: '5克如意形金币背面图案为母子鹿、吉祥花卉、几何线条等装饰组合设计，并刊面额。画面巧妙利用色块拼接的设计手法，构建富有秩序感的画面，形成层次分明的视觉关系，以简约现代的设计语言呈现柔和的生命之美。',
    coinSpec: '5克如意形金质纪念币为精制币，含纯金5克，外接矩形18毫米×24毫米，面额80元，成色99.9%，最大发行量10000枚',
    coinImage: '/assets/result/coin-nuanxi.webp',
    frontImage: '/assets/result/person-front-nuanxi.webp',
    backImage: '/assets/result/back-moonlight.webp',
  },
  starlight: {
    id: 'starlight',
    name: '好运涟涟仔',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-haoyun.webp',
    description: '鲜活灵动、元气爆棚，自带生机与福气，遇事乐观通透，永远充满新鲜感，是走到哪都带好运的活力选手。',
    shortDesc: '鲜活灵动、元气爆棚，自带生机与福气，遇事乐观通透，永远充满新鲜感，是走到哪都带好运的活力选手。',
    traitLabel: '·人格特点·',
    coinName: '·30克方孔圆形银质纪念币·',
    coinDescription: '30克方孔圆形银币背面图案为鱼、水纹等装饰组合设计，并刊面额。画面以双鱼在水中嬉戏为主题，传递"幸福伴鸿运"的美好内涵。底纹满铺水波纹，既营造"如鱼得水"的顺遂意境，又寓意财源绵延不绝、福运双双而至，表达了对幸福生活的真挚向往。',
    coinSpec: '30克方孔圆形银质纪念币为精制币，含纯银30克，直径40毫米，内孔7毫米×7毫米，面额10元，成色99.9%，最大发行量20000枚',
    coinImage: '/assets/result/coin-haoyun.webp',
    frontImage: '/assets/result/person-front-haoyun.webp',
    backImage: '/assets/result/back-starlight.webp',
  },
  aurora: {
    id: 'aurora',
    name: '灵跃福运仔',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-lingyue.webp',
    description: '开朗喜乐、万事顺遂，如鱼得水超自在，自带鸿运加持，乐观爱笑感染力强，是走到哪都带来欢乐的好运达人。',
    shortDesc: '开朗喜乐、万事顺遂，如鱼得水超自在，自带鸿运加持，乐观爱笑感染力强，是走到哪都带来欢乐的好运达人。',
    traitLabel: '·人格特点·',
    coinName: '·30克如意形银质纪念币·',
    coinDescription: '30克如意形银质纪念币背面图案为鱼、吉祥花卉、卷草纹等装饰组合设计，并刊面额。画面以五条金鱼相互围绕为主景，凸显"新生"主题。整体构图疏密相间，线条流畅勾勒，既保留了传统吉祥文化的风格，又赋予了现代装饰的美感。',
    coinSpec: '30克如意形银质纪念币为精制币，含纯银30克，外接矩形36毫米×47毫米，面额10元，成色99.9%，最大发行量20000枚',
    coinImage: '/assets/result/coin-lingyue.webp',
    frontImage: '/assets/result/person-front-lingyue.webp',
    backImage: '/assets/result/back-aurora.webp',
  },
  flame: {
    id: 'flame',
    name: '软萌抱抱咪',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-ruanmeng.webp',
    description: '甜妹 / 甜仔本甜，软萌治愈超贴心，满是温柔与爱意，喜欢贴贴与陪伴，自带甜蜜氛围感，是超治愈的甜蜜担当。',
    shortDesc: '甜妹 / 甜仔本甜，软萌治愈超贴心，满是温柔与爱意，喜欢贴贴与陪伴，自带甜蜜氛围感，是超治愈的甜蜜担当。',
    traitLabel: '·人格特点·',
    coinName: '·30克心形银质纪念币·',
    coinDescription: '30克心形银质纪念币背面图案为猫、心形等装饰组合设计，并刊面额。画面以两只相拥猫咪为主景，传递真挚爱意。背景以向上漂浮的爱心图案铺陈，丰富了画面层次，隐喻热恋中的悸动，营造出温馨甜蜜、浪漫治愈的氛围。',
    coinSpec: '30克心形银质纪念币为精制币，含纯银30克，外接正方形边长40毫米，面额10元，成色99.9%，最大发行量40000枚',
    coinImage: '/assets/result/coin-ruanmeng.webp',
    frontImage: '/assets/result/person-front-ruanmeng.webp',
    backImage: '/assets/result/back-flame.webp',
  },
  crystal: {
    id: 'crystal',
    name: '雁系钟情侠',
    color: '#cd4c2c',
    gradient: 'linear-gradient(135deg, #cd4c2c, #a23c1d)',
    image: '/assets/result/person-yanxi.webp',
    description: '浪漫赤诚、用情至深，对待感情笃定专一\n坚守初心与约定，向往长久相伴的美好，是深情又靠谱的爱人。',
    shortDesc: '浪漫赤诚、用情至深，对待感情笃定专一\n坚守初心与约定，向往长久相伴的美好，是深情又靠谱的爱人。',
    traitLabel: '·人格特点·',
    coinName: '·3克心形金质纪念币·',
    coinDescription: '3克心形金质纪念币背面图案为雁、吉祥花卉等装饰组合设计，并刊面额。画面以两只鸿雁为主景，传递"以雁为约，心随爱往"的浪漫期许。整体风格将传统意象与现代审美巧妙融合，深刻诠释忠贞爱情与深厚情谊。',
    coinSpec: '3克心形金质纪念币为精制币，含纯金3克，外接正方形边长18毫米，面额50元，成色99.9%，最大发行量20000枚',
    coinImage: '/assets/result/coin-yanxi.webp',
    frontImage: '/assets/result/person-front-yanxi.webp',
    backImage: '/assets/result/back-crystal.webp',
  },
}

// 答案到性格的映射表
// 每道题的每个选项对应一个性格加分
// key格式: "题号-选项" => 性格id
const ANSWER_MAP = {
  // 暖系治愈宝 (moonlight)
  '1-A': 'moonlight', '2-A': 'moonlight', '3-A': 'moonlight',
  '5-A': 'moonlight', '6-A': 'moonlight', '7-A': 'moonlight',
  // 灵跃福运仔 (aurora)
  '1-B': 'aurora',    '2-B': 'aurora',    '3-B': 'aurora',
  '4-B': 'aurora',    '6-B': 'aurora',    '7-B': 'aurora',
  // 雁系钟情侠 (crystal)
  '3-C': 'crystal',   '4-C': 'crystal',   '6-C': 'crystal',
  '7-C': 'crystal',   '8-C': 'crystal',   '9-C': 'crystal',
  // 软萌抱抱咪 (flame)
  '2-D': 'flame',     '3-D': 'flame',     '5-D': 'flame',
  '6-D': 'flame',     '8-D': 'flame',     '9-D': 'flame',
  // 瑞气福寿星 (sunshine)
  '1-C': 'sunshine',  '2-C': 'sunshine',  '4-A': 'sunshine',
  '5-C': 'sunshine',  '8-A': 'sunshine',  '9-A': 'sunshine',
  // 好运涟涟仔 (starlight)
  '1-D': 'starlight', '4-D': 'starlight', '5-B': 'starlight',
  '7-D': 'starlight', '8-B': 'starlight', '9-B': 'starlight',
}

/**
 * 根据9道题的答案计算性格类型
 * @param {string[]} answers - 长度9的数组，元素为 'A'|'B'|'C'|'D'
 * @returns {object} 性格对象
 */
export function calculatePersonality(answers) {
  const scores = {
    sunshine: 0,
    moonlight: 0,
    starlight: 0,
    aurora: 0,
    flame: 0,
    crystal: 0,
  }

  // 记录每个性格最早被命中的题号（1-based），用于同分时排序
  const firstHit = {}

  answers.forEach((answer, index) => {
    const key = `${index + 1}-${answer}`
    const personality = ANSWER_MAP[key]
    if (personality) {
      scores[personality]++
      if (!(personality in firstHit)) {
        firstHit[personality] = index + 1
      }
    }
  })

  // 找最高分，同分时按最早命中题号优先
  let maxScore = -1
  let result = 'sunshine'
  let earliestHit = Infinity

  for (const [pid, score] of Object.entries(scores)) {
    if (score > maxScore || (score === maxScore && (firstHit[pid] || Infinity) < earliestHit)) {
      maxScore = score
      result = pid
      earliestHit = firstHit[pid] || Infinity
    }
  }

  return PERSONALITIES[result]
}
