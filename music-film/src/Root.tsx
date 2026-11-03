import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {MainFilm} from './MainFilm';

const RemotionRoot: React.FC=()=> (
  <Composition id="MusicTheoryFilm" component={MainFilm} width={1920} height={1080} fps={30} durationInFrames={3240}/>
);

registerRoot(RemotionRoot);
