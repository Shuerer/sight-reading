import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {P, SANS, SERIF, ease} from '../design';
import {Staff, Note, Clef} from '../components/Score';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const SceneHeading: React.FC<{frame: number; eyebrow: string; title: string}> = ({frame, eyebrow, title}) => (
  <div style={{position: 'absolute', left: 120, top: 203, opacity: ease(frame, 0, 22), transform: `translateY(${18 * (1 - ease(frame, 0, 32))}px)`}}>
    <div style={{fontFamily: SANS, color: P.gold, fontSize: 24, letterSpacing: 6, marginBottom: 15}}>{eyebrow}</div>
    <div style={{fontFamily: SERIF, color: P.ink, fontSize: 72, fontWeight: 600, lineHeight: 1.2, letterSpacing: 2}}>{title}</div>
  </div>
);

/** The nine consecutive diatonic positions are deliberately unnamed until a clef is present. */
export const StaffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const gap = 54;
  const top = 430;
  const bottom = top + gap * 4;
  const travel = ease(frame, 98, 255);
  const focus = travel * 8;
  const focusX = 555 + 126 * focus;
  const focusY = bottom - (gap / 2) * focus;
  const tail = ease(frame, 365, 36);

  return <AbsoluteFill>
    <SceneHeading frame={frame} eyebrow="03 / THE MUSICAL STAFF" title="五线谱，给声音一个坐标" />
    <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <radialGradient id="staff-halo"><stop stopColor={P.gold} stopOpacity=".17"/><stop offset="1" stopColor={P.gold} stopOpacity="0"/></radialGradient>
        <linearGradient id="staff-path" x1="0" y1="1" x2="1" y2="0"><stop stopColor={P.teal}/><stop offset="1" stopColor={P.gold}/></linearGradient>
        <filter id="staff-soft"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      <ellipse cx={focusX} cy={focusY} rx="220" ry="165" fill="url(#staff-halo)" opacity={ease(frame, 45, 40)}/>
      <g opacity={ease(frame, 23, 30)}>
        {[0, 1, 2, 3, 4].map(i => <g key={i}>
          <line x1="360" y1={top + i * gap} x2={360 + 1320 * ease(frame, 24 + i * 7, 50)} y2={top + i * gap} stroke={P.ink} strokeWidth="2.6" opacity=".8"/>
          <text x="318" y={top + i * gap + 10} textAnchor="middle" fill={P.ink} fontFamily={SERIF} fontSize="32" opacity={ease(frame, 56 + (4 - i) * 9, 22)}>{5 - i}</text>
        </g>)}
        <text x="318" y="383" textAnchor="middle" fill={P.muted} fontFamily={SANS} fontSize="25" letterSpacing="3" opacity={ease(frame, 40, 22)}>线</text>
        <text x="1758" y="383" textAnchor="middle" fill={P.muted} fontFamily={SANS} fontSize="25" letterSpacing="3" opacity={ease(frame, 72, 22)}>间</text>
        {[0, 1, 2, 3].map(i => <g key={i} opacity={ease(frame, 80 + (3 - i) * 11, 25)}>
          <path d={`M1700 ${top + i * gap + 6} h13 v${gap - 12} h-13`} fill="none" stroke={P.teal} strokeWidth="2"/>
          <text x="1758" y={top + (i + .5) * gap + 10} textAnchor="middle" fill={P.teal} fontFamily={SERIF} fontSize="32">{4 - i}</text>
        </g>)}
      </g>

      <g opacity={ease(frame, 98, 24)}>
        <path d="M555 646 L1563 430" pathLength="1" fill="none" stroke="url(#staff-path)" strokeWidth="2" strokeDasharray="1" strokeDashoffset={1 - travel} opacity=".35"/>
        {Array.from({length: 9}, (_, i) => {
          const reveal = ease(frame, 101 + i * 30, 24);
          const x = 555 + i * 126;
          const y = bottom - i * gap / 2;
          const active = Math.max(0, 1 - Math.abs(focus - i));
          return <g key={i} opacity={reveal} transform={`translate(0 ${12 * (1 - reveal)})`}>
            <circle cx={x} cy={y} r={29 + active * 13} fill="none" stroke={P.gold} strokeWidth="1.5" opacity={active * .6}/>
            <Note x={x} y={y} gap={gap} color={i % 2 === 0 ? P.ink : P.teal} stem={false}/>
            <text x={x} y={bottom + 92} textAnchor="middle" fontFamily={SANS} fontSize="25" fill={i % 2 === 0 ? P.ink : P.teal} opacity={.8}>{i % 2 === 0 ? '线' : '间'}</text>
          </g>;
        })}
        <circle cx={focusX} cy={focusY} r="16" fill={P.gold} filter="url(#staff-soft)" opacity={.35 * (1 - tail)}/>
        {Array.from({length: 24}, (_, i) => {
          const a = i * 2.399 + frame * .007;
          const r = 38 + (i % 7) * 9;
          return <circle key={i} cx={focusX + Math.cos(a) * r} cy={focusY + Math.sin(a) * r * .65} r={i % 3 === 0 ? 2.8 : 1.6} fill={P.gold} opacity={.22 + Math.sin(frame * .045 + i) * .13}/>;
        })}
      </g>
      <g opacity={ease(frame, 345, 40)}>
        <path d="M1468 355 H1650 M1637 347 L1650 355 L1637 363" fill="none" stroke={P.gold} strokeWidth="2"/>
        <text x="1455" y="365" textAnchor="end" fill={P.gold} fontFamily={SANS} fontSize="29">位置向上 · 音高升高</text>
      </g>
      <g opacity={ease(frame, 387, 32)}>
        <line x1="540" y1="805" x2="720" y2="805" stroke={P.gold} strokeWidth="1" opacity=".6"/>
        <text x="960" y="815" textAnchor="middle" fontFamily={SANS} fontSize="30" fill={P.ink} letterSpacing="4">具体是什么音？还要看谱号</text>
        <line x1="1200" y1="805" x2="1380" y2="805" stroke={P.gold} strokeWidth="1" opacity=".6"/>
      </g>
    </svg>
  </AbsoluteFill>;
};

