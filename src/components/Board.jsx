/**
 * Board 棋盘组件
 * 使用 SVG 绘制标准中国象棋棋盘
 * 处理棋子点击、拖放交互
 */

import React, { useState, useRef, useCallback } from 'react';
import Piece from './Piece.jsx';

// 棋盘格子配置
const CELL_SIZE = 60;       // 格子尺寸
const BOARD_PADDING = 40;    // 棋盘边距
const PIECE_RADIUS = 23;     // 棋子半径（SVG视图中）
const PIECE_SIZE = 46;       // 棋子SVG大小

// 棋盘总尺寸
const BOARD_WIDTH = CELL_SIZE * 8 + BOARD_PADDING * 2;   // 8格 * 60 + 边距*2
const BOARD_HEIGHT = CELL_SIZE * 9 + BOARD_PADDING * 2;  // 9格 * 60 + 边距*2

/**
 * 将棋盘逻辑坐标转换为SVG像素坐标
 * x: 1-9 -> 左到右
 * y: 1-10 -> 下到上（SVG y轴需要翻转）
 */
function boardToSvg(x, y) {
  const svgX = BOARD_PADDING + (x - 1) * CELL_SIZE;
  const svgY = BOARD_PADDING + (10 - y) * CELL_SIZE;
  return { svgX, svgY };
}

/**
 * 将SVG像素坐标转换为棋盘逻辑坐标
 */
function svgToBoard(svgX, svgY) {
  const x = Math.round((svgX - BOARD_PADDING) / CELL_SIZE) + 1;
  const y = 10 - Math.round((svgY - BOARD_PADDING) / CELL_SIZE);
  return { x, y };
}

/**
 * 绘制棋盘网格线
 */
function BoardGrid() {
  const lines = [];

  // 横线（10条）
  for (let row = 0; row < 10; row++) {
    const y = BOARD_PADDING + row * CELL_SIZE;
    lines.push(
      <line
        key={`h${row}`}
        x1={BOARD_PADDING} y1={y}
        x2={BOARD_PADDING + 8 * CELL_SIZE} y2={y}
        stroke="#8B6914" strokeWidth="1.2"
      />
    );
  }

  // 竖线（9条），楚河汉界断开
  for (let col = 0; col < 9; col++) {
    const x = BOARD_PADDING + col * CELL_SIZE;
    if (col === 0 || col === 8) {
      // 边线贯通
      lines.push(
        <line
          key={`v${col}`}
          x1={x} y1={BOARD_PADDING}
          x2={x} y2={BOARD_PADDING + 9 * CELL_SIZE}
          stroke="#8B6914" strokeWidth="1.2"
        />
      );
    } else {
      // 内线在楚河汉界断开
      lines.push(
        <line
          key={`v${col}a`}
          x1={x} y1={BOARD_PADDING}
          x2={x} y2={BOARD_PADDING + 4 * CELL_SIZE}
          stroke="#8B6914" strokeWidth="1.2"
        />,
        <line
          key={`v${col}b`}
          x1={x} y1={BOARD_PADDING + 5 * CELL_SIZE}
          x2={x} y2={BOARD_PADDING + 9 * CELL_SIZE}
          stroke="#8B6914" strokeWidth="1.2"
        />
      );
    }
  }

  // 宫格斜线 - 红方（y=1-3，x=4-6）
  // SVG中y=1对应row=9，y=3对应row=7，x=4对应col=3，x=6对应col=5
  const redPalaceTop = BOARD_PADDING + 7 * CELL_SIZE;
  const redPalaceBottom = BOARD_PADDING + 9 * CELL_SIZE;
  const palaceLeft = BOARD_PADDING + 3 * CELL_SIZE;
  const palaceRight = BOARD_PADDING + 5 * CELL_SIZE;
  lines.push(
    <line key="rp1" x1={palaceLeft} y1={redPalaceTop} x2={palaceRight} y2={redPalaceBottom} stroke="#8B6914" strokeWidth="1.2" />,
    <line key="rp2" x1={palaceRight} y1={redPalaceTop} x2={palaceLeft} y2={redPalaceBottom} stroke="#8B6914" strokeWidth="1.2" />
  );

  // 宫格斜线 - 黑方（y=8-10，x=4-6）
  const blackPalaceTop = BOARD_PADDING + 0 * CELL_SIZE;
  const blackPalaceBottom = BOARD_PADDING + 2 * CELL_SIZE;
  lines.push(
    <line key="bp1" x1={palaceLeft} y1={blackPalaceTop} x2={palaceRight} y2={blackPalaceBottom} stroke="#8B6914" strokeWidth="1.2" />,
    <line key="bp2" x1={palaceRight} y1={blackPalaceTop} x2={palaceLeft} y2={blackPalaceBottom} stroke="#8B6914" strokeWidth="1.2" />
  );

  return <g>{lines}</g>;
}

