import React from 'react';

// Hand-drawn 13x11 LED-matrix glyphs, centred in a larger dot field.
const GLYPHS = {
  chip: [
    '...X.X.X.X...',
    '..XXXXXXXXX..',
    'XXX.......XXX',
    '..X.XXXXX.X..',
    'XXX.X...X.XXX',
    '..X.X.X.X.X..',
    'XXX.X...X.XXX',
    '..X.XXXXX.X..',
    'XXX.......XXX',
    '..XXXXXXXXX..',
    '...X.X.X.X...',
  ],
  prompt: [
    '.............',
    '.XX..........',
    '..XX.........',
    '...XX........',
    '....XX.......',
    '...XX........',
    '..XX.........',
    '.XX..........',
    '.............',
    '......XXXXXX.',
    '.............',
  ],
  heart: [
    '.............',
    '..XXX...XXX..',
    '.XXXXX.XXXXX.',
    'XXXXXXXXXXXXX',
    'XXXXXXXXXXXXX',
    '.XXXXXXXXXXX.',
    '..XXXXXXXXX..',
    '...XXXXXXX...',
    '....XXXXX....',
    '.....XXX.....',
    '......X......',
  ],
};

const COLS = 19;
const ROWS = 15;

export default function PixelIcon({ name, color = '#eac971', className = '' }) {
  const glyph = GLYPHS[name] || GLYPHS.chip;
  const offX = Math.floor((COLS - glyph[0].length) / 2);
  const offY = Math.floor((ROWS - glyph.length) / 2);
  const dots = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const gy = y - offY;
      const gx = x - offX;
      const on = glyph[gy] && glyph[gy][gx] === 'X';
      dots.push(
        <circle
          key={`${x}-${y}`}
          cx={x * 6 + 3}
          cy={y * 6 + 3}
          r={on ? 2.1 : 1.1}
          fill={on ? color : '#ffffff'}
          opacity={on ? 1 : 0.07}
        />
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${COLS * 6} ${ROWS * 6}`} className={className} aria-hidden="true">
      {dots}
    </svg>
  );
}
