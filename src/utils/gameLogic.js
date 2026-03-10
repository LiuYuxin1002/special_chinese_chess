/**
 * 走法合法性验证核心模块
 *
 * 棋盘坐标系：x轴1-9，y轴1-10
 * 红方：y=1-5（下方），黑方：y=6-10（上方）
 */

/**
 * 判断坐标是否在棋盘内
 */
function inBounds(x, y) {
  return x >= 1 && x <= 9 && y >= 1 && y <= 10;
}

/**
 * 获取路径上的所有格子（不含起终点）
 * 用于检查直线移动时是否有阻挡
 */
function getLinePath(x1, y1, x2, y2) {
  const path = [];
  const dx = x2 > x1 ? 1 : x2 < x1 ? -1 : 0;
  const dy = y2 > y1 ? 1 : y2 < y1 ? -1 : 0;
  let cx = x1 + dx;
  let cy = y1 + dy;
  while (cx !== x2 || cy !== y2) {
    path.push([cx, cy]);
    cx += dx;
    cy += dy;
  }
  return path;
}

/**
 * 统计路径上有多少棋子
 */
function countPiecesOnPath(path, board) {
  return path.filter(([px, py]) => board.has(`${px},${py}`)).length;
}

/**
 * 判断某坐标是否在将/帅的宫格内
 * 宫格：x=4-6，红方y=1-3，黑方y=8-10
 */
function inPalace(x, y, side) {
  if (x < 4 || x > 6) return false;
  if (side === 'red') return y >= 1 && y <= 3;
  if (side === 'black') return y >= 8 && y <= 10;
  return false;
}

/**
 * 判断某格子是否在红方半区（y=1-5）
 */
function inRedHalf(y) {
  return y >= 1 && y <= 5;
}

/**
 * 判断某格子是否在黑方半区（y=6-10）
 */
function inBlackHalf(y) {
  return y >= 6 && y <= 10;
}

// ============================
// 各棋子走法验证函数
// ============================

/**
 * 将/帅：在宫格内走一步（横或纵）
 * 注意：不处理"将帅照面"规则（简化版）
 */
function isKingMoveValid(x1, y1, x2, y2, side, board) {
  if (!inPalace(x2, y2, side)) return false;
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  return (dx + dy === 1);
}

/**
 * 士/仕：在宫格内走斜一步
 */
function isGuardMoveValid(x1, y1, x2, y2, side) {
  if (!inPalace(x2, y2, side)) return false;
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  return (dx === 1 && dy === 1);
}

/**
 * 象/相：走田字，不能过河，需检查塞象眼
 * 象的"不能过河"规则：只能在自己当前所在的半区内移动
 * side决定颜色，但移动范围由当前位置的半区决定
 */
function isBishopMoveValid(x1, y1, x2, y2, side, board) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  // 必须走田字（斜2步）
  if (Math.abs(dx) !== 2 || Math.abs(dy) !== 2) return false;

  // 不能过河：终点必须和起点在同一半区
  const startInRed = inRedHalf(y1);
  const startInBlack = inBlackHalf(y1);
  const endInRed = inRedHalf(y2);
  const endInBlack = inBlackHalf(y2);
  if (startInRed && !endInRed) return false;
  if (startInBlack && !endInBlack) return false;

  // 检查象眼（田字中心不能有棋子）
  const eyeX = x1 + dx / 2;
  const eyeY = y1 + dy / 2;
  if (board.has(`${eyeX},${eyeY}`)) return false;

  return true;
}

/**
 * 车：直线任意距离，路径不能有阻挡
 */
function isRookMoveValid(x1, y1, x2, y2, board) {
  if (x1 !== x2 && y1 !== y2) return false;  // 必须直线
  const path = getLinePath(x1, y1, x2, y2);
  return countPiecesOnPath(path, board) === 0;
}

/**
 * 马：走日字，检查蹩马腿
 */