/**
 * 楚河汉界文字
 */
function RiverText() {
  const riverY = BOARD_PADDING + 4.5 * CELL_SIZE;
  return (
    <g>
      <text
        x={BOARD_PADDING + 1.5 * CELL_SIZE}
        y={riverY + 6}
        textAnchor="middle"
        fontSize="18"
        fill="#7a5c1a"
        fontFamily="'STKaiti', 'KaiTi', '楷体', serif"
        fontWeight="bold"
        letterSpacing="8"
      >
        楚　河
      </text>
      <text
        x={BOARD_PADDING + 6.5 * CELL_SIZE}
        y={riverY + 6}
        textAnchor="middle"
        fontSize="18"
        fill="#7a5c1a"
        fontFamily="'STKaiti', 'KaiTi', '楷体', serif"
        fontWeight="bold"
        letterSpacing="8"
      >
        汉　界
      </text>
    </g>
  );
}

/**
 * 兵/卒位置标记（十字花）
 */
function PositionMarkers() {
  const markers = [];

  // 炮位标记（红方y=3: x=2,8；黑方y=8: x=2,8）
  const cannonPositions = [[2,3],[8,3],[2,8],[8,8]];
  // 兵位标记（红方y=4: x=1,3,5,7,9；黑方y=7: x=1,3,5,7,9）
  const pawnPositions = [[1,4],[3,4],[5,4],[7,4],[9,4],[1,7],[3,7],[5,7],[7,7],[9,7]];

  const allMarkers = [...cannonPositions, ...pawnPositions];

  allMarkers.forEach(([bx, by], idx) => {
    const { svgX, svgY } = boardToSvg(bx, by);
    const size = 5;
    const gap = 3;
    const isEdgeLeft = bx === 1;
    const isEdgeRight = bx === 9;

    markers.push(
      <g key={idx} stroke="#8B6914" strokeWidth="1.2" fill="none">
        {/* 上下两侧的T形标记 */}
        {!isEdgeLeft && (
          <>
            <line x1={svgX - size - gap} y1={svgY - gap} x2={svgX - gap} y2={svgY - gap} />
            <line x1={svgX - size - gap} y1={svgY - gap} x2={svgX - size - gap} y2={svgY - size - gap} />
            <line x1={svgX - size - gap} y1={svgY + gap} x2={svgX - gap} y2={svgY + gap} />
            <line x1={svgX - size - gap} y1={svgY + gap} x2={svgX - size - gap} y2={svgY + size + gap} />
          </>
        )}
        {!isEdgeRight && (
          <>
            <line x1={svgX + gap} y1={svgY - gap} x2={svgX + size + gap} y2={svgY - gap} />
            <line x1={svgX + size + gap} y1={svgY - gap} x2={svgX + size + gap} y2={svgY - size - gap} />
            <line x1={svgX + gap} y1={svgY + gap} x2={svgX + size + gap} y2={svgY + gap} />
            <line x1={svgX + size + gap} y1={svgY + gap} x2={svgX + size + gap} y2={svgY + size + gap} />
          </>
        )}
      </g>
    );
  });

  return <g>{markers}</g>;
}

/**
 * 棋盘主组件
 */
