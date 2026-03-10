/**
 * GameInfo 游戏信息面板
 * 显示当前行动方、游戏状态、提示信息
 * 支持 AI 思考中状态显示
 */

import React from 'react';

export default function GameInfo({ currentSide, gameStatus, winner, message, onReset, moveHistory, isAiThinking }) {
  const isRedTurn = currentSide === 'red';
  const sideClass = isRedTurn ? 'side-red' : 'side-black';

  return (
    <div className="game-info">
      {/* 游戏标题 */}
      <div className="game-title">
        <h1>象棋·军棋</h1>
        <p className="game-subtitle">人机对战</p>
      </div>

      {/* 当前状态 */}
      <div className="status-panel">
        {gameStatus === 'playing' ? (
          <>
            {isAiThinking ? (
              <div className="current-side side-black ai-thinking-row">
                <span className="side-indicator" />
                <span>电脑思考中</span>
                <span className="dot-anim-inline">
                  <span className="dot">.</span>
                  <span className="dot">.</span>
                  <span className="dot">.</span>
                </span>
              </div>
            ) : (
              <div className={`current-side ${sideClass}`}>
                <span className="side-indicator" />
                <span>{isRedTurn ? '👤 你的回合' : '🤖 电脑回合'}</span>
              </div>
            )}
            <div className="message">{message}</div>
          </>
        ) : (
          <div className="game-over">
            <div className={`winner-text ${winner === 'red' ? 'side-red' : 'side-black'}`}>
              {winner === 'red' ? '你赢了！' : '电脑获胜'}
            </div>
            <div className="message">{message}</div>
          </div>
        )}
      </div>

      {/* 规则说明 */}
      <div className="rules-panel">
        <h3>玩法说明</h3>
        <div className="rules-list">
          <div className="rule-item">
            <span className="rule-icon">👤</span>
            <span>你执红方，电脑执黑方</span>
          </div>
          <div className="rule-item">
            <span className="rule-icon">🎭</span>
            <span>棋子背面朝上，移动后翻面</span>
          </div>
          <div className="rule-item">
            <span className="rule-icon">🔍</span>
            <span>盲棋按初始位置规则行走</span>
          </div>
          <div className="rule-item">
            <span className="rule-icon">⚔️</span>
            <span>擒获对方将/帅即获胜</span>
          </div>
        </div>
      </div>

      {/* 棋子图例 */}
      <div className="legend-panel">
        <h3>棋子对照</h3>
        <div className="legend-grid">
          <div className="legend-item">
            <span className="piece-demo red">帅</span>
            <span>帅/将</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">仕</span>
            <span>仕/士</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">相</span>
            <span>相/象</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">车</span>
            <span>车</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">马</span>
            <span>马</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">炮</span>
            <span>炮</span>
          </div>
          <div className="legend-item">
            <span className="piece-demo red">兵</span>
            <span>兵/卒</span>
          </div>
        </div>
      </div>

      {/* 操作按钮 */}
      <button className="btn-reset" onClick={onReset} disabled={isAiThinking}>
        重新开局
      </button>

      {/* 最近移动记录 */}
      {moveHistory.length > 0 && (
        <div className="history-panel">
          <h3>最近记录</h3>
          <div className="history-list">
            {moveHistory.slice(-6).reverse().map((entry, idx) => {
              const sideLabel = entry.side === 'red' ? '我' : '机';
              const redNames  = { king:'帅', guard:'仕', bishop:'相', rook:'车', knight:'马', cannon:'炮', pawn:'兵' };
              const blackNames = { king:'将', guard:'士', bishop:'象', rook:'车', knight:'马', cannon:'炮', pawn:'卒' };
              const nameMap   = entry.piece.side === 'red' ? redNames : blackNames;
              const pieceName = entry.piece.revealed ? (nameMap[entry.piece.type] || '?') : '暗棋';
              const captureMap = entry.captured?.side === 'red' ? redNames : blackNames;
              const captured  = entry.captured
                ? `吃${captureMap[entry.captured.type] || '?'}`
                : '';
              return (
                <div key={idx} className={`history-item ${entry.side}`}>
                  <span className={`h-side ${entry.side}`}>{sideLabel}</span>
                  <span>{pieceName}({entry.from[0]},{entry.from[1]})→({entry.to[0]},{entry.to[1]})</span>
                  {captured && <span className="captured">{captured}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