function isKnightMoveValid(x1, y1, x2, y2, board) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  // 日字：一个方向走2步，另一个方向走1步
  if (!((Math.abs(dx) === 2 && Math.abs(dy) === 1) ||
        (Math.abs(dx) === 1 && Math.abs(dy) === 2))) {
    return false;
  }
  // 检查蹩马腿：马腿位置不能有棋子
  let legX, legY;
  if (Math.abs(dx) === 2) {
    // 先横后斜
    legX = x1 + (dx > 0 ? 1 : -1);
    legY = y1;
  } else {
    // 先纵后斜
    legX = x1;
    legY = y1 + (dy > 0 ? 1 : -1);
  }
  if (board.has(`${legX},${legY}`)) return false;
  return true;
}

/**
 * 炮：移动时不能有阻挡（如车），吃子时必须隔一个棋子
 */
function isCannonMoveValid(x1, y1, x2, y2, isCapture, board) {
  if (x1 !== x2 && y1 !== y2) return false;  // 必须直线
  const path = getLinePath(x1, y1, x2, y2);
  const piecesOnPath = countPiecesOnPath(path, board);
  if (isCapture) {
    // 吃子：路径上必须恰好有一个棋子（炮架）
    return piecesOnPath === 1;
  } else {
    // 移动：路径上不能有任何棋子
    return piecesOnPath === 0;
  }
}

/**
 * 兵/卒：根据颜色和是否过河判断走法
 * 红兵（side=red）：未过河只能向前（y增大），过河后可以横走
 * 黑卒（side=black）：未过河只能向前（y减小），过河后可以横走
 */
function isPawnMoveValid(x1, y1, x2, y2, side) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  if (side === 'red') {
    const crossed = inBlackHalf(y1);  // 红兵过河：进入y=6-10
    if (!crossed) {
      // 未过河：只能向前（y+1），不能横走或后退
      return dx === 0 && dy === 1;
    } else {
      // 过河：可以向前或横走，不能后退
      if (dy === 1 && dx === 0) return true;   // 向前
      if (dy === 0 && Math.abs(dx) === 1) return true;  // 横走
      return false;
    }
  } else {
    // black
    const crossed = inRedHalf(y1);   // 黑卒过河：进入y=1-5
    if (!crossed) {
      // 未过河：只能向前（y-1）
      return dx === 0 && dy === -1;
    } else {
      // 过河：可以向前或横走
      if (dy === -1 && dx === 0) return true;
      if (dy === 0 && Math.abs(dx) === 1) return true;
      return false;
    }
  }
}

// ============================
// 盲棋走法验证（按初始位置判断棋子类型）
// ============================

/**
 * 根据初始位置判断应使用哪种走法规则
 */
function getBlindPieceRule(origX, origY) {
  // 根据标准象棋初始布局判断类型
  // 主行（y=1或y=10）：车马象士帅士象马车
  // 炮行（y=3或y=8）：x=2,x=8是炮
  // 兵行（y=4或y=7）：x=1,3,5,7,9是兵

  // 主行
  if (origY === 1 || origY === 10) {
    const mainRow = [null, 'rook', 'knight', 'bishop', 'guard', 'king', 'guard', 'bishop', 'knight', 'rook'];
    return mainRow[origX];
  }
  // 炮行
  if (origY === 3 || origY === 8) {
    if (origX === 2 || origX === 8) return 'cannon';
  }
  // 兵行
  if (origY === 4 || origY === 7) {
    if ([1, 3, 5, 7, 9].includes(origX)) return 'pawn';
  }
  return null;
}

// ============================
// 主验证函数
// ============================

/**
 * 验证移动是否合法
 *
 * @param {Object} params
 * @param {number} params.fromX - 起始X坐标
 * @param {number} params.fromY - 起始Y坐标
 * @param {number} params.toX - 目标X坐标
 * @param {number} params.toY - 目标Y坐标
 * @param {Map} params.board - 棋盘状态 Map
 * @param {string} params.currentSide - 当前行动方 ('red' | 'black')
 * @returns {{ valid: boolean, reason?: string }}
 */
