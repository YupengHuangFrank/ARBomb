// Every user-visible string of the phone app (index.html) in English, Simplified and Traditional
// Chinese. Pure data: no DOM. Shared game words come from ./glossary so the screen matches the manual.
// Placeholders are {name}; fill them with fmt().
import type { EndReason } from '../game/engine';
import type { TrackerError } from '../ar/tracker';
import { BOMB_LABEL, PAPER, ROLE, TERM } from './glossary';
import type { L10n, Lang } from './lang';

const t = (en: string, hans: string, hant: string): L10n => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const APP = {
  // ---- page ----
  title: t('AR Bomb Defusal', 'AR 拆弹', 'AR 拆彈'),

  // ---- setup screen (SPEC 14.1) ----
  tagline: t(
    `Two teams of three. One ${ROLE.defuser.en} with the phone, two ${ROLE.experts.en} with the manual.`,
    `两队，每队三人：一名${ROLE.defuser['zh-Hans']}拿手机，两名${ROLE.experts['zh-Hans']}看${PAPER.manual['zh-Hans']}。`,
    `兩隊，每隊三人：一名${ROLE.defuser['zh-Hant']}拿手機，兩名${ROLE.experts['zh-Hant']}看${PAPER.manual['zh-Hant']}。`,
  ),
  language: t('Language', '语言', '語言'),
  gameCode: TERM.gameCode,
  checkWord: TERM.checkWord,
  codeHint: t('Codes look like FROST-27', '代码格式如 FROST-27', '代碼格式如 FROST-27'),
  team: TERM.team,
  teamName: t('Team {team}', '{team} 队', '{team} 隊'),
  round: TERM.round,
  colourTags: t('Colour tags (colour-blind help)', '颜色标签（色盲辅助）', '顏色標籤（色盲輔助）'),
  sound: t('Sound', '音效', '音效'),
  arm: t('Arm the bomb', '启动炸弹', '啟動炸彈'),
  printManual: t('Print manual', `打印${PAPER.manual['zh-Hans']}`, `列印${PAPER.manual['zh-Hant']}`),
  printSheets: t(
    'Print plates, cards and score sheet',
    `打印${PAPER.plate['zh-Hans']}、${PAPER.toolCards['zh-Hans']}和${PAPER.scoreSheet['zh-Hans']}`,
    `列印${PAPER.plate['zh-Hant']}、${PAPER.toolCards['zh-Hant']}和${PAPER.scoreSheet['zh-Hant']}`,
  ),
  newGame: t('New game night', '换新的游戏代码', '換新的遊戲代碼'),
  newGameConfirm: t(
    'New code means a new manual. Print it before playing.',
    '新代码要配新手册，开始前请先打印。',
    '新代碼要搭配新手冊，開始前請先列印。',
  ),

  // ---- HUD (SPEC 15) ----
  hudLabel: t('R{round} · Team {team}', '第{round}回合 · {team} 队', '第{round}回合 · {team} 隊'),
  hudTry: t(' · try {n}', ' · 第{n}次', ' · 第{n}次'),
  holdToAbort: t('Hold to abort', '长按中止', '長按中止'),
  mute: t('Mute', '静音', '靜音'),
  unmute: t('Unmute', '取消静音', '取消靜音'),
  startingCamera: t('Starting camera…', '正在启动摄像头…', '正在啟動相機…'),
  scanHint: t(
    'Point at bomb plate <b>{team}</b>.<br>Hold the phone 25–45 cm above it.',
    '把镜头对准炸弹底板 <b>{team}</b>。<br>手机举在底板上方 25–45 厘米处。',
    '把鏡頭對準炸彈底板 <b>{team}</b>。<br>手機拿在底板上方 25–45 公分處。',
  ),
  tipLight: t('More light', '光线再亮一些', '光線再亮一些'),
  tipFlatten: t('Flatten the paper', '把纸摊平', '把紙攤平'),
  tipGlare: t('Avoid glare', '避免反光', '避免反光'),
  tipRival: t("Keep the other team's plate out of view", '别让对方的底板进入画面', '別讓對方的底板進入畫面'),
  ready: t('Round {round} · {n} modules · Team {team}', '第 {round} 回合 · {n} 个模块 · {team} 队', '第 {round} 回合 · {n} 個模組 · {team} 隊'),
  startBtn: BOMB_LABEL.start,
  plateLost: t('Plate out of view', '底板不在画面中', '底板不在畫面中'),
  toolHold: t('Tool card: hold steady…', '工具卡：请拿稳…', '工具卡：請拿穩…'),
  moduleCloser: t('{module}: move closer if needed', '{module}：看不清就靠近一点', '{module}：看不清就靠近一點'),
  tapModule: t('Tap a module to select it', '点一下模块来选中它', '點一下模組來選取它'),

  // ---- end screen ----
  defusedTitle: t('Bomb defused', '炸弹已拆除', '炸彈已拆除'),
  boomTitle: t('Boom', '轰！', '轟！'),
  endSub: t('Round {round} · Team {team}', '第 {round} 回合 · {team} 队', '第 {round} 回合 · {team} 隊'),
  score: t('Score', '得分', '得分'),
  strikes: t('Strikes', '失误', '失誤'),
  defusedAt: t('Defused at', '拆除时间', '拆除時間'),
  endedAt: t('Ended at', '结束时间', '結束時間'),
  endNote: t(
    'Write the score on the score sheet. First team to defuse this round: +30.',
    '把得分写在计分表上。本回合最先拆除的队伍：+30。',
    '把得分寫在計分表上。本回合最先拆除的隊伍：+30。',
  ),
  nextRound: t('Next round', '下一回合', '下一回合'),
  retry: t('Same round, new bomb', '同一回合，换个新炸弹', '同一回合，換個新炸彈'),
  backToSetup: t('Back to setup', '返回设置', '返回設定'),
  retryConfirm: t(
    'Play this round again with a new bomb? The old result stays on the score sheet only if you wrote it down.',
    '用新炸弹重玩这一回合吗？旧成绩只有写在计分表上才会保留。',
    '用新炸彈重玩這一回合嗎？舊成績只有寫在計分表上才會保留。',
  ),

  // ---- error screen ----
  cantStart: t("Can't start", '无法开始', '無法開始'),
  reload: t('Reload', '重新加载', '重新載入'),
  cameraGeneric: t('The camera could not start. Reload and try again.', '摄像头无法启动，请重新加载后再试。', '相機無法啟動，請重新載入後再試。'),
};

