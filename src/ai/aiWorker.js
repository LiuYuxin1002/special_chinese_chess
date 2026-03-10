/**
 * AI Web Worker
 * 在独立线程中运行 Minimax 搜索，避免阻塞主线程 UI
 *
 * 通信协议：
 * 主线程 -> Worker: { boardEntries: Array<[key, piece]> }
 * Worker -> 主线程: { move: { fromX, fromY, toX, toY } | null }
 */

import { getBestMove } from './aiEngine.js';

self.onmessage = function (e) {
  const { boardEntries } = e.data;

  // 将数组还原为 Map
  const board = new Map(boardEntries);

  // 计算最优走法
  const bestMove = getBestMove(board);

  // 返回结果给主线程
  self.postMessage({ move: bestMove });
};
