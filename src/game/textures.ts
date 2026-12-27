import * as THREE from 'three';

/** Textures are painted in code so the game runs without any asset files. */
function paint(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // Keep the pixels square and crisp to match the block style.
  texture.magFilter = THREE.NearestFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Scatters square patches, giving a flat colour a blocky grain. */
function patches(ctx: CanvasRenderingContext2D, size: number, colors: string[], count: number, dot: number) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(
      Math.floor((Math.random() * size) / dot) * dot,
      Math.floor((Math.random() * size) / dot) * dot,
      dot,
      dot,
    );
  }
}

export const asphaltTexture = () =>
  paint(128, (ctx) => {
    ctx.fillStyle = '#5b5a63';
    ctx.fillRect(0, 0, 128, 128);
    patches(ctx, 128, ['#56555e', '#605f69'], 260, 8);
    ctx.fillStyle = '#f3efe4';
    ctx.fillRect(3, 0, 3, 128);
    ctx.fillRect(122, 0, 3, 128);
    ctx.fillRect(62, 0, 4, 56);
  });

export const groundTexture = (base = '#c3a574', grain = ['#bd9f6e', '#c9ab7b', '#b9a267']) =>
  paint(128, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    patches(ctx, 128, grain, 90, 8);
  });

export const checkerTexture = () =>
  paint(64, (ctx) => {
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 8; y++) {
        ctx.fillStyle = (x + y) % 2 ? '#1b1b1f' : '#fff';
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }
  });
