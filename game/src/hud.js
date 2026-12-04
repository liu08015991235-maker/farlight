// FARLIGHT — the heads-up display: the resource bar with its numbers,
// the discovery log panel, the context prompt, banners and the homeport
// shop. Everything here is drawn over the world, never under it.

import { FIELD, PALETTE, UPGRADES } from './config.js';
import { MODE_SURFACE } from './world.js';

function bar(ctx, x, y, w, h, ratio, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#fff';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h - 5);
}

export function drawHud(ctx, world) {
  const ship = world.ship;
  const modeLabel = world.mode === MODE_SURFACE
    ? `地表 · ${world.rover.planet?.def.name ?? ''}`
    : '星图飞行';
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARLIGHT', 16, 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(modeLabel, 16, 42);

  bar(ctx, 150, 12, 150, 16, ship.fuel / world.fuelMax,
    ship.fuel < 25 ? PALETTE.danger : '#ffb347', '燃料', `${Math.ceil(ship.fuel)} / ${world.fuelMax}`);
  bar(ctx, 150, 32, 150, 16, ship.hull / world.hullMax,
    ship.hull < 30 ? PALETTE.danger : '#7be495', '船体', `${Math.ceil(ship.hull)} / ${world.hullMax}`);
  bar(ctx, 316, 12, 110, 16, Math.min(1, world.data / 120), '#b678e8', '数据', `${world.data}`);
  bar(ctx, 316, 32, 110, 16, world.discoveries / 6, '#ffd76a', '发现', `${world.discoveries} / 6`);

  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`星历 D-${String(world.day).padStart(2, '0')}`, 448, 24);
  ctx.fillText(`分数 ${world.score}`, 448, 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(world.mode === MODE_SURFACE
    ? 'A / D 或方向键 驾驶漫游车 · 采集样本 · 抵达发现点 · E 返回飞船'
    : 'WASD/方向键 飞行 · 鼠标点航点 · E 互动 · L 日志 · P 暂停 · M 静音', FIELD.width - 16, 24);
  ctx.fillText('目标：发现星系边缘的远光异常体', FIELD.width - 16, 42);
  ctx.restore();

  drawLogPanel(ctx, world);
  drawPrompt(ctx, world);
  drawBanner(ctx, world);
  if (world.shopOpen) drawShop(ctx, world);
}

function drawLogPanel(ctx, world) {
  if (!world.logOpen) return;
  const width = 330;
  const x = FIELD.width - width - 14;
  const y = 64;
  const entries = world.log.slice(-6);
  const height = 34 + entries.length * 21 + 8;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('发现日志', x + 12, y + 21);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`共 ${world.log.length} 条 · L 开关`, x + width - 12, y + 21);
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  entries.forEach((entry, i) => {
    const lineY = y + 34 + i * 21 + 12;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`D-${String(entry.day).padStart(2, '0')}`, x + 12, lineY);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(truncate(ctx, entry.text, width - 66), x + 52, lineY);
  });
  ctx.restore();
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function drawPrompt(ctx, world) {
  const action = world.contextAction();
  if (!action) return;
  ctx.save();
  ctx.font = '600 14px system-ui, sans-serif';
  const text = action.label;
  const w = ctx.measureText(text).width + 28;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.height - 46;
  ctx.fillStyle = 'rgba(5, 8, 18, 0.78)';
  ctx.fillRect(x, y, w, 32);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 31);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, y + 21);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  ctx.save();
  ctx.font = '700 17px system-ui, sans-serif';
  const text = world.banner.text;
  const w = ctx.measureText(text).width + 36;
  const x = (FIELD.width - w) / 2;
  const y = 66;
  ctx.fillStyle = 'rgba(5, 8, 18, 0.78)';
  ctx.fillRect(x, y, w, 34);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 33);
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, y + 22);
  ctx.restore();
}

function drawShop(ctx, world) {
  const w = 460;
  const h = 34 + UPGRADES.length * 44 + 30;
  const x = (FIELD.width - w) / 2;
  const y = 150;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 18, 0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('母港 · 补给与升级', x + 18, y + 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`数据 ${world.data}`, x + w - 18, y + 26);
  UPGRADES.forEach((up, i) => {
    const rowY = y + 44 + i * 44;
    const owned = up.id !== 'fuel' && world.upgrades[up.id];
    const afford = up.cost === 0 || world.data >= up.cost || owned;
    ctx.fillStyle = afford ? PALETTE.text : PALETTE.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${up.key}] ${up.name}`, x + 18, rowY + 16);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(up.desc, x + 150, rowY + 16);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? PALETTE.good : afford ? PALETTE.gold : PALETTE.danger;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(owned ? '已安装' : up.cost === 0 ? '免费' : `${up.cost} 数据`, x + w - 18, rowY + 16);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('按 1-4 购买 · 按 E 或 Esc 关闭', FIELD.width / 2, y + h - 12);
  ctx.restore();
}
