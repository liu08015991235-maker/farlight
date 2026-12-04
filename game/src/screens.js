// FARLIGHT — the full-screen overlays: title, pause, game over and the
// win screen with the complete discovery log and the final score.

import { FIELD, PALETTE } from './config.js';

function dim(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(3, 5, 12, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function centred(ctx, y, text, font, colour) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, y);
}

export function drawTitle(ctx, world) {
  dim(ctx, 0.35);
  // A big glowing title over the live star chart behind it.
  ctx.save();
  ctx.shadowColor = '#ffd76a';
  ctx.shadowBlur = 34;
  centred(ctx, 210, 'FARLIGHT', '700 92px system-ui, sans-serif', '#fff3c4');
  ctx.restore();
  centred(ctx, 258, '远 光 · 太 空 探 索', '600 22px system-ui, sans-serif', PALETTE.gold);
  centred(ctx, 300, '驾驶飞船穿越远光星系，扫描六颗行星，着陆采集样本，', '15px system-ui, sans-serif', PALETTE.text);
  centred(ctx, 324, '在发现日志里写下每一次发现——然后抵达星系边缘的异常体。', '15px system-ui, sans-serif', PALETTE.text);

  centred(ctx, 392, 'WASD / 方向键：推力飞行　·　鼠标点击：设导航航点', '14px system-ui, sans-serif', PALETTE.muted);
  centred(ctx, 418, 'E：扫描 / 着陆 / 停靠母港　·　地表：A / D 驾驶漫游车', '14px system-ui, sans-serif', PALETTE.muted);
  centred(ctx, 444, 'L：发现日志　·　P：暂停　·　M：静音', '14px system-ui, sans-serif', PALETTE.muted);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  centred(ctx, 512, '按 空格 或 点击 开始', '700 20px system-ui, sans-serif', '#ffffff');
  ctx.globalAlpha = 1;
  if (world.bestScore > 0) {
    centred(ctx, 556, `最佳分数 ${world.bestScore}`, '13px system-ui, sans-serif', PALETTE.muted);
  }
  centred(ctx, 676, '原创游戏 · 音效由 WebAudio 全合成 · 无外部资源', '12px system-ui, sans-serif', 'rgba(147,163,192,0.7)');
}

export function drawPaused(ctx) {
  dim(ctx, 0.6);
  centred(ctx, 330, '已暂停', '700 48px system-ui, sans-serif', PALETTE.text);
  centred(ctx, 380, '按 P 或 空格 继续', '16px system-ui, sans-serif', PALETTE.muted);
}

export function drawOver(ctx, world) {
  dim(ctx, 0.66);
  centred(ctx, 250, '任务结束', '700 56px system-ui, sans-serif', PALETTE.danger);
  centred(ctx, 300, world.endReason, '17px system-ui, sans-serif', PALETTE.text);
  centred(ctx, 350, `发现 ${world.discoveries} / 6　·　分数 ${world.endScore}`, '16px system-ui, sans-serif', PALETTE.muted);
  if (world.bestScore > 0) centred(ctx, 382, `最佳分数 ${world.bestScore}`, '14px system-ui, sans-serif', PALETTE.muted);
  centred(ctx, 452, '按 空格 或 点击 再飞一次', '700 19px system-ui, sans-serif', '#ffffff');
}

export function drawWin(ctx, world) {
  dim(ctx, 0.55);
  centred(ctx, 116, '远光已被发现', '700 52px system-ui, sans-serif', PALETTE.gold);
  centred(ctx, 156, '你抵达了星系的边缘，写完了这份发现日志。', '16px system-ui, sans-serif', PALETTE.text);
  centred(ctx, 196, `最终分数 ${world.endScore}　·　发现 ${world.discoveries} / 6　·　星历 D-${String(world.day).padStart(2, '0')}`, '16px system-ui, sans-serif', PALETTE.text);

  // The complete discovery log, the record of the whole flight.
  const panelW = 640;
  const panelX = (FIELD.width - panelW) / 2;
  const panelY = 226;
  const lines = world.log.slice(-12);
  const panelH = 40 + lines.length * 22 + 12;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'left';
  ctx.fillText('发现日志 · 完整记录', panelX + 14, panelY + 25);
  ctx.font = '13px system-ui, sans-serif';
  lines.forEach((entry, i) => {
    const y = panelY + 40 + i * 22 + 10;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`D-${String(entry.day).padStart(2, '0')}`, panelX + 14, y);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(entry.text, panelX + 58, y);
  });

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  centred(ctx, panelY + panelH + 46, '按 空格 或 点击 再飞一次', '700 19px system-ui, sans-serif', '#ffffff');
  ctx.globalAlpha = 1;
}
