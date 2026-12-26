// Illustrations from the design, drawn with react-native-svg.
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  Rect,
} from 'react-native-svg';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

/** Church with a dome and cross, a servant and a child in its door. */
export function ChurchArt({ width = 390, height = 262 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 390 262">
      <G transform="translate(41.4 -4) scale(0.3)">
        <Path
          d="M512 112v160M456 166h112"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={40}
          strokeLinecap="round"
        />
        <Path
          d="M314 440c0-120 88-190 198-190s198 70 198 190z"
          fill={colors.gold}
        />
        <Path
          d="M176 470a62 66 0 0 1 124 0zM724 470a62 66 0 0 1 124 0z"
          fill={colors.gold}
        />
        <Path d="M176 488h124v-30h424v30h124v392H176z" fill={colors.gold} />
        <Path
          d="M314 438h396v22H314zM176 468h124v22H176zM724 468h124v22H724z"
          fill={colors.goldDeep}
        />
        <Path d="M302 880V694a210 210 0 0 1 420 0v186z" fill={colors.cream} />
        <G fill={colors.teal}>
          <Circle cx="446" cy="622" r="58" />
          <Path d="M356 880V782a90 90 0 0 1 180 0v98z" />
          <Circle cx="610" cy="716" r="46" />
          <Path d="M544 880v-36a66 66 0 0 1 132 0v36z" />
        </G>
      </G>
    </Svg>
  );
}

