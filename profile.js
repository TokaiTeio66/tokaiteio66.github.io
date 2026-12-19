// 只需用文本编辑器修改这个文件并刷新网页。中英文内容也可直接写成一个字符串。
// 如需更新学术记录，删除对应样例前的 //，替换括号中的内容。空栏目自动隐藏。
window.profile = {
  name: { zh: "陆承龙", en: "Chenglong Lu" },
  email: "26722018@bjtu.edu.cn",
  homepage: "https://tokaiteio66.github.io/",
  university: { zh: "北京交通大学", en: "Beijing Jiaotong University" },
  universityURL: { zh: "https://www.bjtu.edu.cn/", en: "https://en.bjtu.edu.cn/" },
  school: {
    zh: "计算机科学与技术学院",
    en: "School of Computer Science and Technology"
  },
  schoolURL: "https://cs.bjtu.edu.cn/index.htm",
  // 头像建议使用正方形图片。简历可填 "assets/cv.pdf"，留空时隐藏。
  photo: "assets/avatar.jpg",
  cv: "",
  // 可选的第二段文字。如果需要可改成 { zh: "中文简介", en: "English introduction" }。
  note: "",
  // 北京时间，整点切换。组内顺序也是画卷中的顺序。
  playback: {
    dayStart: 6, nightStart: 18, seconds: 10,
    day:   ["classroom", "apricot", "spring", "snow", "coral"],
    night: ["stars", "indigo", "jade", "ink", "spark"]
  },
  // focus 控制横幅焦点，narrow 控制手机取景，src 在画卷中完整展示。
  scenes: [
    {
      src: "assets/art/scene-1.webp", tone: "apricot", focus: "54% 5%", narrow: "70% 5%",
      title: { zh: "琵琶引鹤", en: "A Crane Dances to the Pipa" },
      alt: { zh: "朱日与苍松下，琵琶声伴着云鹤与飞舞的飘带。", en: "A pipa player, flowing ribbons and a crane against a vermilion sun." }
    },
    {
      src: "assets/art/scene-3.webp", tone: "snow", focus: "61% 30%", narrow: "68% 37%",
      title: { zh: "雪庭迎春", en: "Drums in the Snow" },
      alt: { zh: "雪落屋檐，红灯高挂，蓝发少女在院中敲鼓。", en: "A blue-haired drummer in a snowy courtyard with red lanterns." }
    },
    {
      src: "assets/art/scene-8.webp", tone: "coral", focus: "51% 12%", narrow: "60% 12%",
      title: { zh: "松间流彩", en: "Silk Among the Pines" },
      alt: { zh: "松枝与月洞门之间，两位少女身旁的彩球随云带飞舞。", en: "Bright silk balls and curling ribbons float between pines and a garden moon gate." }
    },
    {
      src: "assets/art/scene-7.webp", tone: "jade", focus: "46% 38%", narrow: "16% 44%",
      title: { zh: "放鱼灯", en: "Fish Lanterns" },
      alt: { zh: "一盏橙红色的大鱼灯领着许多金色小灯穿过屋檐。", en: "A giant orange fish lantern leads smaller golden lights past the eaves." }
    },
    {
      src: "assets/art/scene-4.webp", tone: "indigo", focus: "57% 22%", narrow: "59% 0%", frame: 3.05,
      title: { zh: "龙游灯市", en: "A Dragon at the Lantern Fair" },
      alt: { zh: "金龙在烟花和圆月下游过，灯市里两位少女手捧年礼。", en: "Two girls carry gifts as a gold dragon soars beneath fireworks and a full moon." }
    },
    {
      src: "assets/art/scene-5.webp", tone: "spark", focus: "50% 19%", narrow: "48% 33%",
      title: { zh: "打铁花", en: "Iron Fireworks" },
      alt: { zh: "夜空中铁花飞溅，金色火星照亮红衣少女和身旁的小动物。", en: "Golden sparks light up a figure dressed in red and the animals gathered nearby." }
    },
    {
      src: "assets/art/scene-6.webp", tone: "stars", focus: "50% 5%", narrow: "39% 1%", frame: 2.92,
      title: { zh: "星落指间", en: "Starlight at Our Fingertips" },
      alt: { zh: "两位少女在夜空下伸出手，星光从指间划过。", en: "Two figures reach out as a bright star crosses the indigo sky." }
    },
    {
      src: "assets/art/scene-2.webp", tone: "ink", focus: "51% 9%", narrow: "51% 0%", frame: 2.46,
      title: { zh: "一马当先", en: "Leading the Way" },
      alt: { zh: "夜色里骑手们纵马向前，橙色的灯火随行。", en: "Riders gallop into the night amid floating orange lights." }
    },
    {
      src: "assets/art/scene-9.webp", tone: "spring", focus: "50% 20%", narrow: "53% 13%", frame: 2.56,
      title: { zh: "落樱沾衣", en: "Petals on Our Sleeves" },
      alt: { zh: "同学们沿着盛开的樱花树下的小路结伴而行。", en: "Friends walk together on a path lined with cherry trees in bloom." }
    },
    {
      src: "assets/art/scene-10.webp", tone: "classroom", focus: "50% 48%", narrow: "50% 44%", frame: 2.55,
      title: { zh: "晴窗倦笔", en: "Sunlight Between Lessons" },
      alt: { zh: "暖阳照进教室，两位同学在窗边的课桌旁休息。", en: "Two friends rest at a classroom desk in warm afternoon light." }
    }
  ],
  links: [
    { icon: "github", name: "GitHub", label: "TokaiTeio66", url: "https://github.com/TokaiTeio66" },
    { icon: "openreview", name: "OpenReview", label: "Chenglong Lu", url: "https://openreview.net/profile?id=%7EChenglong_Lu2" },
    { icon: "orcid", name: "ORCID", label: "Chenglong Lu", url: "https://orcid.org/0009-0001-4074-9118" }
  ],
  news: [
    // { date: "YYYY.MM", title: { zh: "动态内容", en: "News item" }, url: "" },
  ],
  publications: [
    {
      title: "Do Immediate Gains Determine When to Mix Noise Sources in Time-Series Denoising?",
      authors: "Chenglong Lu",
      venue: "Journal of Machine Learning Research (JMLR)",
      status: { zh: "在投", en: "Submitted" },
      journal: "JMLR",
      url: "", pdf: "", code: ""
    },
    // { date: "YYYY", title: "Paper title", authors: "Author A, Chenglong Lu", venue: "Venue", url: "", pdf: "", code: "", bibtex: "" },
  ],
  projects: [
    // { date: "YYYY", title: { zh: "项目名", en: "Project title" }, description: { zh: "简介", en: "Description" }, url: "", code: "" },
  ],
  honors: [
    // { date: "YYYY", title: { zh: "奖项", en: "Award" }, description: "" },
  ],
  education: [
    {
      title: { zh: "北京交通大学", en: "Beijing Jiaotong University" },
      description: { zh: "计算机科学与技术学院", en: "School of Computer Science and Technology" },
      major: { zh: "计算机科学与技术", en: "Computer Science and Technology" },
      role: { zh: "本科在读", en: "Undergraduate" },
      location: { zh: "中国北京", en: "Beijing, China" },
      start: "2026-09", end: "2030-07", expected: true
    },
    // { date: "YYYY – YYYY", title: { zh: "学校", en: "Institution" }, description: { zh: "学院", en: "School" }, major: { zh: "专业", en: "Program" } },
  ],
  experience: [
    // { date: "YYYY – YYYY", title: { zh: "单位", en: "Organization" }, description: { zh: "经历", en: "Role" } },
  ],
  posts: [
    // { date: "YYYY.MM.DD", title: { zh: "文章标题", en: "Post title" }, url: "" },
  ]
}
