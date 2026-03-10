/**
 * App 主应用组件
 * 整合棋盘、游戏信息、状态管理
 * 黑方由 AI 自动控制（Minimax + Alpha-Beta 剪枝）
 */

import React, { useReducer, useCallback, useEffect, useRef, useState } from 'react';
import Board from './components/Board.jsx';
import GameInfo from './components/GameInfo.jsx';
import { gameReducer, createInitialState, ACTIONS } from './hooks/useGameState.js';
import { getBestMove } from './ai/aiEngine.js';
import './styles/index.css';

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);
  const [isAiThinking, setIsAiThinking] = useState(false);

  const { board, currentSide, selected, validMoves, gameStatus, winner, message, moveHistory } = state;

  // 用 ref 跟踪是否有 AI 任务正在进行，防止重复触发
  const aiTimerRef = useRef(null);

  /**
   * AI 自动落子
   * 每当 currentSide === 'black' 且游戏进行中时触发
   */
  useEffect(() => {
    if (currentSide !== 'black' || gameStatus !== 'playing') return;

    // 防止重复触发
    if (aiTimerRef.current) return;

    setIsAiThinking(true);

    // 延迟 500ms 落子，给玩家视觉反馈时间
    aiTimerRef.current = setTimeout(() => {
      aiTimerRef.current = null;

      try {
        const bestMove = getBestMove(board);
        if (bestMove) {
          dispatch({
            type: ACTIONS.MOVE_PIECE,
            payload: {
              fromX: bestMove.fromX,
              fromY: bestMove.fromY,
              toX: bestMove.toX,
              toY: bestMove.toY,
            },
          });
        }
      } catch (err) {
        console.error('AI 计算出错:', err);
      }

      setIsAiThinking(false);
    }, 500);

    return () => {
      if (aiTimerRef.current) {
        clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [currentSide, gameStatus, board]);

  // 游戏重置时清理 AI 定时器
  const handleReset = useCallback(() => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setIsAiThinking(false);
    dispatch({ type: ACTIONS.RESET_GAME });
  }, []);

  /**
   * 处理棋盘格子点击（仅红方可操作）
   */
  const handleCellClick = useCallback((x, y) => {
    // 游戏结束或 AI 回合时不响应
    if (gameStatus !== 'playing') return;
    if (currentSide === 'black' || isAiThinking) return;

    const key = `${x},${y}`;
    const clickedPiece = board.get(key);

    if (!selected) {
      if (clickedPiece && clickedPiece.side === currentSide) {
        dispatch({ type: ACTIONS.SELECT_PIECE, payload: { x, y } });
      }
    } else {
      const [sx, sy] = selected;
      const isValidTarget = validMoves.some(([vx, vy]) => vx === x && vy === y);

      if (isValidTarget) {
        dispatch({
          type: ACTIONS.MOVE_PIECE,
          payload: { fromX: sx, fromY: sy, toX: x, toY: y }
        });
      } else if (clickedPiece && clickedPiece.side === currentSide) {
        dispatch({ type: ACTIONS.SELECT_PIECE, payload: { x, y } });
      } else {
        dispatch({ type: ACTIONS.DESELECT });
      }
    }
  }, [board, currentSide, selected, validMoves, gameStatus, isAiThinking]);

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
            isAiThinking={isAiThinking}
          />
        </aside>

        {/* 中央棋盘 */}
        <main className="board-area">
          {/* 黑方标签（AI） */}
          <div className="player-label black">
            <div className={`player-badge ${gameStatus === 'playing' && currentSide === 'black' ? 'active' : ''}`}>
              {isAiThinking
                ? <span className="thinking-dots">电脑思考中<span className="dot-anim">...</span></span>
                : '🤖 电脑（黑方）'}
            </div>
          </div>

          <Board
            board={board}
            currentSide={currentSide}
            selected={selected}
            validMoves={validMoves}
            onCellClick={handleCellClick}
            disabled={currentSide === 'black' || isAiThinking}
          />

          {/* 红方标签（玩家） */}
          <div className="player-label red">
            <div className={`player-badge ${gameStatus === 'playing' && currentSide === 'red' ? 'active' : ''}`}>
              👤 玩家（红方）
            </div>
          </div>
        </main>

        {/* 右侧说明区域 */}
        <aside className="right-panel">
          <div className="coord-guide">
            <h3>对战说明</h3>
            <p>你执红方，先手</p>
            <p>电脑执黑方，自动应对</p>
            <p>擒获对方将/帅获胜</p>
          </div>
          <div className="coord-guide" style={{marginTop:'16px'}}>
            <h3>盲棋规则</h3>
            <p>翻牌前按初始位置行走</p>
            <p>移动后自动揭示身份</p>
            <p>翻牌后按真实规则行走</p>
          </div>
          <div className="coord-guide ai-info" style={{marginTop:'16px'}}>
            <h3>AI 说明</h3>
            <p>Minimax 算法</p>
            <p>Alpha-Beta 剪枝</p>
            <p>搜索深度：3 层</p>
          </div>
        </aside>
      </div>

      {/* 游戏结束遮罩 */}
      {gameStatus === 'over' && (
        <div className="game-over-overlay">
          <div className="game-over-modal">
            <div className={`game-over-title ${winner}`}>
              {winner === 'red' ? '你赢了！' : '电脑获胜'}
            </div>
            <p>{winner === 'red' ? '恭喜你擒获了电脑的将！' : '电脑擒获了你的帅，再接再厉！'}</p>
            <button className="btn-reset-modal" onClick={handleReset}>
              再来一局
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
