/**
 * AI 引擎核心模块
 * 算法：Minimax + Alpha-Beta 剪枝
 * 搜索深度：3 层
 *
 * 说明：此模块是纯函数模块，不依赖 React，可在 Web Worker 中运行。
 * board 使用普通 Map（需序列化传输）。
 */

import { isMoveValid } from '../utils/gameLogic.js';

// =============================================
// 棋子基础价值
// =============================================
const PIECE_VALUE = {
  king:   100000,
  rook:   900,
  cannon: 450,
  knight: 400,
  bishop: 200,
  guard:  200,
  pawn:   100,
};

// 过河兵额外价值
const CROSSED_PAWN_BONUS = 100;

// =============================================
// 位置权重表（黑方视角，y=10在上方）
// 矩阵索引：posTable[y-1][x-1]，y=1-10，x=1-9
// =============================================

// 兵/卒的位置权重（黑方，鼓励过河推进和中路）
const BLACK_PAWN_POS = [
  // y=10（黑方底线）
  [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
  // y=9
  [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
  // y=8（黑方兵起始行）
  [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
  // y=7
  [ 0,  0,  0,  0,  0,  0,  0,  0,  0],
  // y=6
  [10, 20, 20, 30, 40, 30, 20, 20, 10],
  // y=5（过河！）
  [30, 40, 50, 60, 70, 60, 50, 40, 30],
  // y=4
  [40, 50, 60, 70, 80, 70, 60, 50, 40],
  // y=3
  [50, 60, 70, 80, 90, 80, 70, 60, 50],
  // y=2
  [60, 70, 80, 90,100, 90, 80, 70, 60],
  // y=1（红方底线，接近将帅）
  [70, 80, 90,100,110,100, 90, 80, 70],
];

// 红方兵的位置权重（镜像）
const RED_PAWN_POS = BLACK_PAWN_POS.slice().reverse();

// 车的位置权重（控制中路和开放线）
const ROOK_POS = [
  [14, 14, 12, 18, 16, 18, 12, 14, 14],
  [16, 20, 18, 24, 26, 24, 18, 20, 16],
  [12, 12, 12, 18, 15, 18, 12, 12, 12],
  [12, 18, 16, 22, 22, 22, 16, 18, 12],
  [12, 14, 12, 18, 18, 18, 12, 14, 12],
  [12, 16, 14, 20, 20, 20, 14, 16, 12],
  [10, 14, 14, 18, 20, 18, 14, 14, 10],
  [10, 14, 14, 18, 20, 18, 14, 14, 10],
  [10, 14, 14, 18, 20, 18, 14, 14, 10],
  [ 0, 12, 14, 18, 20, 18, 14, 12,  0],
];

// 炮的位置权重（中路炮位，保持弹性）
const CANNON_POS = [
  [ 6,  4,  0, -10, -12, -10,  0,  4,  6],
  [ 2,  2,  0,  -4,  -14, -4,  0,  2,  2],
  [ 2,  6,  4,   0,  -10,  0,  4,  6,  2],
  [ 0,  0,  0,   2,    8,  2,  0,  0,  0],
  [ 0,  0,  0,   2,    8,  2,  0,  0,  0],
  [-2,  0,  4,   2,    6,  2,  4,  0, -2],
  [ 0,  0,  0,   2,    4,  2,  0,  0,  0],
  [ 4,  0,  8,   6,   10,  6,  8,  0,  4],
  [ 0,  2,  4,   6,    6,  6,  4,  2,  0],
  [ 0,  0,  2,   6,    6,  6,  2,  0,  0],
];

// 马的位置权重（跳到中心格能控制更多格子）
const KNIGHT_POS = [
  [ 4,  8, 16, 12, 4, 12, 16,  8,  4],
  [ 4, 10, 28, 16, 8, 16, 28, 10,  4],
  [ 8, 16, 28, 28,18, 28, 28, 16,  8],
  [ 8, 22, 32, 26,22, 26, 32, 22,  8],
  [ 6, 18, 24, 26,26, 26, 24, 18,  6],
  [ 4, 14, 20, 22,22, 22, 20, 14,  4],
  [ 2, 10, 16, 14,12, 14, 16, 10,  2],
  [ 2,  6,  8,  6, 6,  6,  8,  6,  2],
  [ 0,  2,  4,  4, 2,  4,  4,  2,  0],
  [ 0,  2,  4,  4, 0,  4,  4,  2,  0],
];

// 象的位置权重（留在本阵防守）
const BLACK_BISHOP_POS = [
  [-2, 0, 0, 0, 0, 0, 0, 0, -2],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
  [ 0, 0, 6, 0, 6, 0, 6, 0,  0],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
  [-2, 0, 0, 0, 6, 0, 0, 0, -2],
  [-2, 0, 0, 0, 0, 0, 0, 0, -2],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
  [ 0, 0, 0, 0, 0, 0, 0, 0,  0],
];
const RED_BISHOP_POS = BLACK_BISHOP_POS.slice().reverse();

// 士的位置权重（宫内防守）
const BLACK_GUARD_POS = [
  [ 0, 0, 0, 6, 0, 6, 0, 0, 0],
  [ 0, 0, 0, 0, 6, 0, 0, 0, 0],
  [ 0, 0, 0, 6, 0, 6, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const RED_GUARD_POS = BLACK_GUARD_POS.slice().reverse();

// 将/帅（待在宫中心，不要冒险）
const BLACK_KING_POS = [
  [ 0, 0, 0, 2, 2, 2, 0, 0, 0],
  [ 0, 0, 0, 0, 4, 0, 0, 0, 0],
  [ 0, 0, 0, 2, 2, 2, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const RED_KING_POS = BLACK_KING_POS.slice().reverse();

// =============================================
// 获取位置加成
// =============================================
function getPositionBonus(type, side, x, y) {
  // 矩阵行索引：y=1 -> row=9，y=10 -> row=0
  const row = 10 - y;
  const col = x - 1;

  try {
    if (type === 'pawn') {
      return side === 'black' ? BLACK_PAWN_POS[row][col] : RED_PAWN_POS[row][col];
    }
    if (type === 'rook')   return ROOK_POS[row][col];
    if (type === 'cannon') return CANNON_POS[row][col];
    if (type === 'knight') return KNIGHT_POS[row][col];
    if (type === 'bishop') {
      return side === 'black' ? BLACK_BISHOP_POS[row][col] : RED_BISHOP_POS[row][col];
    }
    if (type === 'guard') {
      return side === 'black' ? BLACK_GUARD_POS[row][col] : RED_GUARD_POS[row][col];
    }
    if (type === 'king') {
      return side === 'black' ? BLACK_KING_POS[row][col] : RED_KING_POS[row][col];
    }
  } catch (e) {
    return 0;
  }
  return 0;
}

// =============================================
// 棋子价值评估（含过河兵加成）
// =============================================
function getPieceScore(piece, x, y) {
  const base = PIECE_VALUE[piece.type] || 0;
  const posBonus = getPositionBonus(piece.type, piece.side, x, y);

  // 过河兵额外加成
  let crossBonus = 0;
  if (piece.type === 'pawn') {
    if (piece.side === 'black' && y <= 5) crossBonus = CROSSED_PAWN_BONUS;
    if (piece.side === 'red'   && y >= 6) crossBonus = CROSSED_PAWN_BONUS;
  }

  return base + posBonus + crossBonus;
}

// =============================================
// 棋局静态评估函数
// 返回正值 = 黑方有利，负值 = 红方有利
// =============================================
export function evaluateBoard(board) {
  let score = 0;
  board.forEach((piece, key) => {
    const [x, y] = key.split(',').map(Number);
    const pieceScore = getPieceScore(piece, x, y);
    if (piece.side === 'black') {
      score += pieceScore;
    } else {
      score -= pieceScore;
    }
  });
  return score;
}

// =============================================
// 获取某一方的所有合法走法
// =============================================
export function getAllMovesForSide(board, side) {
  const moves = [];
  board.forEach((piece, key) => {
    if (piece.side !== side) return;
    const [fromX, fromY] = key.split(',').map(Number);
    for (let toX = 1; toX <= 9; toX++) {
      for (let toY = 1; toY <= 10; toY++) {
        const result = isMoveValid({ fromX, fromY, toX, toY, board, currentSide: side });
        if (result.valid) {
          const targetPiece = board.get(`${toX},${toY}`);
          moves.push({
            fromX, fromY, toX, toY,
            isCapture: !!targetPiece,
            capturedValue: targetPiece ? (PIECE_VALUE[targetPiece.type] || 0) : 0,
            isBlind: !piece.revealed,
          });
        }
      }
    }
  });
  return moves;
}

// =============================================
// 走法排序（MVV-LVA 简化版：吃高价值棋子优先）
// =============================================
function sortMoves(moves) {
  return moves.sort((a, b) => {
    // 吃子优先
    if (b.isCapture !== a.isCapture) return b.isCapture ? 1 : -1;
    // 吃子按被吃棋子价值排序
    return b.capturedValue - a.capturedValue;
  });
}

// =============================================
// 模拟执行一步走法，返回新棋盘（不修改原棋盘）
// =============================================
function applyMove(board, move) {
  const newBoard = new Map(board);
  const fromKey = `${move.fromX},${move.fromY}`;
  const toKey   = `${move.toX},${move.toY}`;

  const piece = { ...newBoard.get(fromKey) };
  newBoard.delete(fromKey);

  // 盲棋移动后翻面
  if (!piece.revealed) {
    piece.revealed = true;
  }

  newBoard.set(toKey, piece);
  return newBoard;
}

// =============================================
// 检查游戏是否结束（简化版）
// =============================================
function isGameOver(board) {
  let redKing = false, blackKing = false;
  board.forEach(piece => {
    if (piece.type === 'king') {
      if (piece.side === 'red')   redKing = true;
      if (piece.side === 'black') blackKing = true;
    }
  });
  if (!redKing)   return { over: true, winner: 'black' };
  if (!blackKing) return { over: true, winner: 'red' };
  return { over: false };
}

// =============================================
// Minimax + Alpha-Beta 剪枝
// isMaximizing: true = 黑方（AI）回合
// =============================================
function minimax(board, depth, alpha, beta, isMaximizing) {
  const gameResult = isGameOver(board);
  if (gameResult.over) {
    return gameResult.winner === 'black' ? 999999 : -999999;
  }
  if (depth === 0) {
    return evaluateBoard(board);
  }

  const side = isMaximizing ? 'black' : 'red';
  const moves = sortMoves(getAllMovesForSide(board, side));

  if (moves.length === 0) {
    // 无子可走（困毙），当前方输
    return isMaximizing ? -999999 : 999999;
  }

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const newBoard = applyMove(board, move);
      const evalScore = minimax(newBoard, depth - 1, alpha, beta, false);
      if (evalScore > maxEval) maxEval = evalScore;
      if (evalScore > alpha)   alpha   = evalScore;
      if (beta <= alpha)       break;  // Alpha-Beta 剪枝
    }
    return maxEval;
  } else {
    let minEval = +Infinity;
    for (const move of moves) {
      const newBoard = applyMove(board, move);
      const evalScore = minimax(newBoard, depth - 1, alpha, beta, true);
      if (evalScore < minEval) minEval = evalScore;
      if (evalScore < beta)    beta    = evalScore;
      if (beta <= alpha)       break;
    }
    return minEval;
  }
}

// =============================================
// 主函数：计算黑方最优落子
// =============================================
const SEARCH_DEPTH = 3;

export function getBestMove(board) {
  const moves = sortMoves(getAllMovesForSide(board, 'black'));

  if (moves.length === 0) return null;

  let bestMove = null;
  let bestScore = -Infinity;
  const alpha = -Infinity;
  const beta  = +Infinity;

  for (const move of moves) {
    const newBoard = applyMove(board, move);
    const score = minimax(newBoard, SEARCH_DEPTH - 1, alpha, beta, false);
    if (score > bestScore) {
      bestScore = score;
      bestMove  = move;
    }
  }

  return bestMove;
}
