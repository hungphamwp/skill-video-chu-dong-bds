import { continueRender, delayRender, staticFile } from 'remotion';

const DS: [string, string, FontFaceDescriptors?][] = [
  ['Anton', 'font/Anton-Regular.ttf'],
  ['Mont', 'font/Montserrat[wght].ttf', { weight: '100 900' }],
  ['MontI', 'font/Montserrat-Italic[wght].ttf', { weight: '100 900', style: 'italic' }],
  ['Baloo', 'font/Baloo2[wght].ttf', { weight: '400 800' }],
  ['Vibes', 'font/GreatVibes-Regular.ttf'],
  ['Dancing', 'font/DancingScript[wght].ttf', { weight: '400 700' }],
  ['BVP', 'font/BeVietnamPro-Medium.ttf', { weight: '500' }],
  ['BVP', 'font/BeVietnamPro-SemiBold.ttf', { weight: '600' }],
  ['BVP', 'font/BeVietnamPro-Bold.ttf', { weight: '700' }],
];

let daNap = false;
export const napFont = () => {
  if (daNap || typeof window === 'undefined') return;
  daNap = true;
  const h = delayRender('font');
  Promise.all(
    DS.map(([ten, f, d]) => {
      const ff = new FontFace(ten, `url("${staticFile(f)}")`, d);
      return ff.load().then((x) => document.fonts.add(x));
    }),
  ).then(() => continueRender(h));
};

export const HO = {
  anton: "'Anton', sans-serif",
  mont: "'Mont', sans-serif",
  montNghieng: "'MontI', sans-serif",
  baloo: "'Baloo', sans-serif",
  vibes: "'Vibes', cursive",
  dancing: "'Dancing', cursive",
  sans: "'BVP', sans-serif",
};
