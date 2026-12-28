import Svg, { Circle, Path } from 'react-native-svg';

// Stroke icons on a 24×24 grid.
const shapes = {
  back: <Path d="M9 5l7 7-7 7" />,
  next: <Path d="M15 5l-7 7 7 7" />,
  phone: (
    <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
  ),
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <Path d="M7 7l10 10M17 7L7 17" />,
  edit: (
    <Path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20zM14 6.5l3.5 3.5" />
  ),
  cake: (
    <Path d="M4 20h16M5 20v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 15.5c1.2 1.2 2.3 1.2 3.5 0s2.3-1.2 3.5 0 2.3 1.2 3.5 0 2.3-1.2 3.5 0M12 11V8M12 5v-.5" />
  ),
  gift: (
    <Path d="M4 9h16v4H4zM5.5 13V20.5h13V13M12 9v11.5M12 9C8 9 6.5 7.5 7 5.5S10.5 3.5 12 9c1.5-5.5 4.5-5.5 5-3.5S16 9 12 9z" />
  ),
  download: <Path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
  trash: <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />,
  alert: <Path d="M12 4 2.8 19.5h18.4zM12 10v4M12 17v.1" />,
  clock: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  copy: (
    <Path d="M9 9h10v11H9zM15 9V5a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
  ),
  image: (
    <>
      <Path d="M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5 5 5" />
      <Circle cx="15.5" cy="9" r="1.3" />
    </>
  ),
  key: (
    <>
      <Circle cx="8" cy="15.5" r="4" />
      <Path d="M11 12.5 19.5 4M16 7.5l3 3" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  flip: (
    <Path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5" />
  ),
  camera: (
    <>
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx="12" cy="13" r="3.5" />
    </>
  ),
  home: (
    <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
  ),
  people: (
    <>
      <Circle cx="9" cy="8" r="3.5" />
      <Path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14.2A6.5 6.5 0 0 1 21.5 20" />
    </>
  ),
  chart: <Path d="M4 20h16M7 16v-4M12 16V7M17 16v-6" />,
  person: (
    <>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  book: (
    <Path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5zM5 19.5A2.5 2.5 0 0 0 7.5 22H19" />
  ),
  logout: (
    <Path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
  ),
  shield: <Path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />,
  eye: (
    <>
      <Path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
      <Circle cx="12" cy="12" r="3" />
    </>
  ),
};

export type IconName = keyof typeof shapes;

type Props = {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 22, color, strokeWidth = 2 }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </Svg>
  );
}
