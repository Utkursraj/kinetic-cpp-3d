import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface Label3DProps {
  text: string;
  subText?: string;
  badgeText?: string;
  position?: [number, number, number];
  variant?: 'node' | 'pill';
  textColor?: string;
  subColor?: string;
  bgColor?: string;
  borderColor?: string;
  badgeBgColor?: string;
  scaleFactor?: number;
  renderOrder?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function Label3D({
  text,
  subText,
  badgeText,
  position = [0, 0, 0],
  variant = 'node',
  textColor = '#0F172A',
  subColor = '#475569',
  bgColor = 'rgba(255,255,255,0.92)',
  borderColor = 'rgba(15,23,42,0.12)',
  badgeBgColor = '#2563EB',
  scaleFactor = 1,
  renderOrder = 12,
}: Label3DProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const dpr = 2;

    const mainFont =
      variant === 'pill'
        ? '600 26px "JetBrains Mono", ui-monospace, monospace'
        : '700 34px "JetBrains Mono", ui-monospace, monospace';
    const subFont = '500 20px "JetBrains Mono", ui-monospace, monospace';
    const badgeFont = '700 20px "JetBrains Mono", ui-monospace, monospace';

    ctx.font = mainFont;
    const mainWidth = ctx.measureText(text).width;

    ctx.font = subFont;
    const subWidth = subText ? ctx.measureText(subText).width + 20 : 0;

    ctx.font = badgeFont;
    const badgeWidth = badgeText ? ctx.measureText(badgeText).width + 24 : 0;

    const contentWidth = Math.max(mainWidth + 28, subWidth, badgeWidth, 120);
    const width = Math.ceil(contentWidth + 24);
    const height = variant === 'pill' ? (subText ? 84 : 52) : 148;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;

    if (variant === 'pill') {
      const boxW = Math.max(mainWidth + 24, subWidth + 16, 44);
      const boxH = subText ? 68 : 40;
      const bx = cx - boxW / 2;
      const by = (height - boxH) / 2;

      drawRoundedRect(ctx, bx, by, boxW, boxH, 10);
      ctx.fillStyle = bgColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = mainFont;
      ctx.fillStyle = textColor;
      ctx.fillText(text, cx, subText ? by + 23 : height / 2);

      if (subText) {
        ctx.font = subFont;
        ctx.fillStyle = subColor;
        ctx.fillText(subText, cx, by + 49);
      }
    } else {
      // Optional pointer badge at top (e.g., HEAD · CURR)
      if (badgeText) {
        const bw = Math.max(badgeWidth, 64);
        const bh = 30;
        const bx = cx - bw / 2;
        const by = 6;
        drawRoundedRect(ctx, bx, by, bw, bh, 7);
        ctx.fillStyle = badgeBgColor;
        ctx.fill();

        ctx.font = badgeFont;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeText, cx, by + bh / 2 + 1);
      }

      // Main value centered on node face
      ctx.font = mainFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textColor;
      ctx.fillText(text, cx, 72);

      // Optional sublabel pill below node center
      if (subText) {
        const sw = Math.max(subWidth, 60);
        const sh = 28;
        const sx = cx - sw / 2;
        const sy = 108;
        drawRoundedRect(ctx, sx, sy, sw, sh, 6);
        ctx.fillStyle = bgColor;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = borderColor;
        ctx.stroke();

        ctx.font = subFont;
        ctx.fillStyle = subColor;
        ctx.fillText(subText, cx, sy + sh / 2 + 1);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height };
  }, [text, subText, badgeText, variant, textColor, subColor, bgColor, borderColor, badgeBgColor]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const worldHeight = (variant === 'pill' ? (subText ? 0.85 : 0.52) : 1.75) * scaleFactor;
  const worldWidth = worldHeight * aspect;

  return (
    <sprite
      position={position}
      scale={[worldWidth, worldHeight, 1]}
      renderOrder={renderOrder}
      raycast={() => null}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
