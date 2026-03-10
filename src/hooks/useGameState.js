/**
 * 游戏状态管理 - useReducer
 *
 * 游戏状态结构：
 * {
 *   board: Map<string, Piece>,    // 棋盘，key="x,y"
 *   currentSide: 'red' | 'black', // 当前行动方
 *   selected: [x,y] | null,       // 当前选中的棋子坐标
 *   validMoves: [[x,y],...],       // 当前选中棋子的合法移动目标
 *   gameStatus: 'playing' | 'over', // 游戏状态
 *   winner: 'red' | 'black' | null, // 胜者
 *   message: string,               // 状态提示信息
 *   moveHistory: Array,            // 移动历史记录
 * }
 */
import { generateInitialBoard } from '../utils/boardInit.js';
import { isMoveValid, getValidMoves, checkGameOver } from '../utils/gameLogic.js';

// Action 类型
export const ACTIONS = {
  SELECT_PIECE: 'SELECT_PIECE',
  MOVE_PIECE: 'MOVE_PIECE',
  RESET_GAME: 'RESET_GAME',
  DESELECT: 'DESELECT',
};

/**
 * 创建初始游戏状态
 */
export function createInitialState() {
  const board = generateInitialBoard();
  return {
    board,
    currentSide: 'red',
    selected: null,
    validMoves: [],
    gameStatus: 'playing',
    winner: null,
    message: '红方先手',
    moveHistory: [],
  };
}

/**
 * 游戏状态 Reducer
 */
export function gameReducer(state, action) {
  switch (action.type) {
    case ACTIONS.RESET_GAME: {
      return createInitialState();
    }

    case ACTIONS.DESELECT: {
      return {
        ...state,
        selected: null,
        validMoves: [],
      };
    }

    case ACTIONS.SELECT_PIECE: {
      const { x, y } = action.payload;
      const key = `${x},${y}`;
      const piece = state.board.get(key);

      // 没有棋子或棋子不属于当前行动方
      if (!piece || piece.side !== state.currentSide) {
        return {
          ...state,
          selected: null,
          validMoves: [],
        };
      }

      // 如果点击已选中的棋子，取消选中
      if (state.selected && state.selected[0] === x && state.selected[1] === y) {
        return {
          ...state,
          selected: null,
          validMoves: [],
        };
      }

      // 计算合法移动目标
      const validMoves = getValidMoves(x, y, state.board, state.currentSide);

      return {
        ...state,
        selected: [x, y],
        validMoves,
      };
    }

    case ACTIONS.MOVE_PIECE: {
      const { fromX, fromY, toX, toY } = action.payload;

      if (state.gameStatus !== 'playing') return state;

      // 验证移动合法性
      const moveResult = isMoveValid({
        fromX, fromY, toX, toY,
        board: state.board,
        currentSide: state.currentSide,
      });

      if (!moveResult.valid) {
        return {
          ...state,
          selected: null,
          validMoves: [],
          message: moveResult.reason || '无效移动',
        };
      }

      // 执行移动
      const newBoard = new Map(state.board);
      const fromKey = `${fromX},${fromY}`;
      const toKey = `${toX},${toY}`;

      const movingPiece = { ...newBoard.get(fromKey) };
      const capturedPiece = newBoard.get(toKey);

      // 移除原位置棋子
      newBoard.delete(fromKey);

      // 盲棋移动后自动翻面
      if (!movingPiece.revealed) {
        movingPiece.revealed = true;
      }

      // 放置到目标位置
      newBoard.set(toKey, movingPiece);

      // 记录移动历史
      const historyEntry = {
        from: [fromX, fromY],
        to: [toX, toY],
        piece: movingPiece,
        captured: capturedPiece || null,
        side: state.currentSide,
      };

      // 检查胜负
      const gameOverResult = checkGameOver(newBoard);

      if (gameOverResult.over) {
        const winnerText = gameOverResult.winner === 'red' ? '红方' : '黑方';
        return {
          ...state,
          board: newBoard,
          selected: null,
          validMoves: [],
          gameStatus: 'over',
          winner: gameOverResult.winner,
          message: `${winnerText}获胜！`,
          moveHistory: [...state.moveHistory, historyEntry],
        };
      }

      // 切换行动方
      const nextSide = state.currentSide === 'red' ? 'black' : 'red';
      const nextSideText = nextSide === 'red' ? '红方' : '黑方';

      return {
        ...state,
        board: newBoard,
        currentSide: nextSide,
        selected: null,
        validMoves: [],
        message: `${nextSideText}行棋`,
        moveHistory: [...state.moveHistory, historyEntry],
      };
    }

    default:
      return state;
  }
}
