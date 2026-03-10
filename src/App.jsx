/**
 * App 主应用组件
 * 整合棋盘、游戏信息、状态管理
 */

import React, { useReducer, useCallback } from 'react';
import Board from './components/Board.jsx';
import GameInfo from './components/GameInfo.jsx';
import { gameReducer, createInitialState, ACTIONS } from './hooks/useGameState.js';
import './styles/index.css';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);

  const { board, currentSide, selected, validMoves, gameStatus, winner, message, moveHistory } = state;

  /**
   * 处理棋盘格子点击
   * 逻辑：
   * 1. 如果游戏已结束，不响应
   * 2. 如果没有选中棋子，尝试选中
   * 3. 如果已有选中棋子：
   *    a. 点击的是合法目标格 -> 执行移动
   *    b. 点击的是己方另一颗棋子 -> 切换选中
   *    c. 其他 -> 取消选中
   */
  const handleCellClick = useCallback((x, y) => {
    if (gameStatus !== 'playing') return;

    const key = `${x},${y}`;
    const clickedPiece = board.get(key);

    if (!selected) {
      // 没有选中棋子，尝试选中
      if (clickedPiece && clickedPiece.side === currentSide) {
        dispatch({ type: ACTIONS.SELECT_PIECE, payload: { x, y } });
      }
    } else {
      const [sx, sy] = selected;
      const isValidTarget = validMoves.some(([vx, vy]) => vx === x && vy === y);

      if (isValidTarget) {
        // 执行移动
        dispatch({
          type: ACTIONS.MOVE_PIECE,
          payload: { fromX: sx, fromY: sy, toX: x, toY: y }
        });
      } else if (clickedPiece && clickedPiece.side === currentSide) {
        // 切换选中己方棋子
        dispatch({ type: ACTIONS.SELECT_PIECE, payload: { x, y } });
      } else {
        // 取消选中
        dispatch({ type: ACTIONS.DESELECT });
      }
    }
  }, [board, currentSide, selected, validMoves, gameStatus]);

  const handleReset = useCallback(() => {
    dispatch({ type: ACTIONS.RESET_GAME });
  }, []);

  return (
    <div className="app">
      <div className="app-layout">
        {/* 左侧信息面板 */}
        <aside className="left-panel">
          <GameInfo
            currentSide={currentSide}
            gameStatus={gameStatus}
            winner={winner}
            message={message}
            onReset={handleReset}
            moveHistory={moveHistory}
          />
        </aside>

        {/* 中央棋盘 */}
        <main className="board-area">
          {/* 黑方标签 */}
          <div className="player-label black">
            <div className={`player-badge ${gameStatus === 'playing' && currentSide === 'black' ? 'active' : ''}`}>
              ♟ 黑方
            </div>
          </div>

          <Board
            board={board}
            currentSide={currentSide}
            selected={selected}
            validMoves={validMoves}
            onCellClick={handleCellClick}
          />

          {/* 红方标签 */}
          <div className="player-label red">
            <div className={`player-badge ${gameStatus === 'playing' && currentSide === 'red' ? 'active' : ''}`}>
              ♟ 红方
            </div>
          </div>
        </main>

        {/* 右侧空白/补充区域 */}
        <aside className="right-panel">
          <div className="coord-guide">
            <h3>坐标说明</h3>
            <p>横轴 X：1-9（左→右）</p>
            <p>纵轴 Y：1-10（下→上）</p>
            <p>红方：Y=1-5（下半区）</p>
            <p>黑方：Y=6-10（上半区）</p>
          </div>
          <div className="coord-guide" style={{marginTop:'16px'}}>
            <h3>盲棋规则</h3>
            <p>翻牌前按初始位置行走</p>
            <p>移动后自动揭示身份</p>
            <p>翻牌后按真实规则行走</p>
          </div>
        </aside>
      </div>

      {/* 游戏结束遮罩 */}
      {gameStatus === 'over' && (
        <div className="game-over-overlay">
          <div className="game-over-modal">
            <div className={`game-over-title ${winner}`}>
              {winner === 'red' ? '红方' : '黑方'}获胜！
            </div>
            <p>对方的将/帅已被擒获</p>
            <button className="btn-reset-modal" onClick={handleReset}>
              再来一局
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