/** End reasons, keyed like src/game/engine.ts REASON_TEXT (which stays English). */
export const REASON: Record<EndReason, L10n> = {
  strikes: t('Third strike', '第三次失误', '第三次失誤'),
  time: t('Time ran out', '时间到了', '時間到了'),
  abort: t('Aborted', '已中止', '已中止'),
};

/** Camera / tracking errors, keyed by TrackerError.kind. */
export const TRACKER_ERROR: Record<TrackerError['kind'], L10n> = {
  insecure: t('The camera needs a secure (https) link.', '摄像头需要安全的（https）链接。', '相機需要安全的（https）連結。'),
  'no-webgl': t("This browser can't show 3D. Try Chrome or Safari.", '这个浏览器无法显示 3D 画面，请换用 Chrome 或 Safari。', '這個瀏覽器無法顯示 3D 畫面，請改用 Chrome 或 Safari。'),
  'no-camera': t('This browser has no camera access. Try Chrome or Safari.', '这个浏览器无法使用摄像头，请换用 Chrome 或 Safari。', '這個瀏覽器無法使用相機，請改用 Chrome 或 Safari。'),
  'targets-missing': t('Game files are missing. Reload, or rebuild targets.', '游戏文件缺失。请重新加载，或重新生成识别目标。', '遊戲檔案遺失。請重新載入，或重新產生辨識目標。'),
  'camera-denied': t(
    'Camera is blocked. Allow it for this site in your browser settings, then reload.',
    '摄像头被禁止使用。请在浏览器设置里允许本网站使用摄像头，然后重新加载。',
    '相機被封鎖了。請在瀏覽器設定裡允許本網站使用相機，然後重新載入。',
  ),
  'camera-failed': t(
    'The camera could not start. Close other apps using it, then reload.',
    '摄像头无法启动。请关闭正在使用摄像头的其他应用，然后重新加载。',
    '相機無法啟動。請關閉正在使用相機的其他 App，然後重新載入。',
  ),
};

/** Fill {name} placeholders. */
export const fmt = (s: string, vars: Record<string, string | number> = {}) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** Translate one entry and fill its placeholders. */
export const tr = (s: L10n, lang: Lang, vars?: Record<string, string | number>) => fmt(s[lang], vars);

/** Canvas font stacks: Chinese text needs CJK system fonts, in the right regional style. */
export const CJK_FONTS: Record<Exclude<Lang, 'en'>, string> = {
  'zh-Hans': '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", sans-serif',
  'zh-Hant': '"PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", "Noto Sans TC", "Source Han Sans TC", sans-serif',
};
