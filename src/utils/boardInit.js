/**
 * 棋盘初始化工具函数
 */
import {
  PIECE_POOL,
  RED_POSITIONS,
  BLACK_POSITIONS,
  FIXED_REVEALED,
} from './constants.js';

/**
 * Fisher-Yates 洗牌算法
 */
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 从棋子池中移除指定数量的某种类型（用于剔除固定明棋占用的类型）
 */
function removeFromPool(pool, type, count) {
  const result = [...pool];
  let removed = 0;
  for (let i = result.length - 1; i >= 0 && removed < count; i--) {
    if (result[i] === type) {
      result.splice(i, 1);
      removed++;
    }
  }
  return result;
}

/**
 * 生成初始棋盘状态
 * 返回一个 Map，key 为 "x,y" 字符串，value 为 { type, side, revealed, id, origPos }
 *
 * 关键逻辑：
 * 固定明棋（将/帅 × 1、仕/士 × 2）在棋子池之外单独处理，
 * 暗棋池中预先剔除这3个类型，确保暗棋不会出现将/士。
 */
export function generateInitialBoard() {
  const board = new Map();
  let pieceId = 0;

  // 固定明棋坐标集合（key 格式 "x,y"）
  const fixedKeys = new Set(Object.keys(FIXED_REVEALED));

  // 每方固定明棋占用：1个king + 2个guard
  // 从完整棋子池中剔除这3个，剩余13枚用于暗棋
  let blindPool = [...PIECE_POOL];
  blindPool = removeFromPool(blindPool, 'king', 1);
  blindPool = removeFromPool(blindPool, 'guard', 2);
  // blindPool 现在是：['rook','rook','knight','knight','bishop','bishop','cannon','cannon','pawn','pawn','pawn','pawn','pawn']

  // 分别打乱两套暗棋池
  const redBlindPool = shuffle([...blindPool]);
  const blackBlindPool = shuffle([...blindPool]);

  // 放置红方棋子（跳过固定明棋坐标，它们单独处理）
  let redBlindIdx = 0;
  RED_POSITIONS.forEach(([x, y]) => {
    const key = `${x},${y}`;
    if (fixedKeys.has(key)) return;  // 固定明棋位置稍后处理
    board.set(key, {
      id: pieceId++,
      type: redBlindPool[redBlindIdx++],
      side: 'red',
      revealed: false,
      origPos: [x, y],
    });
  });

  // 放置黑方棋子（跳过固定明棋坐标）
  let blackBlindIdx = 0;
  BLACK_POSITIONS.forEach(([x, y]) => {
    const key = `${x},${y}`;
    if (fixedKeys.has(key)) return;
    board.set(key, {
      id: pieceId++,
      type: blackBlindPool[blackBlindIdx++],
      side: 'black',
      revealed: false,
      origPos: [x, y],
    });
  });

  // 放置固定明棋（将/帅、仕/士），直接以正确类型和revealed=true写入
  Object.entries(FIXED_REVEALED).forEach(([key, { type, side }]) => {
    const [x, y] = key.split(',').map(Number);
    board.set(key, {
      id: pieceId++,
      type,
      side,
      revealed: true,
      origPos: [x, y],
    });
  });

  return board;
}

/**
 * 构建初始坐标 -> 棋子类型 映射表（用于盲棋走法判断）
 * 注意：这在每局开始时从实际棋盘状态提取
 */
export function buildOrigPosRules(board) {
  const rules = new Map();
  board.forEach((piece) => {
    const key = `${piece.origPos[0]},${piece.origPos[1]}`;
    rules.set(key, piece.type);
  });
  return rules;
}