export function isMoveValid({ fromX, fromY, toX, toY, board, currentSide }) {
  // 基础检查
  if (!inBounds(toX, toY)) {
    return { valid: false, reason: '目标格超出棋盘范围' };
  }
  if (fromX === toX && fromY === toY) {
    return { valid: false, reason: '起始和目标位置相同' };
  }

  const fromKey = `${fromX},${fromY}`;
  const toKey = `${toX},${toY}`;

  const movingPiece = board.get(fromKey);
  if (!movingPiece) {
    return { valid: false, reason: '起始位置没有棋子' };
  }

  // 验证控制权：棋子颜色必须与当前行动方一致
  if (movingPiece.side !== currentSide) {
    return { valid: false, reason: '不能移动对方棋子' };
  }

  // 目标格的棋子（如果有）
  const targetPiece = board.get(toKey);

  // 不能吃自己的棋子
  if (targetPiece && targetPiece.side === currentSide) {
    return { valid: false, reason: '不能吃己方棋子' };
  }

  const isCapture = !!targetPiece;

  // 判断用哪种走法规则
  let effectiveType;
  if (!movingPiece.revealed) {
    // 盲棋：按初始位置对应的标准类型来走
    const [ox, oy] = movingPiece.origPos;
    effectiveType = getBlindPieceRule(ox, oy);
    if (!effectiveType) {
      return { valid: false, reason: '无法确定盲棋走法' };
    }
  } else {
    // 明棋：按真实类型走
    effectiveType = movingPiece.type;
  }

  // 对于盲棋的将/帅和士/仕，使用明棋规则但按照棋子本身side
  // 因为盲棋可能随机分配了king/guard，按初始位置也是king/guard
  const usedSide = movingPiece.side;

  let moveResult;
  switch (effectiveType) {
    case 'king':
      moveResult = isKingMoveValid(fromX, fromY, toX, toY, usedSide, board);
      break;
    case 'guard':
      moveResult = isGuardMoveValid(fromX, fromY, toX, toY, usedSide);
      break;
    case 'bishop':
      moveResult = isBishopMoveValid(fromX, fromY, toX, toY, usedSide, board);
      break;
    case 'rook':
      moveResult = isRookMoveValid(fromX, fromY, toX, toY, board);
      break;
    case 'knight':
      moveResult = isKnightMoveValid(fromX, fromY, toX, toY, board);
      break;
    case 'cannon':
      moveResult = isCannonMoveValid(fromX, fromY, toX, toY, isCapture, board);
      break;
    case 'pawn':
      moveResult = isPawnMoveValid(fromX, fromY, toX, toY, usedSide);
      break;
    default:
      return { valid: false, reason: `未知棋子类型: ${effectiveType}` };
  }

  if (!moveResult) {
    return { valid: false, reason: `${effectiveType}的走法不合法` };
  }

  return { valid: true };
}

/**
 * 获取某个棋子所有合法移动目标格
 * 用于高亮显示可移动的位置
 */
export function getValidMoves(fromX, fromY, board, currentSide) {
  const validTargets = [];
  for (let x = 1; x <= 9; x++) {
    for (let y = 1; y <= 10; y++) {
      const result = isMoveValid({ fromX, fromY, toX: x, toY: y, board, currentSide });
      if (result.valid) {
        validTargets.push([x, y]);
      }
    }
  }
  return validTargets;
}

/**
 * 检查游戏是否结束（一方的将/帅被吃掉）
 */
export function checkGameOver(board) {
  let redKingAlive = false;
  let blackKingAlive = false;

  board.forEach((piece) => {
    if (piece.type === 'king' && piece.revealed) {
      if (piece.side === 'red') redKingAlive = true;
      if (piece.side === 'black') blackKingAlive = true;
    }
  });

  // 初始时两将都是明棋，所以可以用revealed来判断
  // 但也需要处理尚未翻面的将（如果将/帅还没被揭示，游戏不应该结束）
  // 实际上根据规则，将/帅在开局就是明棋，所以始终revealed=true
  if (!redKingAlive) return { over: true, winner: 'black' };
  if (!blackKingAlive) return { over: true, winner: 'red' };
  return { over: false };
}
