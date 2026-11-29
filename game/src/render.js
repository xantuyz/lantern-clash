// LANTERN CLASH — every pixel: the lantern-lit pier, the two fighters drawn
// procedurally (no image files), the HUD, hit sparks, damage numbers and
// banners. The stage stays dim and low-contrast on purpose so the bright,
// thick-outlined fighters are always the focus.

import {
  ARENA_LEFT,
  ARENA_RIGHT,
  COLOURS,
  GROUND_Y,
  MAX_HP,
  METER_MAX,
  ROUNDS_TO_WIN,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { roundBannerText, ROUND_PHASE_END, ROUND_PHASE_KO } from './round.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_VERSUS = 'versus';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_MATCH_END = 'matchEnd';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function outlineText(ctx, text, x, y, font, fill, stroke, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /** The night pier: sky, moon, rooftops, swaying lanterns, wooden deck, mist. */
  function drawStage(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, COLOURS.skyTop);
    sky.addColorStop(0.55, COLOURS.skyMid);
    sky.addColorStop(1, COLOURS.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 4);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const star of state.stars) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 0.7 + star.phase);
      ctx.fillRect(star.x, star.y, 2, 2);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = COLOURS.moon;
    ctx.beginPath();
    ctx.arc(1060, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.skyMid;
    ctx.beginPath();
    ctx.arc(1044, 100, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#120b26';
    for (const roof of state.rooftops) {
      ctx.beginPath();
      ctx.moveTo(roof.x, GROUND_Y);
      ctx.lineTo(roof.x + roof.w / 2, GROUND_Y - roof.h);
      ctx.lineTo(roof.x + roof.w, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(roof.x + roof.w / 2 - 3, GROUND_Y - roof.h - 26, 6, 26);
    }

    for (const lantern of state.lanterns) {
      const sway = Math.sin(state.time * lantern.speed + lantern.phase) * 7;
      const topX = lantern.x + sway * 0.3;
      const x = lantern.x + sway;
      ctx.strokeStyle = 'rgba(20,10,30,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topX, lantern.y - 46);
      ctx.lineTo(x, lantern.y - 14);
      ctx.stroke();
      const glow = ctx.createRadialGradient(x, lantern.y, 4, x, lantern.y, 42);
      glow.addColorStop(0, 'rgba(255,170,60,0.55)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, lantern.y, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lantern.lit ? '#ffb347' : '#c96a2e';
      ctx.beginPath();
      ctx.ellipse(x, lantern.y, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a2f10';
      ctx.fillRect(x - 13, lantern.y - 3, 26, 3);
      ctx.fillRect(x - 13, lantern.y + 8, 26, 2);
    }

    for (let i = 0; i < 9; i += 1) {
      const y = GROUND_Y + 8 + i * 14;
      ctx.fillStyle = i % 2 === 0 ? COLOURS.pierLight : COLOURS.pierDark;
      ctx.fillRect(0, y, VIEW_WIDTH, 12);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = 40; x < VIEW_WIDTH; x += 130) ctx.fillRect(x, y, 2, 12);
    }
    ctx.fillStyle = COLOURS.pierEdge;
    ctx.fillRect(0, GROUND_Y - 4, VIEW_WIDTH, 6);

    ctx.fillStyle = 'rgba(180,200,255,0.06)';
    for (let i = 0; i < 4; i += 1) {
      const mx = ((state.time * 12 + i * 340) % 1500) - 110;
      ctx.beginPath();
      ctx.ellipse(mx, GROUND_Y + 46 + i * 12, 150, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(245,233,200,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ARENA_LEFT, GROUND_Y + 2);
    ctx.lineTo(ARENA_LEFT, GROUND_Y + 118);
    ctx.moveTo(ARENA_RIGHT, GROUND_Y + 2);
    ctx.lineTo(ARENA_RIGHT, GROUND_Y + 118);
    ctx.stroke();
  }

  function drawShadow(fighter) {
    const squash = fighter.onGround ? 1 : 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 8, fighter.def.width * 0.62 * squash, 9 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Koba, the Ember Smith: broad, hammer on his shoulder, apron, steel helm. */
  function drawKoba(f, time) {
    const bob = f.state === 'idle' ? Math.sin(time * 2.4) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.1 : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.rotate(lean);
    ctx.scale(f.facing, 1);
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * 0.94);
      ctx.translate(0, 26);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c0f08';
    const stepSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
    ctx.fillStyle = '#3a2415';
    rr(ctx, -26, -58, 20, 58, 6); ctx.fill(); ctx.stroke();
    rr(ctx, 6 + stepSwing, -58, 20, 58, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6b4423';
    rr(ctx, -38, -150, 76, 98, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(-38, -108, 76, 10);
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(-38, -118, 76, 8);
    ctx.fillStyle = f.def.skin;
    ctx.beginPath(); ctx.arc(4, -168, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.moveTo(-14, -156); ctx.lineTo(22, -156); ctx.lineTo(14, -138); ctx.lineTo(-6, -138); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d3d46';
    ctx.beginPath(); ctx.arc(4, -172, 24, Math.PI, 0); ctx.fill();
    ctx.fillRect(-20, -176, 48, 8);
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath(); ctx.arc(12, -168, 3, 0, Math.PI * 2); ctx.fill();

    const armAngle = hammerAngle(f);
    ctx.save();
    ctx.translate(18, -132);
    ctx.rotate(armAngle);
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -92); ctx.stroke();
    ctx.fillStyle = '#8a8f98';
    ctx.strokeStyle = '#1c0f08';
    ctx.lineWidth = 3;
    rr(ctx, -23, -120, 46, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8491d';
    ctx.fillRect(-23, -110, 46, 8);
    ctx.restore();

    if (f.state === 'attack' && f.moveName === 'heavy' && f.moveTime >= f.move.startup) {
      ctx.strokeStyle = 'rgba(255,150,50,0.55)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(10, -120, 110, 2.9, 6.0);
      ctx.stroke();
    }
    if (f.flash > 0) {
      ctx.globalAlpha = Math.min(0.55, f.flash / 6);
      ctx.fillStyle = '#ffffff';
      rr(ctx, -38, -192, 76, 192, 14); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function hammerAngle(f) {
    // The hammer rests on the shoulder (up-back), winds further back, then
    // sweeps overhead to forward-down. Angles are the handle's rotation
    // from straight up: negative tilts it back, positive swings it forward.
    if (f.state !== 'attack' || !f.move) return -0.9;
    const { move, moveTime } = f;
    if (moveTime < move.startup) {
      const t = moveTime / move.startup;
      return -0.9 - t * 0.8;
    }
    if (moveTime < move.startup + move.active) {
      const t = (moveTime - move.startup) / move.active;
      return -1.7 + t * 3.0;
    }
    const t = (moveTime - move.startup - move.active) / Math.max(1, move.recovery);
    return 1.3 - t * 2.2;
  }

  /** Sari, the Tide Dancer: slim, cyan, a sash that streams behind her. */
  function drawSari(f, time) {
    const bob = f.state === 'idle' ? Math.sin(time * 3.1 + 1) * 2 : 0;
    const lean = f.state === 'hit' ? -0.2 : 0;
    const spinning = f.state === 'attack' && f.moveName === 'heavy';
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.rotate(lean);
    ctx.scale(f.facing, 1);
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * 0.94);
      ctx.translate(0, 26);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#06222e';
    const flow = Math.sin(time * 2.2) * 8;
    ctx.strokeStyle = 'rgba(25,184,216,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-16, -128);
    ctx.quadraticCurveTo(-70, -118 + flow, -96 - flow, -96 + flow * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -104);
    ctx.quadraticCurveTo(-58, -84 + flow, -84, -62 + flow);
    ctx.stroke();

    const kicking = f.state === 'attack' && (f.moveName === 'light' || f.moveName === 'ranged');
    ctx.fillStyle = '#0b5f7a';
    if (kicking) {
      rr(ctx, 0, -52, 62, 12, 6); ctx.fill(); ctx.stroke();
      rr(ctx, -18, -58, 16, 58, 6); ctx.fill(); ctx.stroke();
    } else if (f.state === 'walk') {
      const s = Math.sin(f.walkPhase) * 12;
      rr(ctx, -20 + s, -58, 16, 58, 6); ctx.fill(); ctx.stroke();
      rr(ctx, 4 - s, -58, 16, 58, 6); ctx.fill(); ctx.stroke();
    } else {
      rr(ctx, -20, -58, 16, 58, 6); ctx.fill(); ctx.stroke();
      rr(ctx, 4, -58, 16, 58, 6); ctx.fill(); ctx.stroke();
    }

    ctx.fillStyle = '#19b8d8';
    ctx.beginPath();
    ctx.moveTo(-26, -58);
    ctx.lineTo(26, -58);
    ctx.lineTo(16, -132);
    ctx.lineTo(-16, -132);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfefff';
    ctx.beginPath();
    ctx.moveTo(-16, -132); ctx.lineTo(16, -132); ctx.lineTo(10, -112); ctx.lineTo(-10, -112);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = f.def.skin;
    ctx.beginPath(); ctx.arc(2, -152, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#12283a';
    ctx.beginPath(); ctx.arc(2, -156, 20, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -174, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#19b8d8';
    ctx.beginPath(); ctx.arc(2, -174, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#06222e';
    ctx.beginPath(); ctx.arc(10, -152, 2.5, 0, Math.PI * 2); ctx.fill();

    if (spinning) {
      ctx.strokeStyle = 'rgba(74,216,255,0.6)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, -110, 78, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (f.state === 'attack' && f.moveName === 'ranged' && f.moveTime >= f.move.startup) {
      ctx.strokeStyle = 'rgba(74,216,255,0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(10, -120);
      ctx.quadraticCurveTo(90, -150, 150, -110);
      ctx.stroke();
    }
    if (f.state === 'attack' && f.moveName === 'special') {
      ctx.strokeStyle = 'rgba(74,216,255,0.5)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-40 - i * 18, -120 + i * 22);
        ctx.lineTo(-90 - i * 18, -120 + i * 22);
        ctx.stroke();
      }
    }
    if (f.flash > 0) {
      ctx.globalAlpha = Math.min(0.55, f.flash / 6);
      ctx.fillStyle = '#ffffff';
      rr(ctx, -26, -176, 52, 176, 12); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawFighter(f, time) {
    drawShadow(f);
    if (f.def.id === 'koba') drawKoba(f, time);
    else drawSari(f, time);
    if (f.invulnerable > 0 && f.state === 'attack') {
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 20);
      ctx.strokeStyle = '#4ad8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - f.def.height / 2, f.def.width * 0.7, f.def.height / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** A hit spark: star burst plus a bright core at the point of contact. */
  function drawHitSpark(spark) {
    const t = spark.life / spark.maxLife;
    const size = spark.big ? 46 : 28;
    const x = spark.x;
    const y = spark.y;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.6);
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = spark.big ? 5 : 3;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const len = size * (0.6 + 0.4 * t);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * size * 0.25, y + Math.sin(angle) * size * 0.25);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.32 * t + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawProjectiles(state) {
    for (const p of state.projectiles) {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
      glow.addColorStop(0, 'rgba(255,190,80,0.9)');
      glow.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a2a';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9b8';
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    for (const w of state.waves) {
      ctx.strokeStyle = 'rgba(255,150,50,0.85)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w.x, GROUND_Y, w.radius, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,120,0.6)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w.x, GROUND_Y, w.radius * 0.85, Math.PI, 0);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const n of state.damageNumbers) {
      ctx.globalAlpha = Math.min(1, (n.life / n.maxLife) * 1.8);
      outlineText(ctx, n.text, n.x, n.y - (n.maxLife - n.life) * 0.9, 'bold 30px sans-serif', n.colour, '#1c0f08');
    }
    ctx.globalAlpha = 1;
  }

  /** The HUD: big readable health bars, names, timer, round pips, meters. */
  function drawHud(state) {
    const [p1, p2] = state.fighters;
    const barY = 26;
    const barH = 30;
    const barW = 500;
    drawHealthBar(40, barY, barW, barH, p1, false, state.time);
    drawHealthBar(740, barY, barW, barH, p2, true, state.time);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#f5e9c8';
    ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 42, barY + barH + 26);
    ctx.textAlign = 'right';
    ctx.fillText(`${p2.def.title} — ${p2.def.name}`, 1238, barY + barH + 26);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9b98a';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`BEST OF 3  •  ROUND ${state.round.number}`, 640, 130);

    ctx.fillStyle = COLOURS.hudBack;
    ctx.beginPath(); ctx.arc(640, 44, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLOURS.hudEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = state.round.timeLeft <= 10 ? '#ff5a4a' : '#f5e9c8';
    ctx.font = 'bold 34px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(state.round.timeLeft)), 640, 46);

    drawMeter(42, barY + barH + 36, barW - 4, 10, p1, '#ff7a2a');
    drawMeter(742, barY + barH + 36, barW - 4, 10, p2, '#4ad8ff');
    drawPips(42, barY + barH + 58, p1);
    drawPips(1238, barY + barH + 58, p2, true);

    ctx.fillStyle = 'rgba(245,233,200,0.75)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'P1  A/D move · W jump · S block · F light · G heavy · H special · R ember      P2  ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special · M tide      P pause · U mute',
      640, VIEW_HEIGHT - 12,
    );
  }

  function drawHealthBar(x, y, w, h, fighter, rightAligned, time) {
    const frac = Math.max(0, fighter.hp / MAX_HP);
    const ghost = Math.max(0, fighter.displayHp / MAX_HP);
    ctx.fillStyle = COLOURS.hudBack;
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 8); ctx.fill();
    ctx.strokeStyle = COLOURS.hudEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (rightAligned) { grad.addColorStop(0, '#ff5a4a'); grad.addColorStop(0.5, '#ffd94a'); grad.addColorStop(1, '#37d67a'); }
    else { grad.addColorStop(0, '#37d67a'); grad.addColorStop(0.5, '#ffd94a'); grad.addColorStop(1, '#ff5a4a'); }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    if (rightAligned) ctx.fillRect(x + w * (1 - ghost), y, w * ghost, h);
    else ctx.fillRect(x, y, w * ghost, h);
    ctx.fillStyle = grad;
    if (rightAligned) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
    else ctx.fillRect(x, y, w * frac, h);
    if (fighter.hp <= 25) {
      ctx.fillStyle = `rgba(255,60,40,${0.25 + 0.2 * Math.sin(time * 6)})`;
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawMeter(x, y, w, h, fighter, colour) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x, y, w, h, 5); ctx.fill();
    ctx.fillStyle = colour;
    const frac = fighter.meter / METER_MAX;
    rr(ctx, x, y, Math.max(0, w * frac), h, 5); ctx.fill();
    if (fighter.meter >= METER_MAX) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPECIAL READY', x + w / 2, y + h / 2 + 1);
    }
  }

  function drawPips(x, y, fighter, rightAligned = false) {
    for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
      const px = rightAligned ? x - i * 26 : x + i * 26;
      ctx.fillStyle = i < fighter.wins ? '#ffd94a' : 'rgba(245,233,200,0.25)';
      ctx.beginPath(); ctx.arc(px, y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLOURS.hudEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  /** Big centre banner text: ROUND 1, FIGHT!, K.O.!, TIME UP, DRAW. */
  function drawBanner(text, subtext) {
    outlineText(ctx, text, 640, 300, 'bold 110px sans-serif', '#ffd94a', '#1c0f08');
    if (subtext) outlineText(ctx, subtext, 640, 380, 'bold 30px sans-serif', '#f5e9c8', '#1c0f08');
  }

  function drawTitle(state) {
    drawStage(state);
    const [p1, p2] = state.fighters;
    const left = { ...p1, x: 330, y: GROUND_Y, facing: 1, state: 'idle' };
    const right = { ...p2, x: 950, y: GROUND_Y, facing: -1, state: 'idle' };
    drawFighter(left, state.time);
    drawFighter(right, state.time);
    ctx.fillStyle = 'rgba(10,6,24,0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    outlineText(ctx, 'LANTERN CLASH', 640, 150, 'bold 96px sans-serif', '#ffd94a', '#1c0f08');
    outlineText(ctx, 'Duel of the Last Lights', 640, 220, 'bold 34px sans-serif', '#f5e9c8', '#1c0f08');
    outlineText(ctx, 'KOBA  —  The Ember Smith', 330, 420, 'bold 26px sans-serif', '#ff8a5a', '#1c0f08');
    outlineText(ctx, 'SARI  —  The Tide Dancer', 950, 420, 'bold 26px sans-serif', '#4ad8ff', '#1c0f08');
    outlineText(ctx, 'TWO PLAYERS · ONE KEYBOARD · BEST OF 3', 640, 500, 'bold 24px sans-serif', '#f5e9c8', '#1c0f08');
    outlineText(ctx, 'PRESS ENTER TO FIGHT', 640, 556, 'bold 30px sans-serif', '#ffffff', '#1c0f08');
    ctx.fillStyle = 'rgba(245,233,200,0.8)';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · H special · R ember', 640, 610);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special · M tide', 640, 634);
  }

  function drawVersus(state) {
    drawStage(state);
    const [p1, p2] = state.fighters;
    drawFighter({ ...p1, state: 'idle' }, state.time);
    drawFighter({ ...p2, state: 'idle' }, state.time);
    ctx.fillStyle = 'rgba(10,6,24,0.4)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    outlineText(ctx, p1.def.name, 330, 200, 'bold 64px sans-serif', '#ff8a5a', '#1c0f08');
    outlineText(ctx, p1.def.title, 330, 250, 'bold 24px sans-serif', '#f5e9c8', '#1c0f08');
    outlineText(ctx, 'VS', 640, 210, 'bold 110px sans-serif', '#ffd94a', '#1c0f08');
    outlineText(ctx, p2.def.name, 950, 200, 'bold 64px sans-serif', '#4ad8ff', '#1c0f08');
    outlineText(ctx, p2.def.title, 950, 250, 'bold 24px sans-serif', '#f5e9c8', '#1c0f08');
    const banner = roundBannerText(state.round);
    if (banner) drawBanner(banner, banner === 'FIGHT!' ? '' : 'BEST OF 3 — FIRST TO 2 ROUNDS');
    drawHud(state);
  }

  function drawFight(state) {
    drawStage(state);
    for (const f of state.fighters) drawFighter(f, state.time);
    drawProjectiles(state);
    for (const s of state.sparks) drawHitSpark(s);
    drawParticles(state);
    drawHud(state);
    const banner = roundBannerText(state.round);
    if (banner) {
      const sub = state.round.phase === 'ko' ? `${state.fighters[state.round.winner].def.name} TAKES THE ROUND` : '';
      drawBanner(banner, sub);
    }
  }

  function drawMatchEnd(state) {
    drawStage(state);
    const winner = state.fighters[state.matchWinner];
    const loser = state.fighters[1 - state.matchWinner];
    drawFighter({ ...loser, state: 'ko' }, state.time);
    drawFighter({ ...winner, state: 'win' }, state.time);
    ctx.fillStyle = 'rgba(10,6,24,0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    outlineText(ctx, `${winner.def.name} WINS`, 640, 220, 'bold 96px sans-serif', '#ffd94a', '#1c0f08');
    outlineText(ctx, 'THE MATCH IS DECIDED — THE LAST LIGHT STANDS', 640, 300, 'bold 26px sans-serif', '#f5e9c8', '#1c0f08');
    outlineText(ctx, `ROUNDS  ${state.fighters[0].wins}  —  ${state.fighters[1].wins}`, 640, 360, 'bold 30px sans-serif', '#ffffff', '#1c0f08');
    outlineText(ctx, 'PRESS R FOR A REMATCH', 640, 440, 'bold 30px sans-serif', '#ffffff', '#1c0f08');
  }

  /** Paint one frame. `screen` is one of the SCREEN_* constants. */
  function draw(state, screen) {
    ctx.save();
    if (state.shake > 0.5) {
      const sx = (state.random() - 0.5) * state.shake;
      const sy = (state.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_VERSUS) drawVersus(state);
    else if (screen === SCREEN_MATCH_END) drawMatchEnd(state);
    else if (screen === SCREEN_PAUSED) {
      drawFight(state);
      ctx.fillStyle = 'rgba(10,6,24,0.6)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      outlineText(ctx, 'PAUSED', 640, 320, 'bold 90px sans-serif', '#f5e9c8', '#1c0f08');
      outlineText(ctx, 'PRESS P TO RESUME', 640, 400, 'bold 26px sans-serif', '#ffffff', '#1c0f08');
    } else drawFight(state);
    ctx.restore();
  }

  return { draw };
}
