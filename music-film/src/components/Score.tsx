import React from 'react';
import {P} from '../design';

export const Staff: React.FC<{
  x: number;
  y: number;
  width: number;
  gap?: number;
  color?: string;
  progress?: number;
}> = ({x, y, width, gap = 32, color = P.ink, progress = 1}) => (
  <g>
    {Array.from({length: 5}, (_, line) => (
      <line
        key={line}
        x1={x}
        y1={y + line * gap}
        x2={x + width * Math.max(0, Math.min(1, progress))}
        y2={y + line * gap}
        stroke={color}
        strokeWidth="2.3"
        opacity=".86"
      />
    ))}
  </g>
);

export const Note: React.FC<{
  x: number;
  y: number;
  gap?: number;
  color?: string;
  filled?: boolean;
  stem?: boolean;
  stemDown?: boolean;
  opacity?: number;
}> = ({x, y, gap = 32, color = P.ink, filled = true, stem = true, stemDown = false, opacity = 1}) => {
  const stemX = x + (stemDown ? -23 : 23);
  const stemEnd = stemDown ? y + gap * 3.5 : y - gap * 3.5;
  return (
    <g opacity={opacity}>
      <ellipse
        cx={x}
        cy={y}
        rx={gap * 0.48}
        ry={gap * 0.31}
        fill={filled ? color : P.paper}
        stroke={color}
        strokeWidth={filled ? 0 : 3}
        transform={`rotate(-24 ${x} ${y})`}
      />
      {stem && <line x1={stemX} y1={y} x2={stemX} y2={stemEnd} stroke={color} strokeWidth="3" />}
    </g>
  );
};

export const Clef: React.FC<{
  kind: 'treble' | 'bass';
  x: number;
  y: number;
  gap?: number;
  color?: string;
}> = ({kind, x, y, gap = 32, color = P.ink}) => (
  <text
    x={x}
    y={y + gap * (kind === 'treble' ? 3.9 : 1)}
    textAnchor="middle"
    fontFamily="Bravura"
    fontSize={gap * (kind === 'treble' ? 4.4 : 4.6)}
    fill={color}
  >
    {kind === 'treble' ? '\uE050' : '\uE062'}
  </text>
);
