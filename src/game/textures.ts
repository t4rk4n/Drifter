import * as THREE from 'three';

/** Textures are painted in code so the game runs without any asset files. */
function paint(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, colors: string[], count: number, dot: number) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(Math.random() * size, Math.random() * size, dot, dot);
  }
}

export const asphaltTexture = () =>
  paint(256, (ctx) => {
    ctx.fillStyle = '#4a4d55';
    ctx.fillRect(0, 0, 256, 256);
    speckle(ctx, 256, ['#43464e', '#53565f', '#3d4047'], 2600, 3);
    ctx.fillStyle = '#e9e9e4';
    ctx.fillRect(6, 0, 6, 256);
    ctx.fillRect(244, 0, 6, 256);
    ctx.fillStyle = '#c9c9c2';
    ctx.fillRect(126, 0, 4, 120);
  });

export const grassTexture = () =>
  paint(128, (ctx) => {
    ctx.fillStyle = '#4f9a48';
    ctx.fillRect(0, 0, 128, 128);
    speckle(ctx, 128, ['#468c40', '#5aa852', '#438a44'], 900, 4);
  });

export const checkerTexture = () =>
  paint(64, (ctx) => {
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 8; y++) {
        ctx.fillStyle = (x + y) % 2 ? '#111' : '#fff';
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }
  });
