import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {P, SERIF, SANS, ease} from '../design';
import {Staff, Note, Clef} from '../components/Score';

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/** A measured, drawn ornament: all motion is deterministic and frame based. */
const Dust: React.FC<{frame: number; id: string}> = ({frame, id}) => (
  <g opacity={0.4}>
    {Array.from({length: 22}, (_, i) => {
      const x = 115 + ((i * 173 + 73) % 1680);
      const y = 300 + ((i * 97) % 510);
      const drift = Math.sin(frame / 51 + i * 1.71) * 14;
      return <circle key={`${id}-${i}`} cx={x + drift} cy={y + Math.sin(frame / 67 + i) * 10} r={i % 5 === 0 ? 2.3 : 1.1} fill={P.gold} opacity={0.22 + (Math.sin(frame / 27 + i) + 1) * 0.17}/>;
    })}
  </g>
);

const WholeNote: React.FC<{x: number; y: number; color: string}> = ({x, y, color}) => (
  <g>
    <ellipse cx={x} cy={y} rx={26} ry={17} fill={color}/>
    <ellipse cx={x} cy={y} rx={11} ry={15} fill={P.paper} transform={`rotate(-25 ${x} ${y})`}/>
  </g>
);

/** Local duration: 510 frames. Beat attacks: 240 + 22.5 n, n = 0 … 7. */
export const RhythmScene: React.FC = () => {
  const frame = useCurrentFrame();
  const left = 545;
  const width = 1150;
  const playing = frame >= 240 && frame < 420;
  const phraseBeat = frame < 240 ? 0 : frame >= 420 ? 4 : ((frame - 240) % 90) / 22.5;
  const beatIndex = Math.min(3, Math.floor(phraseBeat));
  const beatPhase = playing ? ((frame - 240) % 22.5) / 22.5 : 1;
  const pulse = playing ? Math.pow(1 - beatPhase, 2) : 0;
  const rows = [
    {name: '四分音符', count: 4, beats: 1, y: 413, delay: 25},
    {name: '二分音符', count: 2, beats: 2, y: 576, delay: 66},
    {name: '全音符', count: 1, beats: 4, y: 739, delay: 107},
  ];
  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="rhythm-ribbon" x1="0" x2="1">
            <stop offset="0" stopColor={P.gold} stopOpacity="0.08"/>
            <stop offset="0.6" stopColor={P.gold} stopOpacity="0.65"/>
            <stop offset="1" stopColor={P.cream} stopOpacity="0.95"/>
          </linearGradient>
          <radialGradient id="rhythm-halo">
            <stop offset="0" stopColor={P.gold} stopOpacity="0.32"/>
            <stop offset="1" stopColor={P.gold} stopOpacity="0"/>
          </radialGradient>
          <filter id="rhythm-glow"><feGaussianBlur stdDeviation="5"/></filter>
        </defs>
        <g opacity={0.1 * ease(frame, 0, 60)} transform={`translate(1120 585) rotate(${frame * 0.035})`}>
          <ellipse rx="660" ry="252" fill="none" stroke={P.teal} strokeWidth="1"/>
          <ellipse rx="660" ry="252" fill="none" stroke={P.teal} strokeWidth="1" transform="rotate(23)"/>
          <ellipse rx="660" ry="252" fill="none" stroke={P.gold} strokeWidth="1" transform="rotate(-23)"/>
        </g>
        <Dust frame={frame} id="rhythm"/>
        <g opacity={ease(frame, 0, 24)} transform={`translate(0 ${18 * (1 - ease(frame, 0, 24))})`}>
          <text x="150" y="256" fontFamily={SERIF} fontSize="66" fill={P.ink}>同一小节，三种写法</text>
          <text x="153" y="307" fontFamily={SANS} fontSize="30" fill={P.muted}>在 4/4 拍中，四分音符 = 1 拍</text>
          <text x="1702" y="252" textAnchor="end" fontFamily={SERIF} fontSize="51" fill={P.gold}>4 拍</text>
          <text x="1702" y="299" textAnchor="end" fontFamily={SANS} fontSize="26" fill={P.muted}>恰好一小节</text>
        </g>
        {rows.map((row) => {
          const reveal = ease(frame, row.delay, 32);
          const segment = width / row.count;
          return (
            <g key={row.name} opacity={reveal} transform={`translate(0 ${22 * (1 - reveal)})`}>
              <text x="152" y={row.y + 1} fontFamily={SERIF} fontSize="40" fill={P.ink}>{row.name}</text>
              <text x="155" y={row.y + 48} fontFamily={SANS} fontSize="29" fill={P.muted}>× {row.count}<tspan dx="28" fill={P.gold}>= 4 拍</tspan></text>
              <line x1={left} y1={row.y + 44} x2={left + width} y2={row.y + 44} stroke={P.teal} strokeWidth="2" opacity="0.34"/>
              {Array.from({length: row.count}, (_, i) => {
                const x = left + segment * (i + 0.5);
                const active = playing && Math.floor(phraseBeat / row.beats) === i;
                const start = i * row.beats;
                const fill = clamp((phraseBeat - start) / row.beats);
                const ring = active ? pulse : 0;
                return (
                  <g key={i}>
                    <rect x={left + segment * i + 4} y={row.y + 38} width={segment - 8} height="12" rx="6" fill={P.teal} opacity="0.11"/>
                    <rect x={left + segment * i + 4} y={row.y + 38} width={Math.max(0, (segment - 8) * fill)} height="12" rx="6" fill="url(#rhythm-ribbon)"/>
                    <path d={`M ${left + segment * i + 6} ${row.y + 29} v 30 M ${left + segment * (i + 1) - 6} ${row.y + 29} v 30`} stroke={P.teal} strokeWidth="1.5" fill="none" opacity="0.38"/>
                    {active && <>
                      <ellipse cx={x} cy={row.y} rx={77 + ring * 22} ry={53 + ring * 16} fill="url(#rhythm-halo)"/>
                      <circle cx={x} cy={row.y} r={35 + beatPhase * 32} fill="none" stroke={P.gold} strokeWidth="1.3" opacity={0.55 * (1 - beatPhase)}/>
                      <line x1={x - 54} x2={x + 54} y1={row.y + 44} y2={row.y + 44} stroke={P.cream} strokeWidth={4 + pulse * 5} filter="url(#rhythm-glow)" opacity={pulse}/>
                    </>}
                    <g transform={`translate(${x} ${row.y}) scale(${1 + ring * 0.055}) translate(${-x} ${-row.y})`}>
                      {row.count === 1 ? <WholeNote x={x} y={row.y} color={active ? P.gold : P.ink}/> : <Note x={x} y={row.y} gap={32} filled={row.count === 4} color={active ? P.gold : P.ink}/>}
                    </g>
                    <text x={x} y={row.y + 94} textAnchor="middle" fontFamily={SANS} fontSize="29" fill={active ? P.gold : P.muted}>{row.beats} 拍</text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <g opacity={ease(frame, 204, 28)}>
          {[0, 1, 2, 3].map((i) => {
            const x = 1187 + i * 88;
            const active = playing && beatIndex === i;
            return <g key={i}>
              <circle cx={x} cy="277" r={18 + (active ? pulse * 11 : 0)} fill="none" stroke={active ? P.gold : P.teal} strokeWidth={active ? 2 : 1} opacity={active ? 0.9 : 0.3}/>
              <text x={x} y="287" textAnchor="middle" fontFamily={SANS} fontSize="27" fill={active ? P.gold : P.muted}>{i + 1}</text>
            </g>;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

type MelodyNote = {pitch: string; solfege: string; step: number; start: number; duration: number; row: number};
const melody: MelodyNote[] = [
  {pitch: 'C4', solfege: 'do', step: -2, start: 0, duration: 1, row: 0},
  {pitch: 'C4', solfege: 'do', step: -2, start: 1, duration: 1, row: 0},
  {pitch: 'G4', solfege: 'sol', step: 2, start: 2, duration: 1, row: 0},
  {pitch: 'G4', solfege: 'sol', step: 2, start: 3, duration: 1, row: 0},
  {pitch: 'A4', solfege: 'la', step: 3, start: 4, duration: 1, row: 0},
  {pitch: 'A4', solfege: 'la', step: 3, start: 5, duration: 1, row: 0},
  {pitch: 'G4', solfege: 'sol', step: 2, start: 6, duration: 2, row: 0},
  {pitch: 'F4', solfege: 'fa', step: 1, start: 8, duration: 1, row: 1},
  {pitch: 'F4', solfege: 'fa', step: 1, start: 9, duration: 1, row: 1},
  {pitch: 'E4', solfege: 'mi', step: 0, start: 10, duration: 1, row: 1},
  {pitch: 'E4', solfege: 'mi', step: 0, start: 11, duration: 1, row: 1},
  {pitch: 'D4', solfege: 're', step: -1, start: 12, duration: 1, row: 1},
  {pitch: 'D4', solfege: 're', step: -1, start: 13, duration: 1, row: 1},
  {pitch: 'C4', solfege: 'do', step: -2, start: 14, duration: 2, row: 1},
];

/** Local duration: 480 frames. First C4 at frame 120, then 18 frames per beat. */
export const MelodyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = (frame - 120) / 18;
  const gap = 26;
  const scoreTop = [367, 649];
  const active = melody.findIndex((n) => beat >= n.start && beat < n.start + n.duration);
  const playing = beat >= 0 && beat < 16;
  const row = beat < 8 ? 0 : 1;
  const cursorX = 440 + clamp(beat - row * 8, 0, 8) * 155;
  const zoom = interpolate(frame, [0, 120, 408, 480], [0.985, 1, 1.012, 1.008], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="melody-scan" x1="0" x2="1">
            <stop offset="0" stopColor={P.gold} stopOpacity="0"/>
            <stop offset="0.83" stopColor={P.gold} stopOpacity="0.05"/>
            <stop offset="1" stopColor={P.gold} stopOpacity="0.3"/>
          </linearGradient>
          <linearGradient id="melody-laser" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={P.gold} stopOpacity="0"/>
            <stop offset="0.4" stopColor={P.gold} stopOpacity="0.82"/>
            <stop offset="1" stopColor={P.gold} stopOpacity="0"/>
          </linearGradient>
          <radialGradient id="melody-glow">
            <stop offset="0" stopColor={P.gold} stopOpacity="0.35"/>
            <stop offset="1" stopColor={P.gold} stopOpacity="0"/>
          </radialGradient>
        </defs>
        <Dust frame={frame} id="melody"/>
        <g opacity={ease(frame, 0, 24)}>
          <text x="150" y="253" fontFamily={SERIF} fontSize="66" fill={P.ink}>让音高与节奏，相遇</text>
          <text x="154" y="302" fontFamily={SANS} fontSize="28" fill={P.muted}>《小星星》前两句 · C 大调 · 4/4 拍</text>
          <g transform="translate(1620 232)">
            <Note x={0} y={0} gap={15} color={P.gold}/>
            <text x="28" y="11" fontFamily={SERIF} fontSize="38" fill={P.gold}>= 100</text>
          </g>
        </g>
        <g transform={`translate(960 565) scale(${zoom}) translate(-960 -565)`}>
          {[0, 1].map((r) => {
            const y = scoreTop[r];
            const reveal = ease(frame, 12 + r * 15, 52);
            return (
              <g key={r} opacity={reveal}>
                {playing && row === r && <>
                  <rect x={Math.max(390, cursorX - 220)} y={y - 55} width={Math.min(220, cursorX - 390)} height="246" fill="url(#melody-scan)"/>
                  <rect x={cursorX - 1.2} y={y - 75} width="2.4" height="290" fill="url(#melody-laser)"/>
                </>}
                <Staff x={165} y={y} width={1570} gap={gap} color={P.ink} progress={reveal}/>
                <Clef kind="treble" x={214} y={y} gap={gap} color={P.ink}/>
                <text x="333" y={y + gap * 1.74} textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="48" fill={P.ink}>4</text>
                <text x="333" y={y + gap * 3.65} textAnchor="middle" fontFamily={SERIF} fontWeight="700" fontSize="48" fill={P.ink}>4</text>
                <line x1="997" x2="997" y1={y} y2={y + gap * 4} stroke={P.ink} strokeWidth="2.2"/>
                <line x1="1724" x2="1724" y1={y} y2={y + gap * 4} stroke={P.ink} strokeWidth={r === 1 ? 2 : 2.2}/>
                {r === 1 && <line x1="1734" x2="1734" y1={y} y2={y + gap * 4} stroke={P.ink} strokeWidth="5"/>}
                <text x="414" y={y - 23} fontFamily={SANS} fontSize="23" letterSpacing="3" fill={P.muted}>{r === 0 ? '01' : '03'}</text>
                <text x="1034" y={y - 23} fontFamily={SANS} fontSize="23" letterSpacing="3" fill={P.muted}>{r === 0 ? '02' : '04'}</text>
              </g>
            );
          })}
          {melody.map((n, i) => {
            const x = 440 + (n.start - n.row * 8) * 155;
            const y = scoreTop[n.row] + gap * 4 - n.step * gap / 2;
            const reveal = ease(frame, 25 + i * 4, 23);
            const isActive = active === i;
            const sinceAttack = frame - (120 + n.start * 18);
            const attack = isActive ? Math.exp(-sinceAttack / 9) : 0;
            const phase = isActive ? clamp(sinceAttack / (n.duration * 18)) : 1;
            const color = isActive ? P.gold : P.ink;
            const labelY = n.row === 0 ? 564 : 846;
            return (
              <g key={`${n.pitch}-${i}`} opacity={reveal} transform={`translate(0 ${12 * (1 - reveal)})`}>
                {isActive && <>
                  <circle cx={x} cy={y} r={61 + attack * 16} fill="url(#melody-glow)"/>
                  <circle cx={x} cy={y} r={28 + phase * 42} stroke={P.gold} strokeWidth="1.2" fill="none" opacity={(1 - phase) * 0.62}/>
                  {[0, 1, 2, 3, 4, 5].map((k) => {
                    const angle = k * Math.PI / 3 - Math.PI / 2;
                    const radius = 28 + phase * 46;
                    return <circle key={k} cx={x + Math.cos(angle) * radius} cy={y + Math.sin(angle) * radius} r={1.5 + attack} fill={P.gold} opacity={(1 - phase) * 0.85}/>;
                  })}
                </>}
                {n.pitch === 'C4' && <line x1={x - 26} x2={x + 26} y1={y} y2={y} stroke={color} strokeWidth="2.2"/>}
                <g transform={`translate(${x} ${y}) scale(${1 + attack * 0.08}) translate(${-x} ${-y})`}>
                  <Note x={x} y={y} gap={gap} color={color} filled={n.duration === 1}/>
                </g>
                <text x={x} y={labelY} textAnchor="middle" fontFamily={SANS} fontSize="28" fill={isActive ? P.gold : P.muted} fontWeight={isActive ? 600 : 400}>{n.solfege}<tspan dx="8" fontSize="22" opacity="0.78">{n.pitch}</tspan></text>
                {n.duration === 2 && <g opacity={ease(frame, 70, 24)}>
                  <path d={`M ${x + 38} ${labelY - 8} h 73`} stroke={isActive ? P.gold : P.teal} strokeWidth="1.2" opacity="0.5"/>
                  <text x={x + 127} y={labelY + 1} textAnchor="middle" fontFamily={SANS} fontSize="22" fill={isActive ? P.gold : P.muted}>2 拍</text>
                </g>}
              </g>
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