export default function Board({ board, currentSide, selected, validMoves, onCellClick }) {
  const svgRef = useRef(null);
  const [dragInfo, setDragInfo] = useState(null);  // { piece, fromX, fromY, svgX, svgY }

  // 将 validMoves 转为 Set 方便查询
  const validMovesSet = new Set(validMoves.map(([x, y]) => `${x},${y}`));

  /**
   * 从SVG鼠标事件中获取棋盘坐标
   */
  const getSvgCoords = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const scaleX = BOARD_WIDTH / rect.width;
    const scaleY = BOARD_HEIGHT / rect.height;
    const svgX = (e.clientX - rect.left) * scaleX;
    const svgY = (e.clientY - rect.top) * scaleY;
    return { svgX, svgY };
  }, []);

  /**
   * 处理SVG点击事件
   */
  const handleSvgClick = useCallback((e) => {
    const coords = getSvgCoords(e);
    if (!coords) return;
    const { x, y } = svgToBoard(coords.svgX, coords.svgY);
    if (x >= 1 && x <= 9 && y >= 1 && y <= 10) {
      onCellClick(x, y);
    }
  }, [getSvgCoords, onCellClick]);

  /**
   * 处理拖拽开始
   */
  const handleMouseDown = useCallback((e, bx, by) => {
    if (e.button !== 0) return;
    const piece = board.get(`${bx},${by}`);
    if (!piece || piece.side !== currentSide) return;
    e.preventDefault();
    const coords = getSvgCoords(e);
    if (!coords) return;
    setDragInfo({ piece, fromX: bx, fromY: by, svgX: coords.svgX, svgY: coords.svgY });
    onCellClick(bx, by);  // 触发选中
  }, [board, currentSide, getSvgCoords, onCellClick]);

  /**
   * 处理拖拽移动
   */
  const handleMouseMove = useCallback((e) => {
    if (!dragInfo) return;
    const coords = getSvgCoords(e);
    if (!coords) return;
    setDragInfo(prev => prev ? { ...prev, svgX: coords.svgX, svgY: coords.svgY } : null);
  }, [dragInfo, getSvgCoords]);

  /**
   * 处理拖拽结束
   */
  const handleMouseUp = useCallback((e) => {
    if (!dragInfo) return;
    const coords = getSvgCoords(e);
    if (coords) {
      const { x, y } = svgToBoard(coords.svgX, coords.svgY);
      if (x >= 1 && x <= 9 && y >= 1 && y <= 10) {
        if (x !== dragInfo.fromX || y !== dragInfo.fromY) {
          onCellClick(x, y);  // 触发目标格点击
        }
      }
    }
    setDragInfo(null);
  }, [dragInfo, getSvgCoords, onCellClick]);

  // 渲染所有棋子
  const pieceElements = [];
  board.forEach((piece, key) => {
    const [bx, by] = key.split(',').map(Number);
    const { svgX, svgY } = boardToSvg(bx, by);
    const isSelected = selected && selected[0] === bx && selected[1] === by;
    const isDragging = dragInfo && dragInfo.fromX === bx && dragInfo.fromY === by;

    if (!isDragging) {
      pieceElements.push(
        <g
          key={`piece-${key}`}
          transform={`translate(${svgX - PIECE_SIZE/2}, ${svgY - PIECE_SIZE/2})`}
          style={{ cursor: piece.side === currentSide ? 'pointer' : 'default' }}
          onMouseDown={(e) => handleMouseDown(e, bx, by)}
        >
          <Piece
            piece={piece}
            isSelected={isSelected}
            size={PIECE_SIZE}
          />
        </g>
      );
    }
  });

  // 渲染合法移动目标高亮
  const targetHighlights = [];
  validMoves.forEach(([tx, ty]) => {
    const { svgX, svgY } = boardToSvg(tx, ty);
    const targetPiece = board.get(`${tx},${ty}`);
    if (targetPiece) {
      // 可吃目标：红色圆环
      targetHighlights.push(
        <circle
          key={`target-${tx}-${ty}`}
          cx={svgX} cy={svgY} r={PIECE_SIZE/2 + 2}
          fill="none"
          stroke="rgba(255, 80, 80, 0.8)"
          strokeWidth="3"
        />
      );
    } else {
      // 可移动目标：黄色点
      targetHighlights.push(
        <circle
          key={`target-${tx}-${ty}`}
          cx={svgX} cy={svgY} r={8}
          fill="rgba(255, 220, 50, 0.75)"
          stroke="rgba(200, 160, 0, 0.9)"
          strokeWidth="2"
        />
      );
    }
  });

  // 渲染被选中棋子的高亮背景
  const selectedHighlight = selected ? (() => {
    const { svgX, svgY } = boardToSvg(selected[0], selected[1]);
    return (
      <circle
        cx={svgX} cy={svgY} r={PIECE_SIZE/2 + 4}
        fill="rgba(255, 215, 0, 0.3)"
        stroke="rgba(255, 215, 0, 0.6)"
        strokeWidth="2"
      />
    );
  })() : null;

  return (
    <div className="board-container">
      <svg
        ref={svgRef}
        width={BOARD_WIDTH}
        height={BOARD_HEIGHT}
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        onClick={handleSvgClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ display: 'block', touchAction: 'none' }}
      >
        {/* 棋盘背景 */}
        <rect
          x="0" y="0"
          width={BOARD_WIDTH} height={BOARD_HEIGHT}
          fill="#F5DEB3"
          rx="4"
        />
        {/* 棋盘纹理 */}
        <rect
          x={BOARD_PADDING - 8} y={BOARD_PADDING - 8}
          width={8 * CELL_SIZE + 16} height={9 * CELL_SIZE + 16}
          fill="none"
          stroke="#8B6914" strokeWidth="2"
          rx="2"
        />

        {/* 网格线 */}
        <BoardGrid />

        {/* 位置标记 */}
        <PositionMarkers />

        {/* 楚河汉界 */}
        <RiverText />

        {/* 选中高亮 */}
        {selectedHighlight}

        {/* 合法目标高亮 */}
        {targetHighlights}

        {/* 棋子 */}
        {pieceElements}

        {/* 拖拽中的棋子 */}
        {dragInfo && (
          <g transform={`translate(${dragInfo.svgX - PIECE_SIZE/2}, ${dragInfo.svgY - PIECE_SIZE/2})`}
             style={{ pointerEvents: 'none', opacity: 0.85 }}>
            <Piece piece={dragInfo.piece} isSelected={true} size={PIECE_SIZE} />
          </g>
        )}
      </svg>
    </div>
  );
}