export const ClefsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const gap = 40;
  const staffX = 630;
  const trebleY = 370;
  const converge = ease(frame, 225, 75);
  const bassY = mix(660, 610, converge);
  const trebleMiddleC = trebleY + gap * 5;
  const bassMiddleC = bassY - gap;
  const anchorOpacity = ease(frame, 45, 22) * (1 - ease(frame, 174, 28));
  const middleOpacity = ease(frame, 192, 34);
  const united = ease(frame, 294, 34);
  const staffProgress = ease(frame, 10, 58);

  return <AbsoluteFill>
    <SceneHeading frame={frame} eyebrow="04 / CLEFS & MIDDLE C" title="谱号，决定音高" />
    <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <radialGradient id="clef-middle-halo"><stop stopColor={P.gold} stopOpacity=".22"/><stop offset="1" stopColor={P.gold} stopOpacity="0"/></radialGradient>
        <filter id="clef-glow"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      <g opacity={ease(frame, 14, 35)}>
        <Staff x={staffX} y={trebleY} width={1130} gap={gap} progress={staffProgress}/>
        <Staff x={staffX} y={bassY} width={1130} gap={gap} progress={staffProgress}/>
        <line x1={staffX} y1={trebleY} x2={staffX} y2={bassY + 4 * gap} stroke={P.ink} strokeWidth="2" opacity={ease(frame, 43, 27) * .65}/>
        <g opacity={ease(frame, 26, 31)}><Clef kind="treble" x={700} y={trebleY} gap={gap}/><Clef kind="bass" x={700} y={bassY} gap={gap}/></g>
      </g>

      <g opacity={ease(frame, 35, 30)}>
        <text x="132" y="431" fontFamily={SERIF} fontSize="46" fill={P.ink}>高音谱号</text>
        <text x="134" y="480" fontFamily={SANS} fontSize="29" fill={P.muted}>第二线 · G4</text>
        <line x1="134" y1="504" x2="340" y2="504" stroke={P.gold} strokeWidth="2"/>
      </g>
      <g opacity={ease(frame, 82, 30)} transform={`translate(0 ${bassY - 660})`}>
        <text x="132" y="710" fontFamily={SERIF} fontSize="46" fill={P.ink}>低音谱号</text>
        <text x="134" y="759" fontFamily={SANS} fontSize="29" fill={P.muted}>第四线 · F3</text>
        <line x1="134" y1="783" x2="340" y2="783" stroke={P.teal} strokeWidth="2"/>
      </g>

      <g opacity={anchorOpacity}>
        <line x1="630" y1={trebleY + 3 * gap} x2={630 + 1130 * ease(frame, 47, 42)} y2={trebleY + 3 * gap} stroke={P.gold} strokeWidth="5" opacity=".75"/>
        <circle cx="1090" cy={trebleY + 3 * gap} r={34 + Math.sin(frame * .06) * 4} fill="none" stroke={P.gold} strokeWidth="1.5" opacity=".6"/>
        <Note x={1090} y={trebleY + 3 * gap} gap={gap} color={P.ink}/>
        <text x="1170" y={trebleY + 3 * gap - 15} fontFamily={SERIF} fontSize="42" fill={P.gold}>G4</text>
        <g opacity={ease(frame, 92, 25)}>
          <line x1="630" y1={bassY + gap} x2={630 + 1130 * ease(frame, 94, 40)} y2={bassY + gap} stroke={P.teal} strokeWidth="5" opacity=".8"/>
          <circle cx="1410" cy={bassY + gap} r={34 + Math.sin(frame * .06 + 2) * 4} fill="none" stroke={P.teal} strokeWidth="1.5" opacity=".6"/>
          <Note x={1410} y={bassY + gap} gap={gap} color={P.ink} stemDown/>
          <text x="1490" y={bassY + gap - 15} fontFamily={SERIF} fontSize="42" fill={P.teal}>F3</text>
        </g>
      </g>

      <g opacity={middleOpacity}>
        <ellipse cx="1240" cy="570" rx={160 + converge * 150} ry="94" fill="url(#clef-middle-halo)"/>
        <path d={`M1090 ${trebleMiddleC} C1200 ${trebleMiddleC} 1290 ${bassMiddleC} 1400 ${bassMiddleC}`} fill="none" stroke={P.gold} strokeWidth="1.7" strokeDasharray="5 9" opacity=".55"/>
        <line x1="1054" y1={trebleMiddleC} x2="1126" y2={trebleMiddleC} stroke={P.ink} strokeWidth="2.7"/>
        <line x1="1374" y1={bassMiddleC} x2="1446" y2={bassMiddleC} stroke={P.ink} strokeWidth="2.7"/>
        <Note x={1090} y={trebleMiddleC} gap={gap} color={P.gold}/>
        <Note x={1410} y={bassMiddleC} gap={gap} color={P.gold} stemDown/>
        <text x="992" y={trebleMiddleC + 10} textAnchor="end" fontFamily={SANS} fontSize="28" fill={P.ink}>下加一线</text>
        <text x="1502" y={bassMiddleC + 10} fontFamily={SANS} fontSize="28" fill={P.ink}>上加一线</text>
        <g opacity={united}>
          <rect x="1202" y="541" width="97" height="58" rx="29" fill={P.paper}/>
          <text x="1250" y="583" textAnchor="middle" fontFamily={SERIF} fontSize="42" fill={P.gold}>C4</text>
          <text x="1250" y="511" textAnchor="middle" fontFamily={SANS} fontSize="30" letterSpacing="4" fill={P.ink}>同一个中央 C</text>
          <path d="M1178 570 l-12 -7 m12 7 l-12 7 M1322 570 l12 -7 m-12 7 l12 7" fill="none" stroke={P.gold} strokeWidth="1.5"/>
          {Array.from({length: 18}, (_, i) => {
            const a = i * 2.399 + frame * .004;
            return <circle key={i} cx={1250 + Math.cos(a) * (170 + (i % 3) * 16)} cy={570 + Math.sin(a) * 56} r={i % 3 === 0 ? 2.5 : 1.5} fill={P.gold} opacity={.18 + .15 * Math.sin(frame * .035 + i)}/>;
          })}
        </g>
      </g>
    </svg>
  </AbsoluteFill>;
};