/** The child's saved photo (small portrait). */
export function KidPortrait({ width = 96, height = 112, radius = 18 }) {
  return (
    <View style={[styles.portrait, { width, height, borderRadius: radius }]}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 96 112"
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect width="96" height="112" fill={colors.gold} />
        <Path d="M10 112c2-22 18-30 38-30s36 8 38 30z" fill={colors.teal} />
        <Path d="M40 70h16v16a8 8 0 0 1-16 0z" fill="#C98B62" />
        <Ellipse cx="48" cy="52" rx="22" ry="25" fill="#DDA077" />
        <Path
          d="M25 50c-3-24 10-32 24-32s25 9 22 32c-3-9-6-13-10-16-10 4-24 3-30 1-3 4-5 9-6 15z"
          fill="#2B1D16"
        />
        <Circle cx="40" cy="54" r="2.6" fill="#2B1D16" />
        <Circle cx="56" cy="54" r="2.6" fill="#2B1D16" />
        <Path
          d="M40 64c4 5 12 5 16 0"
          fill="none"
          stroke="#7A4028"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/** A child's face as the camera sees it. */
function Face() {
  return (
    <>
      <Path d="M168 248h54v52a27 27 0 0 1-54 0z" fill="#C98B62" />
      <Ellipse cx="195" cy="182" rx="74" ry="86" fill="#DDA077" />
      <Path
        d="M118 178c-12-84 34-110 80-110s84 32 74 110c-8-28-16-44-32-54-34 14-76 12-96 4-14 12-22 28-26 50z"
        fill="#2B1D16"
      />
      <Circle cx="168" cy="190" r="7" fill="#2B1D16" />
      <Circle cx="222" cy="190" r="7" fill="#2B1D16" />
      <Path
        d="M195 198l5 18-9 2"
        fill="none"
        stroke="#B0704A"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

const CORNERS =
  'M92 92V66a16 16 0 0 1 16-16h26M256 50h26a16 16 0 0 1 16 16v26M298 256v26a16 16 0 0 1-16 16h-26M134 298h-26a16 16 0 0 1-16-16v-26';

/**
 * Camera view while taking attendance. `matched`: the face was recognized
 * (white frame and a check); `unsure`: the app is not sure (gold frame).
 */
export function CameraScene({ state }: { state: 'matched' | 'unsure' }) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 390 392"
      preserveAspectRatio="xMidYMid slice"
    >
      <Rect width="390" height="392" fill="#A9C4C1" />
      <Rect x="250" width="140" height="392" fill="#9AB8B5" />
      <Rect x="276" y="40" width="86" height="120" rx="6" fill="#D5E3E1" />
      <Path d="M50 392c4-74 64-98 145-98s141 24 145 98z" fill={colors.teal} />
      <Face />
      <Path
        d="M172 234c13 14 33 14 46 0"
        fill="none"
        stroke="#7A4028"
        strokeWidth={6}
        strokeLinecap="round"
      />
      {state === 'matched' ? (
        <>
          <Path
            d={CORNERS}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <Circle
            cx="298"
            cy="60"
            r="27"
            fill={colors.teal}
            stroke="#FFFFFF"
            strokeWidth={5}
          />
          <Path
            d="M286 61l9 9 16-18"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={5.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <Path
          d={CORNERS}
          fill="none"
          stroke={colors.gold}
          strokeWidth={7}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

/** Camera preview while saving a new child's photos, with the face guide. */
export function CaptureScene() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 350 400"
      preserveAspectRatio="xMidYMid slice"
    >
      <Rect width="350" height="400" fill="#8FB3B0" />
      <Rect width="120" height="400" fill="#9DBFBC" />
      <Path d="M40 400c4-70 60-92 135-92s131 22 135 92z" fill="#E9EFEF" />
      <Path d="M150 262h52v52a26 26 0 0 1-52 0z" fill="#C98B62" />
      <Ellipse cx="175" cy="196" rx="74" ry="86" fill="#DDA077" />
      <Path
        d="M98 194c-12-86 36-112 82-112s84 32 72 112c-6-28-14-46-28-58-34 14-78 12-100 4-12 14-20 32-26 54z"
        fill="#2B1D16"
      />
      <Circle cx="162" cy="204" r="7" fill="#2B1D16" />
      <Circle cx="212" cy="204" r="7" fill="#2B1D16" />
      <Path
        d="M190 210l8 20-10 3"
        fill="none"
        stroke="#B0704A"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M164 248c12 13 32 13 42 0"
        fill="none"
        stroke="#7A4028"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Path
        fillRule="evenodd"
        d="M0 0h350v400H0zM175 58c62 0 104 52 104 130s-42 134-104 134S71 266 71 188 113 58 175 58z"
        fill={colors.camera}
        fillOpacity={0.55}
      />
      <Path
        d="M175 58c62 0 104 52 104 130s-42 134-104 134S71 266 71 188 113 58 175 58z"
        fill="none"
        stroke={colors.gold}
        strokeWidth={5}
      />
    </Svg>
  );
}

/** The child's photo inside a church arch, with the "present" check. */
export function PresentArt({
  width = 390,
  height = 430,
}: {
  width?: number | string;
  height?: number | string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 390 430">
      <Defs>
        <ClipPath id="arch">
          <Path d="M90 398V195a105 105 0 0 1 210 0v203z" />
        </ClipPath>
      </Defs>
      <Path
        d="M30 398V195a165 165 0 0 1 330 0v203"
        fill="none"
        stroke="#1F726E"
        strokeWidth={3}
      />
      <Path
        d="M60 398V195a135 135 0 0 1 270 0v203"
        fill="none"
        stroke="#3A8C86"
        strokeWidth={3}
      />
      <Path d="M90 398V195a105 105 0 0 1 210 0v203z" fill={colors.gold} />
      <G clipPath="url(#arch)">
        <G transform="translate(39 95) scale(0.8)">
          <Path
            d="M50 392c4-74 64-98 145-98s141 24 145 98z"
            fill={colors.tealBright}
          />
          <Face />
          <Path
            d="M168 230c14 20 40 20 54 0z"
            fill="#FFFFFF"
            stroke="#7A4028"
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </G>
      </G>
      <Circle
        cx="195"
        cy="394"
        r="32"
        fill="#FFFFFF"
        stroke={colors.teal}
        strokeWidth={7}
      />
      <Path
        d="M181 395l10 10 19-21"
        fill="none"
        stroke={colors.teal}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  portrait: { overflow: 'hidden' },
});
