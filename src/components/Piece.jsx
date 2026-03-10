/**
 * Piece 棋子组件
 * 负责渲染单个棋子（正面或背面）
 * 使用 SVG 进行绘制
 */

import React from 'react';
import { PIECE_NAMES } from '../utils/constants.js';

const PIECE_COLORS = {
  red: {
    outer: '#c0392b',
    inner: '#e74c3c',
    text: '#fff',
    border: '#8B0000',
    shadow: 'rgba(139,0,0,0.6)',
  },
  black: {
    outer: '#1a1a2e',
    inner: '#16213e',
    text: '#f0c040',
    border: '#0a0a15',
    shadow: 'rgba(0,0,0,0.7)',
  },
};

/**
 * 棋子 SVG 组件
 * @param {Object} props
 * @param {Object} props.piece - 棋子对象 {type, side, revealed}
 * @param {boolean} props.isSelected - 是否被选中
 * @param {boolean} props.isValidTarget - 是否是合法移动目标
 * @param {number} props.size - 棋子尺寸（像素）
 */
export default function Piece({ piece, isSelected, isValidTarget, size = 46 }) {
  if (!piece) {
    // 渲染合法目标指示器
    if (isValidTarget) {
      return (
        <svg width={size} height={size} viewBox="0 0 46 46">
          <circle
            cx="23" cy="23" r="8"
            fill="rgba(255, 220, 50, 0.7)"
            stroke="rgba(255, 180, 0, 0.9)"
            strokeWidth="2"
          />
        </svg>
      );
    }
    return null;
  }

  const { type, side, revealed } = piece;

  if (!revealed) {
    // 背面（盲棋）
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 46 46"
        className={`piece piece-blind ${isSelected ? 'selected' : ''}`}
      >
        {/* 外圆 */}
        <circle cx="23" cy="23" r="20" fill="#8B4513" stroke="#5C2D0A" strokeWidth="2" />
        {/* 内圆 */}
        <circle cx="23" cy="23" r="16" fill="#A0522D" stroke="#6B3512" strokeWidth="1.5" />
        {/* 阴影效果 */}
        <circle cx="23" cy="23" r="14" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
        {/* 问号图案 */}
        <text
          x="23" y="29"
          textAnchor="middle"
          fontSize="18"
          fontWeight="bold"
          fill="#F5DEB3"
          fontFamily="serif"
        >
          ?
        </text>
        {/* 选中光晕 */}
        {isSelected && (
          <circle cx="23" cy="23" r="21" fill="none" stroke="#FFD700" strokeWidth="3" opacity="0.9" />
        )}
      </svg>
    );
  }

  // 正面（明棋）
  const colors = PIECE_COLORS[side] || PIECE_COLORS.red;
  const name = PIECE_NAMES[side]?.[type] || type;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 46 46"
      className={`piece piece-revealed piece-${side} ${isSelected ? 'selected' : ''}`}
    >
      {/* 底部阴影 */}
      <ellipse cx="23" cy="42" rx="17" ry="3" fill={colors.shadow} opacity="0.4" />
      {/* 外圆 */}
      <circle cx="23" cy="22" r="20" fill={colors.border} />
      {/* 主体 */}
      <circle cx="23" cy="21" r="19" fill={colors.outer} />
      {/* 内圆装饰 */}
      <circle cx="23" cy="21" r="16" fill={colors.inner} />
      {/* 内圆边框 */}
      <circle cx="23" cy="21" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      {/* 高光 */}
      <ellipse cx="18" cy="14" rx="5" ry="3" fill="rgba(255,255,255,0.2)" />
      {/* 棋子名称 */}
      <text
        x="23" y="27"
        textAnchor="middle"
        fontSize="15"
        fontWeight="bold"
        fill={colors.text}
        fontFamily="'STKaiti', 'KaiTi', '楷体', serif"
        style={{ userSelect: 'none' }}
      >
        {name}
      </text>
      {/* 选中光晕 */}
      {isSelected && (
        <circle cx="23" cy="21" r="21" fill="none" stroke="#FFD700" strokeWidth="3" opacity="0.9" />
      )}
    </svg>
  );
}
