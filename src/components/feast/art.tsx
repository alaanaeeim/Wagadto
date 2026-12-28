// The night sky of the feast screens. The church and the gift box are images
// made from a 3D model: see tools/feast-card.
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export const gold = {
  light: '#FFF1C2',
  main: '#F2C75C',
  mid: '#D69A2D',
  dark: '#8F5B12',
};

export type Palette = {
  mid: string;
  glow: string;
};

/** The color of each gift, as on its card. */
const palettes: Record<number, Palette> = {
  5: {
    mid: '#0A6458',
    glow: '#BFF3DF',
  },
  10: {
    mid: '#A82318',
    glow: '#FFD9B8',
  },
  20: {
    mid: '#47279A',
    glow: '#D9D2FF',
  },
};

export const paletteOf = (value: number) => palettes[value] ?? palettes[20];

const round = (n: number) => Math.round(n * 100) / 100;
const at = (cx: number, cy: number, r: number, angle: number) =>
  `${round(cx + r * Math.sin(angle))} ${round(cy - r * Math.cos(angle))}`;

/** A star with sharp rays; `lengths` repeat around it, starting upward. */
function rays(cx: number, cy: number, lengths: number[], waist: number) {
  const step = (Math.PI * 2) / lengths.length;
  return (
    lengths
      .map(
        (length, i) =>
          `${i ? 'L' : 'M'}${at(cx, cy, length, i * step)}L${at(
            cx,
            cy,
            waist,
            (i + 0.5) * step,
          )}`,
      )
      .join('') + 'z'
  );
}

// Stars in the sky: x, y, size. Fixed, so a card always looks the same.
const SKY = [
  [22, 30, 0.7],
  [36, 52, 0.45],
  [54, 24, 0.55],
  [66, 44, 0.4],
  [30, 78, 0.55],
  [20, 104, 0.4],
  [38, 118, 0.35],
  [146, 22, 0.6],
  [134, 46, 0.4],
  [168, 36, 0.75],
  [180, 62, 0.45],
  [164, 80, 0.5],
  [178, 108, 0.6],
  [22, 142, 0.6],
  [181, 146, 0.4],
  [26, 176, 0.4],
  [175, 180, 0.55],
  [84, 22, 0.35],
  [118, 26, 0.35],
];

const HOUSES =
  'M0 262V246H14V238H20C20 231 34 231 34 238H40V244H54V234H62V228H76V240H88V233C88 224 106 224 106 233V240H120V230H134V236H142C142 228 158 228 158 236H166V242H180V234H190V244H200V300H0z';
const HILL = 'M0 256C34 238 66 250 100 248C138 246 164 236 200 250V300H0z';

/** The star of Bethlehem, with its long ray pointing down. */
export function Star({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="-50 -50 100 120">
      <Defs>
        <RadialGradient
          id="halo"
          cx="0"
          cy="0"
          r="46"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="0.25" stopColor={gold.light} stopOpacity="0.55" />
          <Stop offset="1" stopColor={gold.light} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle r={46} fill="url(#halo)" />
      <Path
        d={rays(0, 0, [46, 17, 36, 17, 68, 17, 36, 17], 5.5)}
        fill={gold.light}
      />
      <Path d={rays(0, 0, [24, 8, 20, 8, 34, 8, 20, 8], 3)} fill="#FFFFFF" />
    </Svg>
  );
}

/** Night sky with stars and Bethlehem below, for whole screens. */
export function NightSky({ houses = true }: { houses?: boolean }) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 200 300"
      preserveAspectRatio="xMidYMax slice"
    >
      <Defs>
        <LinearGradient id="night" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E1448" />
          <Stop offset="0.6" stopColor="#2A2F7C" />
          <Stop offset="1" stopColor="#6A5AA6" />
        </LinearGradient>
      </Defs>
      <Rect width="200" height="300" fill="url(#night)" />
      <G fill={gold.light}>
        {SKY.map(([x, y, r]) => (
          <G key={`${x} ${y}`}>
            <Path
              d={rays(x, y, [r * 3, r * 2, r * 3, r * 2], r * 0.5)}
              opacity={0.85}
            />
            <Circle cx={200 - x} cy={y + 96} r={r * 0.9} opacity={0.4} />
          </G>
        ))}
      </G>
      {houses ? (
        <>
          <Path d={HOUSES} fill="#1D2263" />
          <Path d={HILL} fill="#363C88" />
        </>
      ) : null}
    </Svg>
  );
}

/** Soft light that comes out of the box as it opens. */
export function Glow({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <RadialGradient
          id="glow"
          cx="100"
          cy="100"
          r="100"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
          <Stop offset="0.35" stopColor={color} stopOpacity="0.8" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx="100" cy="100" r="100" fill="url(#glow)" />
    </Svg>
  );
}
