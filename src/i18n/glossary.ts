// Shared game vocabulary in all three languages. The app and the printed manual MUST both use
// these, so what the Defuser sees on screen matches what the Experts read on paper.
// Pure data: no DOM.
import type { Glyph, LockIcon, ModuleId, PulseColor, RingColor, Tool, WireColor } from '../game/types';
import type { L10n } from './lang';

const t = (en: string, hans: string, hant: string): L10n => ({ en, 'zh-Hans': hans, 'zh-Hant': hant });

export const ROLE = {
  defuser: t('Defuser', '拆弹手', '拆彈手'),
  expert: t('Expert', '专家', '專家'),
  experts: t('Experts', '专家', '專家'),
  reader: t('Reader', '朗读员', '朗讀員'),
  toolkeeper: t('Toolkeeper', '工具管理员', '工具管理員'),
};

export const MODULE: Record<ModuleId, L10n> = {
  wires: t('Wires', '导线', '導線'),
  keypad: t('Glyph keypad', '符号键盘', '符號鍵盤'),
  pulse: t('Pulse light', '脉冲灯', '脈衝燈'),
  gyro: t('Gyro level', '陀螺水平仪', '陀螺水平儀'),
  toollock: t('Tool lock', '工具锁', '工具鎖'),
};

/** Colour words (wires, pulse flashes, gyro rings). */
export const COLOR: Record<WireColor | PulseColor | RingColor, L10n> = {
  red: t('red', '红', '紅'),
  blue: t('blue', '蓝', '藍'),
  yellow: t('yellow', '黄', '黃'),
  white: t('white', '白', '白'),
  black: t('black', '黑', '黑'),
};

export const GLYPH: Record<Glyph, L10n> = {
  Waves: t('Waves', '波浪', '波浪'),
  Comb: t('Comb', '梳子', '梳子'),
  Fork: t('Fork', '叉子', '叉子'),
  Crown: t('Crown', '皇冠', '皇冠'),
  Spiral: t('Spiral', '螺旋', '螺旋'),
  Anchor: t('Anchor', '锚', '錨'),
  Ladder: t('Ladder', '梯子', '梯子'),
  Kite: t('Kite', '风筝', '風箏'),
  Bowtie: t('Bowtie', '领结', '領結'),
  Star: t('Star', '星星', '星星'),
  Eye: t('Eye', '眼睛', '眼睛'),
  Moon: t('Moon', '月亮', '月亮'),
};

/** Tool cards are printed in English (the art is a camera target), so Chinese adds the English
 *  name: use toolLabel() wherever a player has to find the card. */
export const TOOL: Record<Tool, L10n> = {
  Fuse: t('Fuse', '保险丝', '保險絲'),
  Magnet: t('Magnet', '磁铁', '磁鐵'),
  Torch: t('Torch', '手电筒', '手電筒'),
  Key: t('Key', '钥匙', '鑰匙'),
  Scanner: t('Scanner', '扫描器', '掃描器'),
  Cutter: t('Cutter', '剪钳', '剪鉗'),
};

export const LOCK_ICON: Record<LockIcon, L10n> = {
  bolt: t('bolt', '闪电', '閃電'),
  drop: t('drop', '水滴', '水滴'),
  eye: t('eye', '眼睛', '眼睛'),
};

export const TERM = {
  team: t('Team', '队伍', '隊伍'),
  round: t('Round', '回合', '回合'),
  strike: t('strike', '失误', '失誤'),
  strikes: t('strikes', '失误', '失誤'),
  battery: t('battery', '电池', '電池'),
  batteries: t('batteries', '电池', '電池'),
  serial: t('serial number', '序列号', '序列號'),
  indicator: t('indicator light', '指示灯', '指示燈'),
  lit: t('lit', '亮', '亮'),
  unlit: t('unlit', '不亮', '不亮'),
  twist: t('twist', '规则变化', '規則變化'),
  gameCode: t('Game code', '游戏代码', '遊戲代碼'),
  checkWord: t('Check word', '校验词', '校驗詞'),
  front: t('FRONT', '正面', '正面'),
  defused: t('Defused', '拆除成功', '拆除成功'),
  exploded: t('Exploded', '爆炸了', '爆炸了'),
  seconds: t('s', '秒', '秒'),
};

export const toolLabel = (tool: Tool, lang: import('./lang').Lang) =>
  lang === 'en' ? TOOL[tool].en : `${TOOL[tool][lang]}（${tool.toUpperCase()}）`;

/** Words drawn on the 3D bomb (added by W1 app UI). The manual should name these buttons with the
 *  same words, so "press SEND" in the manual matches the button the Defuser sees. */
export const BOMB_LABEL = {
  send: t('SEND', '发送', '送出'),
  start: t('START', '开始', '開始'),
  serialNo: t('SERIAL NO.', '序列号', '序列號'),
  tiltMode: t('Camera tilt mode', '镜头倾斜模式', '鏡頭傾斜模式'),
};

/** Colour-tag marks (SPEC 19.6): one letter in English, one character in Chinese. */
export const COLOR_TAG: Record<WireColor | PulseColor | RingColor, L10n> = {
  red: t('R', '红', '紅'),
  blue: t('B', '蓝', '藍'),
  yellow: t('Y', '黄', '黃'),
  white: t('W', '白', '白'),
  black: t('K', '黑', '黑'),
};

/** The printed materials, as the setup screen and the manual name them (added by W1 app UI). */
export const PAPER = {
  manual: t('manual', '手册', '手冊'),
  plate: t('bomb plate', '炸弹底板', '炸彈底板'),
  toolCards: t('tool cards', '工具卡', '工具卡'),
  scoreSheet: t('score sheet', '计分表', '計分表'),
};
