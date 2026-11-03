export const P = {
  paper: '#f4ecdc',
  ink: '#183f40',
  gold: '#ba8d43',
  teal: '#76a8a4',
  muted: '#687a76',
  cream: '#fffbf0',
  dark: '#102b30',
};

export const SERIF = 'Noto Serif SC, Songti SC, serif';
export const SANS = 'FilmSans, Microsoft YaHei, sans-serif';

export const ease = (frame: number, start: number, duration: number) => {
  const x = Math.max(0, Math.min(1, (frame - start) / duration));
  return x * x * (3 - 2 * x);
};

export const enter = (frame: number, delay = 0) => {
  const progress = ease(frame, delay, 24);
  return {opacity: progress, transform: `translateY(${18 * (1 - progress)}px)`};
};
