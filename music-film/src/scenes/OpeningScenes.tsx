import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {P, SANS, SERIF, ease} from '../design';
import {Note, Staff} from '../components/Score';

const Dust: React.FC<{frame: number}> = ({frame}) => (
  <g>
    {Array.from({length: 48}, (_, i) => {
      const angle = i * 2.399 + frame * 0.003;
      const radius = 65 + (i % 12) * 24;
      const x = 960 + Math.cos(angle) * radius * (1 + Math.sin(frame / 85 + i) * 0.025);
      const y = 531 + Math.sin(angle) * radius * 0.54;
      const sparkle = 0.34 + 0.35 * (1 + Math.sin(frame / 17 + i * 1.8));
      return <circle key={i} cx={x} cy={y} r={i % 7 === 0 ? 3 : 1.45} fill={i % 4 === 0 ? P.teal : P.gold} opacity={sparkle}/>;
    })}
  </g>
);

export const OpeningScene: React.FC = () => {
  const f = useCurrentFrame();
  const unfold = ease(f, 28, 100);
  const halo = 1 + Math.sin(f * 0.046) * 0.018;
  const sheen = interpolate(f, [105, 180, 255], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const notes = [
    {x: 475, y: 605, delay: 72},
    {x: 650, y: 540, delay: 85},
    {x: 825, y: 474, delay: 98},
    {x: 1000, y: 418, delay: 110},
    {x: 1175, y: 366, delay: 122},
    {x: 1350, y: 300, delay: 134},
    {x: 1525, y: 245, delay: 146},
  ];
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="open-lumen">
            <stop offset="0" stopColor={P.cream} stopOpacity=".96"/>
            <stop offset=".4" stopColor={P.teal} stopOpacity=".18"/>
            <stop offset="1" stopColor={P.gold} stopOpacity="0"/>
          </radialGradient>
          <linearGradient id="open-path" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor={P.teal}/><stop offset=".54" stopColor={P.gold}/><stop offset="1" stopColor={P.ink}/>
          </linearGradient>
        </defs>
        <g transform={`translate(960 500) scale(${halo}) translate(-960 -500)`}>
          <ellipse cx="960" cy="500" rx="515" ry="365" fill="url(#open-lumen)" opacity=".63"/>
          {Array.from({length: 12}, (_, i) => <ellipse key={i} cx="960" cy="500" rx={120 + i * 47} ry={50 + i * 24} transform={`rotate(${-24 + i * 4} 960 500)`} fill="none" stroke={i % 3 === 0 ? P.gold : P.teal} strokeWidth="1" opacity={0.035 + 0.02 * Math.sin(f / 31 + i)}/>)}
          <Dust frame={f}/>
        </g>

        <g opacity={ease(f, 47, 40)}>
          {[0,1,2,3,4].map((i) => <line key={i} x1={410 + 18 * Math.sin(f/45+i)} y1={610+i*35} x2={1520} y2={390+i*35} stroke={P.ink} strokeWidth="1.8" opacity=".55"/>)}
          <path d="M410 610 C650 608 770 382 971 425 S1260 354 1520 250" fill="none" stroke="url(#open-path)" strokeWidth="3" pathLength="1" strokeDasharray="1" strokeDashoffset={1-unfold}/>
          {notes.map(({x,y,delay},i) => <g key={x} opacity={ease(f,delay,28)}>
            <circle cx={x} cy={y} r={33+Math.sin(f/12+i)*3} fill="none" stroke={P.gold} strokeWidth="1.2" opacity=".48"/>
            <Note x={x} y={y} gap={27} color={i===6?P.gold:P.ink} stem={false}/>
          </g>)}
          <rect x={390+unfold*600} y="260" width="260" height="410" fill="url(#open-lumen)" opacity={sheen*.22} transform={`rotate(26 ${390+unfold*600} 260)`}/>
        </g>
        <g opacity={ease(f, 13, 36)}>
          <text x="960" y="728" textAnchor="middle" fontFamily={SANS} fontSize="23" letterSpacing="11" fill={P.gold}>A LITTLE BOOK OF MUSICAL SIGHT</text>
          <text x="960" y="820" textAnchor="middle" fontFamily={SERIF} fontSize="94" fontWeight="600" letterSpacing="13" fill={P.ink}>把声音，写成光</text>
          <text x="960" y="873" textAnchor="middle" fontFamily={SANS} fontSize="30" letterSpacing="7" fill={P.muted}>一支关于音乐与识谱的短片</text>
          <line x1="775" y1="909" x2="1145" y2="909" stroke={P.gold} strokeWidth="1.4" opacity=".62"/>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const sine = (cx: number, cy: number, width: number, cycles: number, phase: number) =>
  Array.from({length: 240}, (_, i) => {
    const x = cx + (i / 239) * width;
    const y = cy - Math.sin((i / 239) * cycles * Math.PI * 2 + phase) * (24 + 8 * Math.sin(i * 0.048));
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

export const SoundScene: React.FC = () => {
  const f = useCurrentFrame();
  const phase = f * 0.095;
  const reveal = ease(f, 55, 95);
  const hz = f > 150 ? 13 : 4;
  const frequencyChange = ease(f, 145, 45);
  const upperPath = sine(340, 550, 1240, 4 + 9 * frequencyChange, phase);
  const lowerPath = sine(340, 740, 1240, 2.3 + 1.3 * frequencyChange, phase * .68);
  const progress = Math.min(1, f / 70);
  return (
    <AbsoluteFill>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>
        <defs>
          <linearGradient id="wave-bright" x1="0" x2="1"><stop stopColor={P.teal}/><stop offset=".48" stopColor={P.gold}/><stop offset="1" stopColor={P.ink}/></linearGradient>
          <filter id="wave-glow"><feGaussianBlur stdDeviation="8"/></filter>
          <radialGradient id="wave-orbit"><stop stopColor={P.gold} stopOpacity=".14"/><stop offset="1" stopColor={P.gold} stopOpacity="0"/></radialGradient>
        </defs>
        <ellipse cx="960" cy="640" rx="800" ry="330" fill="url(#wave-orbit)" opacity=".8"/>
        <g opacity={ease(f,24,42)}>
          <text x="960" y="260" textAnchor="middle" fontFamily={SERIF} fontSize="70" fill={P.ink}>音乐，从空气的振动开始</text>
          <text x="960" y="313" textAnchor="middle" fontFamily={SANS} fontSize="28" letterSpacing="3" fill={P.muted}>同一个 Do · 不同的音高</text>
          <circle cx="418" cy="547" r="4" fill={P.gold}/>
          <text x="331" y="478" fontFamily={SERIF} fontSize="34" fill={P.teal}>慢振动 · 音较低</text>
          <circle cx="1510" cy="547" r="4" fill={P.gold}/>
          <text x="1450" y="478" fontFamily={SERIF} fontSize="34" fill={P.gold}>快振动 · 音较高</text>
        </g>
        <line x1="340" y1="550" x2="1580" y2="550" stroke={P.teal} strokeWidth="9" filter="url(#wave-glow)" opacity=".14"/>
        <path d={upperPath} pathLength="1" fill="none" stroke="url(#wave-bright)" strokeWidth="4" strokeDasharray="1" strokeDashoffset={1-progress} opacity={reveal}/>
        <path d={lowerPath} pathLength="1" fill="none" stroke={P.teal} strokeWidth="2" strokeDasharray="1" strokeDashoffset={1-ease(f,102,90)} opacity=".53"/>
        <g opacity={ease(f,55,40)}>
          {Array.from({length:Math.max(1,hz)},(_,i)=>{
            const x=430+i*(1070/Math.max(1,hz-1));
            const y=550-Math.sin((i/Math.max(1,hz-1))*Math.PI*2+phase)*95;
            const pulse=1+Math.sin(f*.12+i)*.1;
            return <g key={i}><circle cx={x} cy={y} r={17*pulse} fill={P.gold} opacity=".12"/><circle cx={x} cy={y} r={4} fill={i%2?P.teal:P.gold}/><circle cx={x} cy={y} r={12+8*Math.sin(f*.06+i)*Math.sin(f*.06+i)} fill="none" stroke={P.gold} opacity=".43"/></g>;
          })}
        </g>
        <g opacity={ease(f,245,30)}>
          <text x="960" y="844" textAnchor="middle" fontFamily={SANS} fontSize="27" fill={P.muted}>频率越高，音高越高</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const NATURAL = ['Do','Re','Mi','Fa','Sol','La','Si','Do'];
const KEY_W = 122;
const KEY_X = 472;
const KEY_Y = 457;
const KEY_H = 300;

export const KeyboardScene: React.FC = () => {
  const f=useCurrentFrame();
  const beat=(f-120)/22.5;
  const active=Math.floor(beat);
  const playing=beat>=0&&beat<NATURAL.length;
  const side=interpolate(f,[0,450],[-24,18],{extrapolateRight:'clamp'});
  const alpha=ease(f,20,35);
  const blackAfter=[0,1,3,4,5];
  return (
    <AbsoluteFill>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>
        <defs>
          <linearGradient id="key-ivory" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffdf7"/><stop offset=".8" stopColor="#e9dfcb"/><stop offset="1" stopColor="#d0c4ad"/></linearGradient>
          <linearGradient id="key-lit" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffdf4"/><stop offset=".5" stopColor="#e7cb8c"/><stop offset="1" stopColor={P.gold}/></linearGradient>
          <linearGradient id="key-frame" x1="0" x2="0" y2="1"><stop stopColor="#365856"/><stop offset="1" stopColor={P.dark}/></linearGradient>
          <filter id="key-glow"><feGaussianBlur stdDeviation="15"/></filter>
        </defs>
        <g opacity={alpha} transform={`translate(${side} 0)`}>
          <text x="960" y="249" textAnchor="middle" fontFamily={SERIF} fontSize="68" fill={P.ink}>七个音名，循环向前</text>
          <text x="960" y="300" textAnchor="middle" fontFamily={SANS} fontSize="28" letterSpacing="5" fill={P.muted}>认识白键 · 听见音阶</text>
          <g transform="translate(0 12)">
            <rect x="437" y={KEY_Y-13} width="1048" height={KEY_H+40} rx="21" fill="url(#key-frame)"/>
            <rect x="440" y={KEY_Y-11} width="1042" height={KEY_H+34} rx="18" fill="none" stroke={P.gold} strokeWidth="1.5" opacity=".65"/>
            {NATURAL.map((name,i)=>{
              const x=KEY_X+i*KEY_W;
              const lit=playing&&active===i;
              return <g key={name+i}>
                {lit&&<rect x={x-6} y={KEY_Y-6} width={KEY_W+12} height={KEY_H+55} rx="13" fill={P.gold} filter="url(#key-glow)" opacity=".34"/>}
                <rect x={x} y={KEY_Y} width={KEY_W-2} height={KEY_H} rx="7" fill={lit?'url(#key-lit)':'url(#key-ivory)'} stroke={lit?P.gold:'#b7ab97'} strokeWidth={lit?3:1.5}/>
                <rect x={x+8} y={KEY_Y+9} width={KEY_W-18} height="5" rx="3" fill={P.cream} opacity={lit?.88:.58}/>
                <text x={x+(KEY_W-2)/2} y={KEY_Y+204} textAnchor="middle" fontFamily={SERIF} fontSize="31" fill={lit?P.ink:P.muted}>{name}</text>
                <text x={x+(KEY_W-2)/2} y={KEY_Y+248} textAnchor="middle" fontFamily={SANS} fontSize="23" fill={P.muted}>{i===7?'Do¹':`第 ${i+1} 音`}</text>
                {lit&&<circle cx={x+(KEY_W-2)/2} cy={KEY_Y+49} r={7} fill={P.cream}/>}
              </g>;
            })}
            {blackAfter.map((keyIndex)=>{
              const x=KEY_X+(keyIndex+1)*KEY_W-30;
              return <g key={keyIndex}><rect x={x} y={KEY_Y-7} width="59" height="167" rx="0 0 8 8" fill="#123033"/><rect x={x+4} y={KEY_Y-2} width="10" height="143" rx="5" fill={P.cream} opacity=".085"/></g>;
            })}
          </g>
          <g>
            <path d="M475 817 H1444" fill="none" stroke={P.teal} strokeWidth="2" strokeDasharray="4 11" opacity=".65"/>
            <text x="960" y="871" textAnchor="middle" fontFamily={SANS} fontSize="30" fill={P.ink}>Do → Re → Mi → Fa → Sol → La → Si → Do</text>
          </g>
          <g opacity={ease(f,328,35)}>
            <text x="960" y="938" textAnchor="middle" fontFamily={SERIF} fontSize="29" fill={P.gold}>同一组音名，在更高或更低的音区再次出现</text>
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const ClosingScene: React.FC=()=>{
  const f=useCurrentFrame();
  const rise=ease(f,16,52);
  const unwind= ease(f,118,58);
  return <AbsoluteFill>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>
      <defs>
        <radialGradient id="close-dawn"><stop stopColor={P.gold} stopOpacity=".23"/><stop offset=".7" stopColor={P.teal} stopOpacity=".07"/><stop offset="1" stopColor={P.paper} stopOpacity="0"/></radialGradient>
        <linearGradient id="close-thread"><stop stopColor={P.teal}/><stop offset=".5" stopColor={P.gold}/><stop offset="1" stopColor={P.ink}/></linearGradient>
      </defs>
      <ellipse cx="960" cy="460" rx="690" ry="390" fill="url(#close-dawn)"/>
      {[0,1,2,3,4].map(i=><path key={i} d={`M235 ${366+i*42} C575 ${290+i*20} 630 ${682-i*17} 965 ${535+i*16} S1440 ${385+i*30} 1690 ${486+i*34}`} fill="none" stroke={i===2?'url(#close-thread)':P.teal} strokeWidth={i===2?2.7:1.1} opacity={i===2?.7:.18} pathLength="1" strokeDasharray="1" strokeDashoffset={1-rise}/>) }
      {[0,1,2,3,4,5,6].map((i)=>{
        const x=475+i*160;
        const y=523+Math.sin(i*.78)*94;
        const visible=ease(f,30+i*11,28)*(1-unwind*.72);
        return <g key={i} opacity={visible}><circle cx={x} cy={y} r="39" fill="none" stroke={P.gold} opacity=".38"/><Note x={x} y={y} gap={29} color={i===6?P.gold:P.ink} stem={false}/><path d={`M${x} ${y+44} v39`} stroke={P.teal} opacity=".35" strokeDasharray="2 9"/></g>;
      })}
      <g opacity={ease(f,29,35)*(1-unwind*.35)}>
        <text x="960" y="727" textAnchor="middle" fontFamily={SANS} fontSize="24" letterSpacing="10" fill={P.gold}>LISTEN · LOOK · UNDERSTAND</text>
        <text x="960" y="817" textAnchor="middle" fontFamily={SERIF} fontSize="70" letterSpacing="9" fill={P.ink}>当每个音，都找到位置</text>
        <text x="960" y="877" textAnchor="middle" fontFamily={SERIF} fontSize="44" letterSpacing="13" fill={P.teal}>音乐便有了光。</text>
        <line x1="786" x2="1134" y1="917" y2="917" stroke={P.gold} strokeWidth="1.3"/>
        <text x="960" y="958" textAnchor="middle" fontFamily={SANS} fontSize="20" letterSpacing="5" fill={P.muted}>一堂轻轻的乐理课 · 108 秒</text>
      </g>
    </svg>
  </AbsoluteFill>;
};
