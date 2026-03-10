/**
 * 游戏常量定义
 * 棋盘坐标系：x轴1-9，y轴1-10
 * 红方在下（y=1-5），黑方在上（y=6-10）
 */

export const BOARD_COLS = 9;
export const BOARD_ROWS = 10;

// 棋子类型
export const PIECE_TYPES = {
  KING: 'king',       // 将/帅
  GUARD: 'guard',     // 士/仕
  BISHOP: 'bishop',   // 象/相
  ROOK: 'rook',       // 车
  KNIGHT: 'knight',   // 马
  CANNON: 'cannon',   // 炮
  PAWN: 'pawn',       // 卒/兵
};

// 棋子颜色
export const SIDES = {
  RED: 'red',
  BLACK: 'black',
};

// 棋子中文名
export const PIECE_NAMES = {
  red: {
    king: '帅',
    guard: '仕',
    bishop: '相',
    rook: '车',
    knight: '马',
    cannon: '炮',
    pawn: '兵',
  },
  black: {
    king: '将',
    guard: '士',
    bishop: '象',
    rook: '车',
    knight: '马',
    cannon: '炮',
    pawn: '卒',
  },
};

// 红方初始坐标（按顺序）
export const RED_POSITIONS = [
  [1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],
  [2,3],[8,3],
  [1,4],[3,4],[5,4],[7,4],[9,4],
];

// 黑方初始坐标（按顺序）
export const BLACK_POSITIONS = [
  [1,10],[2,10],[3,10],[4,10],[5,10],[6,10],[7,10],[8,10],[9,10],
  [2,8],[8,8],
  [1,7],[3,7],[5,7],[7,7],[9,7],
];

// 完整棋子类型池（不含颜色）
export const PIECE_POOL = [
  'king', 'guard', 'guard', 'rook', 'rook',
  'knight', 'knight', 'bishop', 'bishop',
  'cannon', 'cannon', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn',
];

// 固定明棋坐标配置
export const FIXED_REVEALED = {
  // 红方
  '5,1': { type: 'king', side: 'red' },
  '4,1': { type: 'guard', side: 'red' },
  '6,1': { type: 'guard', side: 'red' },
  // 黑方
  '5,10': { type: 'king', side: 'black' },
  '4,10': { type: 'guard', side: 'black' },
  '6,10': { type: 'guard', side: 'black' },
};
