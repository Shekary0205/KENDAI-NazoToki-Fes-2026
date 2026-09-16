import type { FestivalConfig } from "./festival-types";

/**
 * 同梱サンプル。
 * サーバー公開データも public/festival.json も無い場合に使われる。
 * 作成画面で「サンプルから始める」を選ぶとこの内容が下書きにコピーされる。
 */
export const DEFAULT_FESTIVAL_ID = "toryusai";

export const DEFAULT_FESTIVAL: FestivalConfig = {
  version: 1,
  id: DEFAULT_FESTIVAL_ID,
  title: "藤龍祭 謎解き巡り",
  subtitle: "高崎健康福祉大学 藤龍祭",
  description:
    "藤の花咲く学び舎に、龍が眠る。\nブースを巡って謎を解き、竹林の奥に隠された龍の秘宝を目指そう。",
  rules: [
    "各ブースの掲示物やスタッフの案内がヒントになります",
    "コースは好きな順番で挑戦できます",
    "景品はすべてのコースをクリアした方にお渡しします",
    "景品を受け取る際はスクリーンショットではなく実際の画面を見せてください",
  ],
  prizeInfo: "すべてのコースをクリアすると、本部テントで景品を受け取れます",
  allClearMessage: "本部テントでこの画面を提示して、景品を受け取ってください",
  organizer: "藤龍祭実行委員会",
  courses: [
    {
      id: "course-fuji",
      name: "藤の道",
      area: "模擬店エリア〜中庭",
      description: "藤棚の下から始まる、香りをたどる道。",
      color: "fuji",
      icon: "🌸",
      stages: [
        {
          id: 1,
          location: "正門 受付テント",
          riddle:
            "藤龍祭へようこそ。\n受付テントに掲げられた旗の色をすべて選ぼう。",
          hint: "旗は3色。藤・竹・龍の色だ。",
          type: "checkbox",
          answer: "",
          options: ["紫", "緑", "紺", "赤"],
          correctIndices: [0, 1, 2],
          explanation:
            "紫は藤の花、緑は竹、紺は龍。藤龍祭の三つの色です。",
          nextLocationHint: "模擬店エリアへ向かおう。\n一番いい匂いのする店を探せ。",
        },
        {
          id: 2,
          location: "模擬店エリア たこ焼き屋台",
          riddle:
            "屋台のメニュー表を見よ。\n「た」ではじまり「き」でおわる、8個入りのものは？",
          hint: "この屋台の看板メニュー。",
          answer: "たこやき",
          alternateAnswers: ["たこ焼き", "タコ焼き", "蛸焼き"],
          nextLocationHint: "中庭の藤棚へ進め。ベンチの裏側に注目。",
          nextLocationDetail: {
            title: "藤棚ってどこ？",
            body: "模擬店エリアを抜けて、噴水の先にある紫の花の棚だ。",
          },
        },
        {
          id: 3,
          location: "中庭 藤棚",
          riddle:
            "ベンチの裏に貼られた札に、こう書かれている。\n『龍は 竹の 数だけ 眠る』\n藤棚を支える竹の柱は何本？",
          hint: "柱を1本ずつ数えよう。角の柱も忘れずに。",
          type: "select",
          answer: "",
          options: ["4本", "6本", "8本", "12本"],
          correctIndex: 2,
          nextLocationHint: "8本の竹が示す先、体育館前の掲示板へ。",
        },
        {
          id: 4,
          location: "体育館前 掲示板",
          riddle:
            "掲示板のポスター3枚。\nそれぞれのタイトルの最初の一文字をつなげると？",
          hint: "上から順に読もう。",
          type: "multi-input",
          answer: "",
          multiAnswers: [["ふ", "フ", "藤"], ["じ", "ジ", "路"], ["りゅう", "リュウ", "龍"]],
          inputLabels: ["1枚目", "2枚目", "3枚目"],
          explanation: "つなげると「ふじりゅう」。藤龍祭の名の由来です。",
          nextLocationHint: "龍が目を覚ました！体育館の中へ急げ。",
        },
      ],
      battles: [
        {
          id: 1,
          afterStageId: 2,
          enemyName: "屋台番の狸",
          enemyIcon: "🦝",
          introMessage: "「たこ焼きを買わずに通すわけにはいかないぽん！」",
          enemyMaxHp: 60,
          playerMaxHp: 100,
          damageToEnemy: 20,
          damageToPlayer: 20,
          randomOrder: true,
          questions: [
            {
              question: "たこ焼きの発祥地とされる都市は？",
              options: ["大阪", "東京", "名古屋", "福岡"],
              correctIndex: 0,
              explanation: "たこ焼きは昭和初期に大阪で生まれたとされています。",
            },
            {
              question: "藤の花が咲く季節は？",
              options: ["春", "夏", "秋", "冬"],
              correctIndex: 0,
              explanation: "藤は4〜5月ごろに紫の花房を垂らします。",
            },
            {
              question: "竹について正しいものをすべて選ぼう",
              options: ["イネ科の植物である", "1日で1m近く伸びることがある", "木の仲間である", "花は咲かない"],
              type: "checkbox",
              correctIndices: [0, 1],
              explanation: "竹はイネ科で、成長期には1日に1m近く伸びることも。数十年に一度花を咲かせます。",
            },
          ],
          nextLocationHint: "狸を退けた！中庭の藤棚へ進もう。",
        },
        {
          id: 2,
          afterStageId: 4,
          enemyName: "藤の守護龍",
          enemyIcon: "🐉",
          introMessage: "「我が眠りを妨げる者よ、知恵を示せ」",
          enemyMaxHp: 100,
          playerMaxHp: 100,
          damageToEnemy: 25,
          damageToPlayer: 20,
          randomOrder: true,
          questions: [
            {
              question: "高崎健康福祉大学があるのはどこ？",
              options: ["群馬県", "栃木県", "埼玉県", "長野県"],
              correctIndex: 0,
            },
            {
              question: "龍の伝説で、龍が持つとされる玉の名前は？",
              options: ["如意宝珠", "勾玉", "真珠", "水晶"],
              correctIndex: 0,
              explanation: "龍が握る玉は如意宝珠（にょいほうじゅ）。願いを叶える宝とされます。",
            },
            {
              question: "藤の花言葉として知られるものは？",
              options: ["優しさ", "怒り", "孤独", "冒険"],
              correctIndex: 0,
              explanation: "藤の花言葉は「優しさ」「歓迎」など。来場者を迎える花です。",
            },
            {
              question: "「七夕」で竹に飾るものは？",
              options: ["短冊", "鏡餅", "門松", "ひな人形"],
              correctIndex: 0,
            },
          ],
          victoryMessage: "龍は静かに目を閉じ、藤の香りが辺りを包んだ。",
        },
      ],
      completionMessage: "藤の道を踏破した！龍の秘宝への鍵をひとつ手に入れた。",
    },
    {
      id: "course-ryu",
      name: "龍の道",
      area: "講義棟〜竹林",
      description: "龍のうろこを集めて、竹林の奥へ。",
      color: "ryu",
      icon: "🐉",
      stages: [
        {
          id: 1,
          location: "講義棟 1階ロビー",
          riddle:
            "ロビーに飾られた龍の絵。\n龍のうろこには文字が書かれている。\n赤いうろこの文字を左から順に読め。",
          hint: "赤いうろこは5枚ある。",
          answer: "ちくりん",
          alternateAnswers: ["竹林", "チクリン"],
          nextLocationHint: "答えの場所へ向かおう。校舎裏の小道を進め。",
        },
        {
          id: 2,
          location: "竹林 入口",
          riddle:
            "入口の看板に描かれた矢印は、どの方角を指している？",
          hint: "太陽が昇る方角。",
          type: "select",
          answer: "",
          options: ["東", "西", "南", "北"],
          correctIndex: 0,
          nextLocationHint: "東へ進み、いちばん太い竹を探せ。",
          skipNextLocationScreen: false,
        },
        {
          id: 3,
          location: "竹林 いちばん太い竹",
          riddle:
            "竹に結ばれた短冊。\n書かれているひらがなを、五十音順に並べ替えよう。",
          hint: "「あ」に近いものが先。",
          answer: "あきかぜ",
          alternateAnswers: ["秋風"],
          explanation: "並べ替えると「あきかぜ」。藤龍祭は秋に開かれるお祭りです。",
          nextLocationHint: "竹林の最奥で、龍が待っている。",
        },
      ],
      battles: [
        {
          id: 1,
          afterStageId: 3,
          enemyName: "竹林の主 青龍",
          enemyIcon: "🐲",
          introMessage: "「秘宝を望むなら、この問いに答えよ」",
          enemyMaxHp: 100,
          playerMaxHp: 100,
          damageToEnemy: 25,
          damageToPlayer: 25,
          randomOrder: true,
          questions: [
            {
              question: "四神のうち、東を守るとされる龍は？",
              options: ["青龍", "白虎", "朱雀", "玄武"],
              correctIndex: 0,
              explanation: "東の青龍、西の白虎、南の朱雀、北の玄武が四神です。",
            },
            {
              question: "「竹取物語」でかぐや姫が帰った場所は？",
              options: ["月", "海", "山", "星"],
              correctIndex: 0,
            },
            {
              question: "秋の七草に含まれるものをすべて選ぼう",
              options: ["ススキ", "ハギ", "サクラ", "キキョウ"],
              type: "checkbox",
              correctIndices: [0, 1, 3],
              explanation: "秋の七草は萩・尾花（ススキ）・葛・撫子・女郎花・藤袴・桔梗です。",
            },
            {
              question: "藤龍祭を主催しているのは？",
              options: ["藤龍祭実行委員会", "学友会", "生協", "図書館"],
              correctIndex: 0,
            },
          ],
          victoryMessage: "青龍は空へ舞い上がり、竹林に金色の光が降り注いだ。",
        },
      ],
      completionMessage: "龍の道を踏破した！秘宝の在り処が明らかになった。",
    },
  ],
};
