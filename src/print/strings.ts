// Fixed text of the printable pages (manual.html, print.html) in all three languages.
// Game vocabulary (roles, modules, colours, glyphs, tools, lock icons) comes from src/i18n/glossary.ts.
// Strings may contain trusted HTML (<b>); values inserted into them are escaped by the caller.
import type { L10n, Lang } from '../i18n/lang';

const t = (en: string, hans: string, hant: string): L10n => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const S = {
  // ---------- page frame ----------
  pageOf: (i: number, n: number, l: Lang) =>
    l === 'en' ? `Page ${i} of ${n}` : l === 'zh-Hans' ? `第 ${i} 页，共 ${n} 页` : `第 ${i} 頁，共 ${n} 頁`,
  expertsOnly: t('Experts only. Never show this page to the Defuser.', '仅限专家阅读，切勿给拆弹手看。', '僅限專家閱讀，切勿給拆彈手看。'),
  titleTwistsWires: t('Twists and Wires', '规则变化与导线', '規則變化與導線'),
  titleTwistsEdge: t('Twists and Edgework', '规则变化与外壳细节', '規則變化與外殼細節'),

  // ---------- screen notes ----------
  manualFor: (code: string, word: string, l: Lang) =>
    l === 'en' ? `<b>Expert manual for game code ${code}</b> (check word ${word}).`
      : l === 'zh-Hans' ? `<b>游戏代码 ${code} 的专家手册</b>（校验词 ${word}）。`
        : `<b>遊戲代碼 ${code} 的專家手冊</b>（校驗詞 ${word}）。`,
  sheetsFor: (code: string, word: string, l: Lang) =>
    l === 'en' ? `<b>Plates, tool cards and score sheet for game code ${code}</b> (check word ${word}).`
      : l === 'zh-Hans' ? `<b>游戏代码 ${code} 的炸弹底板、工具卡和计分表</b>（校验词 ${word}）。`
        : `<b>遊戲代碼 ${code} 的炸彈底板、工具卡和計分表</b>（校驗詞 ${word}）。`,
  printSettings: t(
    'Print at 100% scale, margins Default, background graphics ON.',
    '打印设置：缩放 100%，页边距选“默认”，勾选“背景图形”。',
    '列印設定：縮放 100%，邊界選「預設」，勾選「背景圖形」。'),
  manualCopies: (reader: string, keeper: string, l: Lang) =>
    l === 'en' ? `Print it twice, one copy per team. Pages ${reader} go to the Reader, pages ${keeper} to the Toolkeeper.`
      : l === 'zh-Hans' ? `打印两份，每队一份。第 ${reader} 页给朗读员，第 ${keeper} 页给工具管理员。`
        : `列印兩份，每隊一份。第 ${reader} 頁給朗讀員，第 ${keeper} 頁給工具管理員。`,
  phoneOk: t(
    'You can also read this manual on a phone: use the bar at the top to jump between modules.',
    '也可以直接在手机上看这份手册：用顶部的导航栏在各模块之间跳转。',
    '也可以直接在手機上看這份手冊：用頂端的導覽列在各模組之間跳轉。'),
  platesNote: t(
    'Plates only need the right shape, not an exact size. If your printer scales them, the bomb just gets bigger or smaller.',
    '底板只要形状对就行，尺寸不必精确。如果打印机把它缩放了，炸弹只是变大或变小。',
    '底板只要形狀對就行，尺寸不必精確。如果印表機把它縮放了，炸彈只是變大或變小。'),
  cardsTwiceNote: t('Print the tool card page twice, one copy per team.', '工具卡那一页打印两份，每队一份。', '工具卡那一頁列印兩份，每隊一份。'),
  language: t('Language', '语言', '語言'),
  noCode: (classic: string, l: Lang) =>
    l === 'en' ? `No game code in the link, so this shows ${classic}. Open this page from the game's setup screen to print the pages for your code.`
      : l === 'zh-Hans' ? `链接里没有游戏代码，所以显示的是 ${classic}。请从游戏的设置画面打开这一页，才能打印你们这局的页面。`
        : `連結裡沒有遊戲代碼，所以顯示的是 ${classic}。請從遊戲的設定畫面開啟這一頁，才能列印你們這局的頁面。`,
  badCode: (raw: string, classic: string, l: Lang) =>
    l === 'en' ? `"${raw}" is not a valid game code (codes look like FROST-27), so this shows ${classic}.`
      : l === 'zh-Hans' ? `“${raw}”不是有效的游戏代码（代码格式像 FROST-27），所以显示的是 ${classic}。`
        : `「${raw}」不是有效的遊戲代碼（代碼格式像 FROST-27），所以顯示的是 ${classic}。`,
  docManual: t('Expert manual', '专家手册', '專家手冊'),
  docSheets: t('Plates, cards and score sheet', '底板、工具卡和计分表', '底板、工具卡和計分表'),

  // ---------- contents bar ----------
  tocTwists: t('Twists', '规则变化', '規則變化'),
  tocEdge: t('Edgework', '外壳细节', '外殼細節'),

  // ---------- twist box ----------
  twistHead: t('Twists', '规则变化', '規則變化'),
  noTwist: t('no twist.', '无规则变化。', '無規則變化。'),
  twistNote: t(
    'A twist changes how you read the rules for that whole round. Check which round you are playing.',
    '规则变化会改变这一整个回合里读规则的方式。先确认你们在玩第几回合。',
    '規則變化會改變這一整個回合裡讀規則的方式。先確認你們在玩第幾回合。'),

  // ---------- wires ----------
  wiresIntro: (swatches: string, l: Lang) =>
    l === 'en' ? `Count the wires, then use that column. Wires are numbered <b>left to right as seen from the FRONT</b> of the bomb
  (the side with the ICE and VOX lights). Wire colours: ${swatches}.`
      : l === 'zh-Hans' ? `先数有几根导线，再看对应的那一栏。导线按<b>从炸弹正面看、从左到右</b>的顺序编号（正面就是有 ICE 和 VOX 指示灯的那一面）。导线颜色：${swatches}。`
        : `先數有幾條導線，再看對應的那一欄。導線按<b>從炸彈正面看、從左到右</b>的順序編號（正面就是有 ICE 和 VOX 指示燈的那一面）。導線顏色：${swatches}。`,
  nWires: (n: number, l: Lang) => (l === 'en' ? `${n} wires` : l === 'zh-Hans' ? `${n} 根导线` : `${n} 條導線`),
  nWiresCaps: (n: number, l: Lang) => (l === 'en' ? `${n} WIRES` : l === 'zh-Hans' ? `${n} 根导线` : `${n} 條導線`),
  checkLabel: (i: number, l: Lang) =>
    l === 'en' ? `CHECK ${i}: IS THIS TRUE?` : l === 'zh-Hans' ? `检查 ${i}：这条成立吗？` : `檢查 ${i}：這條成立嗎？`,
  yes: t('YES', '是', '是'),
  no: t('NO', '否', '否'),
  otherwiseCaps: t('OTHERWISE', '否则', '否則'),
  wiresRulesHead: t('The same rules in words', '同样的规则（文字版）', '同樣的規則（文字版）'),
  wiresCutOne: t(
    'Cut exactly one wire. A wrong cut is a strike; the wire stays cut and the module stays armed.',
    '只能剪一根导线。剪错算一次失误；剪断的导线不会复原，模块也不会解除。',
    '只能剪一條導線。剪錯算一次失誤；剪斷的導線不會復原，模組也不會解除。'),

  // ---------- keypad ----------
  keypadIntro: t(
    'The keypad has four keys, each with one of these twelve glyphs. Find each glyph and note its number.',
    '键盘有四个按键，每个键上是下面十二个符号中的一个。找到每个符号，记下它的数字。',
    '鍵盤有四個按鍵，每個鍵上是下面十二個符號中的一個。找到每個符號，記下它的數字。'),
  keypadNote: t(
    'A correct key lights green and stays down. A wrong key is a strike; the keys already pressed stay pressed.',
    '按对的键会亮绿灯并保持按下。按错算一次失误；已经按下的键保持不变。',
    '按對的鍵會亮綠燈並保持按下。按錯算一次失誤；已經按下的鍵保持不變。'),

  // ---------- pulse ----------
  pulseIntro: t(
    'A lamp blinks a sequence of <b>three colours</b> (red, blue or white), one after another, then stays dark for a <b>long pause</b>. The colour right after the long pause is the first colour.',
    '一盏灯会依次闪出<b>三种颜色</b>（红、蓝或白），然后<b>熄灭较长一段时间</b>。长时间熄灭后亮起的那个颜色，就是第 1 种颜色。',
    '一盞燈會依序閃出<b>三種顏色</b>（紅、藍或白），然後<b>熄滅比較長一段時間</b>。長時間熄滅後亮起的那個顏色，就是第 1 種顏色。'),
  blink1: t('1st colour', '颜色 1', '顏色 1'),
  blink2: t('2nd colour', '颜色 2', '顏色 2'),
  blink3: t('3rd colour', '颜色 3', '顏色 3'),
  blinkPause: t('long dark pause', '长时间熄灭', '長時間熄滅'),
  blinkRepeat: t('then it repeats from the 1st colour', '然后从颜色 1 重新开始', '然後從顏色 1 重新開始'),
  pulseSeqHead: t('Sequence (1st – 2nd – 3rd)', '序列（第 1 – 第 2 – 第 3）', '序列（第 1 – 第 2 – 第 3）'),
  pulseFreqHead: t('Frequency', '频率', '頻率'),
  dialHead: t('The dial', '调节频率', '調整頻率'),
  dial1: t(
    'The display shows the current frequency, like <b>3.40</b>. It starts at 3.00 and goes from 3.00 to 4.60.',
    '显示屏上是当前的频率，例如 <b>3.40</b>。一开始是 3.00，范围是 3.00 到 4.60。',
    '螢幕上是目前的頻率，例如 <b>3.40</b>。一開始是 3.00，範圍是 3.00 到 4.60。'),
  dial2: t(
    'The <b>left arrow</b> lowers it by 0.05, the <b>right arrow</b> raises it by 0.05. Hold an arrow to step quickly.',
    '<b>左箭头</b>每次减 0.05，<b>右箭头</b>每次加 0.05。按住箭头可以快速调节。',
    '<b>左箭頭</b>每次減 0.05，<b>右箭頭</b>每次加 0.05。按住箭頭可以快速調整。'),
  dial3: t(
    'Press <b>SEND</b> when the display shows your answer. A wrong value is a strike and the dial keeps its value. The right value solves the module and the lamp turns solid green.',
    '显示屏上是你的答案时，按 <b>发送</b>。数值错了算一次失误，显示的数值不变。数值正确就拆除了这个模块，灯会变成常亮的绿色。',
    '螢幕上是你的答案時，按 <b>送出</b>。數值錯了算一次失誤，顯示的數值不變。數值正確就拆除了這個模組，燈會變成恆亮的綠色。'),

  // ---------- edgework ----------
  edgeHead: t('Edgework', '外壳细节', '外殼細節'),
  edgeIntro: t(
    'Many rules depend on details on the sides of the bomb. Ask the Defuser to walk around it and read them out.',
    '很多规则要看炸弹四周的细节。请拆弹手绕着炸弹看一圈，把这些细节念出来。',
    '很多規則要看炸彈四周的細節。請拆彈手繞著炸彈看一圈，把這些細節唸出來。'),
  edgeSerialHead: t('Serial number', '序列号', '序列號'),
  edgeSerial: [
    t('On the <b>back</b> side of the bomb, 6 characters.', '在炸弹的<b>背面</b>，共 6 个字符。', '在炸彈的<b>背面</b>，共 6 個字元。'),
    t('The vowels are <b>A, E and U</b> only.', '元音字母只有 <b>A、E 和 U</b>。', '母音字母只有 <b>A、E 和 U</b>。'),
    t('The last character is always a digit. That is "the serial number\'s last digit". <b>0 is even.</b>',
      '最后一个字符一定是数字，也就是“序列号的最后一位数字”。<b>0 算偶数。</b>',
      '最後一個字元一定是數字，也就是「序列號的最後一位數字」。<b>0 算偶數。</b>'),
  ],
  edgeBattHead: t('Batteries', '电池', '電池'),
  edgeBatt: [
    t('On the <b>left and right</b> sides (0 to 4 in total).', '在炸弹的<b>左右两侧</b>（总共 0 到 4 节）。', '在炸彈的<b>左右兩側</b>（總共 0 到 4 顆）。'),
    t('Count <b>both sides</b> and add them up.', '<b>两侧都要数</b>，再加起来。', '<b>兩側都要數</b>，再加起來。'),
  ],
  edgeLightsHead: t('Indicator lights', '指示灯', '指示燈'),
  edgeLights: (yellowSwatch: string, l: Lang) => l === 'en'
    ? [
      'On the <b>front</b> side: <b>ICE on the left</b>, <b>VOX on the right</b>. Both are always there.',
      `<b>Lit</b> = glowing ${yellowSwatch}. Unlit = dark.`,
    ]
    : l === 'zh-Hans'
      ? ['在炸弹的<b>正面</b>：<b>ICE 在左</b>，<b>VOX 在右</b>。两个灯一直都在。', `<b>亮</b> = 发出${yellowSwatch}光。不亮 = 暗的。`]
      : ['在炸彈的<b>正面</b>：<b>ICE 在左</b>，<b>VOX 在右</b>。兩個燈一直都在。', `<b>亮</b> = 發出${yellowSwatch}光。不亮 = 暗的。`],
  // diagram labels
  dTop: t('The bomb seen from above', '从上方看炸弹', '從上方看炸彈'),
  dModules: t('modules on top', '模块在顶部', '模組在頂部'),
  dBack: t('BACK: serial number', '背面：序列号', '背面：序列號'),
  dLeft: t('LEFT', '左侧', '左側'),
  dRight: t('RIGHT', '右侧', '右側'),
  dBatteries: t('batteries', '电池', '電池'),
  dIce: t('ICE (lit)', 'ICE（亮）', 'ICE（亮）'),
  dVox: t('VOX (unlit)', 'VOX（不亮）', 'VOX（不亮）'),
  dFront: t('FRONT (black bar on the plate)', '正面（底板上的黑条）', '正面（底板上的黑條）'),

  // ---------- gyro ----------
  gyroStartHead: t('START', '开始按钮', '開始按鈕'),
  gyroStart: t(
    'The bubble is locked in the centre until the Defuser taps the module\'s <b>START</b> button (front-left corner). Read this page first; nothing can go wrong before START.',
    '拆弹手点模块上的<b>开始</b>按钮（左前角）之前，气泡固定在中央。先读完这一页；按开始之前不会出任何问题。',
    '拆彈手點模組上的<b>開始</b>按鈕（左前角）之前，氣泡固定在中央。先讀完這一頁；按開始之前不會出任何問題。'),
  gyroMoveHead: t('Moving the bubble', '移动气泡', '移動氣泡'),
  gyroMove: t(
    'After START, tilt the <b>phone</b> and leave the paper flat. The bubble rolls toward the <b>low side</b>, like a marble in a bowl. However you hold the phone when you tap START counts as level. The more you tilt, the further it rolls; tilt too far and it rolls off.',
    '按下开始按钮后，倾斜<b>手机</b>，纸张保持平放。气泡会像碗里的弹珠一样滚向<b>较低的一侧</b>。按开始时手机的角度就算水平。倾斜越多，滚得越远；倾斜太多就会滚出去。',
    '按下開始按鈕後，傾斜<b>手機</b>，紙張保持平放。氣泡會像碗裡的彈珠一樣滾向<b>較低的一側</b>。按開始時手機的角度就算水平。傾斜越多，滾得越遠；傾斜太多就會滾出去。'),
  gyroRingHead: t('In the ring', '进入圆环', '進入圓環'),
  gyroRing: t(
    'The bubble is <b>in the ring</b> when it sits fully inside the coloured circle. Hold it there for the time in the table. Leaving the ring resets that ring\'s time to 0. An arc around the ring shows the progress. When a step is done, the module\'s light blinks once: go on to the next step.',
    '气泡完全在彩色圆圈里面，才算<b>进入圆环</b>。按表格里的时间让它一直停在那里。离开圆环，这个圆环的计时就归零。圆环外的弧线显示进度。一步完成时，模块的指示灯会闪一下：接着做下一步。',
    '氣泡完全在彩色圓圈裡面，才算<b>進入圓環</b>。按表格裡的時間讓它一直停在那裡。離開圓環，這個圓環的計時就歸零。圓環外的弧線顯示進度。一步完成時，模組的指示燈會閃一下：接著做下一步。'),
  gyroBattHead: t('Batteries', '电池', '電池'),
  gyroHoldHead: t('Hold the bubble in the', '让气泡停在', '讓氣泡停在'),
  gyroStep: (swatch: string, sec: number, l: Lang) =>
    l === 'en' ? `${swatch} ring for <b>${sec} seconds</b>`
      : l === 'zh-Hans' ? `${swatch}圆环里 <b>${sec} 秒</b>` : `${swatch}圓環裡 <b>${sec} 秒</b>`,
  gyroThen: t(', <b>then</b> ', '，<b>然后</b>', '，<b>然後</b>'),
  gyroRoll: t('Rolling off the dish is a strike.', '气泡滚出盘子算一次失误。', '氣泡滾出盤子算一次失誤。'),
  gyroRollNote: t(
    'After a roll-off the bubble goes back to the centre and the current ring\'s time restarts.',
    '滚出之后，气泡会回到中央，当前圆环的计时重新开始。',
    '滾出之後，氣泡會回到中央，目前圓環的計時重新開始。'),
  gyroExample: t('Example: bubble in the blue ring', '例子：气泡在蓝色圆环里', '例子：氣泡在藍色圓環裡'),

  // ---------- tool lock ----------
  lockIntro: t(
    'A padlock on the bomb shows one of these three icons. Ask the Defuser which one.',
    '炸弹上的挂锁会显示下面三个图标之一。问拆弹手是哪一个。',
    '炸彈上的掛鎖會顯示下面三個圖示之一。問拆彈手是哪一個。'),
  lockCheck: (L: string, l: Lang) =>
    l === 'en' ? `Then check whether the <b>${L}</b> light is lit, and find the tool:`
      : l === 'zh-Hans' ? `然后看 <b>${L}</b> 指示灯亮不亮，找出对应的工具：` : `然後看 <b>${L}</b> 指示燈亮不亮，找出對應的工具：`,
  lockIcon: t('Icon', '图标', '圖示'),
  lockLit: (L: string, l: Lang) => (l === 'en' ? `${L} lit` : `${L} 亮`),
  lockUnlit: (L: string, l: Lang) => (l === 'en' ? `${L} unlit` : `${L} 不亮`),
  lockUseHead: t('Using the tool', '使用工具', '使用工具'),
  lockUse: [
    t('Hand the Defuser that <b>tool card</b>. They hold it in front of the camera for about one second.',
      '把那张<b>工具卡</b>交给拆弹手。拆弹手把它举到摄像头前大约一秒钟。',
      '把那張<b>工具卡</b>交給拆彈手。拆彈手把它舉到鏡頭前大約一秒鐘。'),
    t('The right tool opens the padlock and solves the module. A wrong tool is a strike.',
      '工具对了，挂锁就会打开，这个模块就拆除了。工具错了算一次失误。',
      '工具對了，掛鎖就會打開，這個模組就拆除了。工具錯了算一次失誤。'),
    t('The bomb plate does not need to be in view while the card is shown.',
      '出示工具卡时，炸弹底板不需要在画面里。',
      '出示工具卡時，炸彈底板不需要在畫面裡。'),
  ],
  lockCardNames: t('', '工具卡上印的是英文名称，就是括号里的词。', '工具卡上印的是英文名稱，就是括號裡的字。'),

  // ---------- sheets ----------
  plateAlt: (team: string, l: Lang) => (l === 'en' ? `Bomb plate ${team}` : l === 'zh-Hans' ? `炸弹底板 ${team}` : `炸彈底板 ${team}`),
  cardAlt: (tool: string, l: Lang) => (l === 'en' ? `${tool} tool card` : `${tool} 工具卡`),
  cardsHead: t('Tool cards', '工具卡', '工具卡'),
  cardsTwice: t('<b>Print this page twice, one copy per team.</b>', '<b>这一页打印两份，每队一份。</b>', '<b>這一頁列印兩份，每隊一份。</b>'),
  cardsCut: t('Cut along the dashed lines.', '沿虚线剪开。', '沿虛線剪開。'),
  cardsKeeper: t(
    'The Toolkeeper keeps the cards and hands the Defuser the right one for the tool lock.',
    '工具管理员保管工具卡，需要开工具锁时，把正确的那张交给拆弹手。',
    '工具管理員保管工具卡，需要開工具鎖時，把正確的那張交給拆彈手。'),
  cardsNames: t('', '卡片上的英文：', '卡片上的英文：'),
  scoreTitle: t('AR Bomb Defusal · Score sheet', 'AR 拆弹 · 计分表', 'AR 拆彈 · 計分表'),
  scoreNote: t(
    'Every phone and every manual page must show this code and check word.',
    '每部手机和每页手册上都必须显示这个代码和校验词。',
    '每支手機和每頁手冊上都必須顯示這個代碼和校驗詞。'),
  secondsLeft: t('Seconds left', '剩余秒数', '剩餘秒數'),
  firstBonus: t('+30 first?', '最先拆除 +30？', '最先拆除 +30？'),
  total: t('Total', '总计', '總計'),
  scoring: [
    t('<b>Defused:</b> score = whole seconds left when the last module was solved.',
      '<b>拆除成功：</b>得分 = 最后一个模块拆除时剩下的整秒数。',
      '<b>拆除成功：</b>得分 = 最後一個模組拆除時剩下的整秒數。'),
    t('<b>Exploded</b> (three strikes, time ran out or aborted): score 0.',
      '<b>爆炸了</b>（三次失误、时间用完或中途放弃）：得 0 分。',
      '<b>爆炸了</b>（三次失誤、時間用完或中途放棄）：得 0 分。'),
    t('<b>First team to defuse</b> in a round: +30. The end screen shows the time of the defuse to settle disputes.',
      '<b>本回合最先拆除的队伍</b>：+30。结束画面会显示拆除的时刻，有争议时以此为准。',
      '<b>本回合最先拆除的隊伍</b>：+30。結束畫面會顯示拆除的時間，有爭議時以此為準。'),
    t('<b>Tie after 3 rounds:</b> fewer total strikes wins. Still tied: shared win.',
      '<b>3 回合后平分：</b>总失误较少的队伍获胜。还是平分：两队并列获胜。',
      '<b>3 回合後同分：</b>總失誤較少的隊伍獲勝。還是同分：兩隊並列獲勝。'),
  ],
};
