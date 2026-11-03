import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {P, SANS, ease} from './design';
import {OpeningScene, SoundScene, KeyboardScene, ClosingScene} from './scenes/OpeningScenes';
import {StaffScene, ClefsScene} from './scenes/NotationScenes';
import {RhythmScene, MelodyScene} from './scenes/RhythmScenes';

const PARTS = [
  {from:0, duration:270, chapter:'序 · 声音有形', caption:'音乐的秘密，是让空气振动，再把振动写成秩序。'},
  {from:270, duration:360, chapter:'壹 · 声音的高低', caption:'声音有高低：振动越快，听起来越高；振动越慢，听起来越低。'},
  {from:630, duration:450, chapter:'贰 · 七个自然音', caption:'钢琴白键依次是 Do、Re、Mi、Fa、Sol、La、Si；随后，Do 在更高的音区重现。'},
  {from:1080, duration:510, chapter:'叁 · 五线谱', caption:'音符写在线或间上。位置越高，音高越高；往上每一格，唱名顺行一步。'},
  {from:1590, duration:450, chapter:'肆 · 谱号与中央 C', caption:'谱号确定音名：高音谱号第二线为 G4，低音谱号第四线为 F3；两谱中央 C 是同一个 C4。'},
  {from:2040, duration:510, chapter:'伍 · 音符的时值', caption:'在 4/4 拍、四分音符为一拍时：四个四分、两个二分或一个全音，正好一小节。'},
  {from:2550, duration:480, chapter:'终章 · 读出一段旋律', caption:'《小星星》前两句，只用 Do、Re、Mi、Fa、Sol、La；唱名、谱面与节拍共同写出旋律。'},
  {from:3030, duration:210, chapter:'尾声 · 把声音写成光', caption:'读懂位置，读懂时值；让每一个音，都找到它的光。'},
];

const FILM_FONTS = `
  @font-face{font-family:FilmSans;src:url('${staticFile('fonts/NotoSansCJKsc-Regular.otf')}') format('opentype');font-style:normal;font-weight:400;font-display:block}
  @font-face{font-family:Bravura;src:url('${staticFile('fonts/Bravura.otf')}') format('opentype');font-style:normal;font-weight:normal;font-display:block}
`;

const FRAMES = [
  {from:0, duration:270, Component:OpeningScene},
  {from:270, duration:360, Component:SoundScene},
  {from:630, duration:450, Component:KeyboardScene},
  {from:1080, duration:510, Component:StaffScene},
  {from:1590, duration:450, Component:ClefsScene},
  {from:2040, duration:510, Component:RhythmScene},
  {from:2550, duration:480, Component:MelodyScene},
  {from:3030, duration:210, Component:ClosingScene},
];

const FilmPaper: React.FC = () => {
  const frame=useCurrentFrame();
  const {durationInFrames}=useVideoConfig();
  const [fontHandle]=useState(()=>delayRender('Load Chinese and music fonts'));
  useEffect(()=>{
    let active=true;
    Promise.all([
      document.fonts.load('400 32px FilmSans'),
      document.fonts.load('160px Bravura', '\uE050\uE062'),
    ]).then(()=>{if(active) continueRender(fontHandle);});
    return ()=>{active=false;};
  },[fontHandle]);
  const partIndex=PARTS.findIndex((part)=>frame>=part.from&&frame<part.from+part.duration);
  const part=PARTS[Math.max(0,partIndex)];
  const local=frame-part.from;
  const startAlpha=ease(local,5,18);
  const endAlpha=1-ease(local,part.duration-24,20);
  const progress=frame/(durationInFrames-1);
  const displayNumber=partIndex===0?'序':String(partIndex).padStart(2,'0');
  return (
    <>
      <style>{FILM_FONTS}</style>
      <AbsoluteFill style={{backgroundColor:P.paper}}/>
      <AbsoluteFill style={{
        backgroundImage:`radial-gradient(ellipse 65% 58% at 50% 42%, rgba(255,251,240,.68) 0%, rgba(244,236,220,.08) 72%, transparent 100%), radial-gradient(ellipse 38% 67% at ${48+4*Math.sin(frame/400)}% 36%, rgba(118,168,164,.095), transparent 80%)`,
        opacity:1,
      }}/>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0,pointerEvents:'none'}}>
        <defs><linearGradient id="frame-line" x1="0" x2="1"><stop stopColor={P.teal} stopOpacity=".2"/><stop offset=".5" stopColor={P.gold} stopOpacity=".6"/><stop offset="1" stopColor={P.teal} stopOpacity=".2"/></linearGradient></defs>
        <rect x="27" y="27" width="1866" height="1026" rx="21" fill="none" stroke="url(#frame-line)" strokeWidth="1.2" opacity=".72"/>
        <path d="M71 120 H213 M1707 120 H1849" stroke={P.gold} strokeWidth="1" opacity=".45"/>
        {[...Array(28)].map((_,i)=><circle key={i} cx={96+(i*211)%1728} cy={134+(i*151)%803} r={i%4===0?1.4:1} fill={i%3?P.gold:P.teal} opacity={0.1+0.065*(1+Math.sin(frame/83+i*2.1))}/>)}
      </svg>
      <div style={{position:'absolute',left:77,top:71,color:P.muted,fontFamily:SANS,fontSize:20,letterSpacing:4,opacity:.78}}>NOTES IN MOTION</div>
      <div style={{position:'absolute',right:77,top:70,color:P.gold,fontFamily:SANS,fontSize:20,letterSpacing:4,opacity:.8}}>无脑识谱 · 乐理小片</div>
      {FRAMES.map(({from,duration,Component},index)=><Sequence key={from} from={from} durationInFrames={duration} name={PARTS[index].chapter}><Component/></Sequence>)}
      <Audio src={staticFile('audio/score.wav')} volume={0.76}/>
      <div style={{position:'absolute',left:0,right:0,bottom:0,height:236,background:'linear-gradient(0deg, rgba(244,236,220,.98) 0%, rgba(244,236,220,.93) 66%, rgba(244,236,220,0) 100%)'}}/>
      <div style={{position:'absolute',left:95,right:95,bottom:64,opacity:startAlpha*endAlpha,transform:`translateY(${14*(1-startAlpha*endAlpha)}px)`}}>
        <div style={{display:'flex',alignItems:'center',gap:18,marginBottom:16,fontFamily:SANS}}>
          <div style={{width:33,height:1,background:P.gold}}/>
          <div style={{fontSize:19,letterSpacing:5,color:P.gold}}>{displayNumber}　{part.chapter}</div>
        </div>
        <div style={{fontFamily:SANS,fontSize:32,lineHeight:1.6,fontWeight:500,letterSpacing:1.5,color:P.ink,textShadow:'0 2px 15px rgba(244,236,220,.72)'}}>{part.caption}</div>
      </div>
      <div style={{position:'absolute',left:95,right:95,bottom:35,height:2,background:'rgba(24,63,64,.14)'}}/>
      <div style={{position:'absolute',left:95,bottom:31,width:`${Math.max(0.5,100*progress)}%`,maxWidth:'calc(100% - 190px)',height:2,background:P.gold,transformOrigin:'left center',boxShadow:'0 0 10px rgba(186,141,67,.3)'}}/>
    </>
  );
};

export const MainFilm: React.FC=()=> <AbsoluteFill style={{fontFamily:SANS,overflow:'hidden'}}><FilmPaper/></AbsoluteFill>;
