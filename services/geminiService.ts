
// Local Commentary Service (Replaces API to save quota)

type CommentaryType = 'START' | 'CRASH' | 'COIN' | 'HIGHSPEED' | 'CRUISE';

const COMMENTARY_TEMPLATES: Record<CommentaryType, string[]> = {
  START: [
    "レース開始！アクセル全開！",
    "さあ、ネオンの海へ飛び込め！",
    "運命のドライブが始まる！",
    "準備はいいか？スタート！",
    "限界を超えていけ！GO！"
  ],
  CRASH: [
    "クラッシュ！スコアは {value} m だ！",
    "大破！記録 {value} m で終了！",
    "ここで終わるのか...！？ ({value} m)",
    "痛恨のミス！次はもっといけるはずだ！",
    "システムダウン。最終到達地点: {value} m"
  ],
  COIN: [
    "コインゲット！無敵モード突入！",
    "パワーアップ！障害物を蹴散らせ！",
    "ナイス！今なら何でも壊せるぞ！",
    "エネルギー充填！破壊衝動を解放せよ！",
    "無敵状態！突き進め！"
  ],
  HIGHSPEED: [
    "速度 {value} km/h！速すぎる！",
    "音速の向こう側へ！現在 {value} km/h！",
    "限界突破！このスピードについてこれるか！",
    "マシンの悲鳴が聞こえるか！？ {value} km/h！",
    "クレイジーな速さだ！ ({value} km/h)"
  ],
  CRUISE: [
    "安定した走りだ。",
    "この調子で距離を伸ばそう。",
    "冷静なドライビング。",
    "リズムに乗っているな。",
    "いい集中力だ。"
  ]
};

export const getRacingCommentary = async (event: string, value?: number): Promise<string | null> => {
  // Simulate slight network delay for realism (optional, kept 0 for responsiveness)
  
  const templates = COMMENTARY_TEMPLATES[event as CommentaryType];
  
  if (!templates) {
    return "システム異常...";
  }

  const template = templates[Math.floor(Math.random() * templates.length)];
  
  // Replace placeholder with formatted value if it exists
  if (value !== undefined) {
    return template.replace('{value}', value.toLocaleString());
  }
  
  return template;
};
