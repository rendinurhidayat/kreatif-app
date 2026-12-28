import Svg, { Circle, Ellipse, G, Path, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';

// Original camera illustration derived from the approved ATM visual, not from third-party artwork.
export function AcademyCameraArt({size=132}:{size?:number}){
 return <Svg width={size} height={size*0.78} viewBox="0 0 330 245" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  <Defs><LinearGradient id="body" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#71867f"/><Stop offset="1" stopColor="#192822"/></LinearGradient><LinearGradient id="lens"><Stop offset="0" stopColor="#6a9c9b"/><Stop offset="0.55" stopColor="#173c43"/><Stop offset="1" stopColor="#0b1314"/></LinearGradient></Defs>
  <Circle cx="165" cy="126" r="110" fill="#bed6be"/><Circle cx="165" cy="126" r="94" fill="none" stroke="#f0ddbf" strokeWidth="14"/>
  <Path d="M66 178C28 104 93 22 156 19" fill="none" stroke="#e7ad8b" strokeWidth="16" strokeLinecap="round"/><Path d="M223 33c41 25 64 82 52 126" fill="none" stroke="#f5e5d0" strokeWidth="15" strokeLinecap="round"/>
  <G transform="translate(54 76) rotate(-8 110 60)"><Rect x="10" y="23" width="211" height="126" rx="23" fill="#152721"/><Rect x="10" y="17" width="211" height="126" rx="20" fill="url(#body)"/><Path d="M48 19V8Q48 0 58 0h54q8 0 13 9l7 10" fill="#334943"/><Rect x="28" y="31" width="49" height="13" rx="5" fill="#939d8e"/><Rect x="171" y="30" width="33" height="18" rx="6" fill="#cbd7c2"/><Circle cx="121" cy="86" r="56" fill="#172821" stroke="#a2b1a4" strokeWidth="5"/><Circle cx="121" cy="86" r="42" fill="#657b70"/><Circle cx="121" cy="86" r="32" fill="url(#lens)" stroke="#101e1b" strokeWidth="5"/><Ellipse cx="110" cy="73" rx="10" ry="5" fill="#b3d7c7" opacity=".6" transform="rotate(-30 110 73)"/><Circle cx="166" cy="48" r="4" fill="#ff5e23"/></G>
  <Path d="M46 35l5 11 12 5-12 5-5 11-5-11-12-5 12-5zM277 54l3 8 9 4-9 3-3 9-4-9-8-3 8-4zM282 192l5 10 11 5-11 4-5 11-5-11-11-4 11-5z" fill="#fff8e9"/>
 </Svg>;
}
