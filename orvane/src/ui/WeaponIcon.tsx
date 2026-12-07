import type { WeaponFamily } from '../data/combat';

// Siluetas simples de cada familia de arma (trazo único, color del texto).
const PATHS: Record<WeaponFamily, string> = {
  espada: 'M46,6 L52,6 L52,58 L49,64 L46,58Z M36,58 L62,58 M49,64 L49,80 M45,82 L53,82',
  espadon: 'M44,4 L54,4 L54,60 L49,68 L44,60Z M30,60 L68,60 M49,68 L49,88 M45,90 L53,90',
  lanza: 'M49,4 L55,18 L49,26 L43,18Z M49,26 L49,94',
  dagas: 'M28,14 L34,14 L34,52 L31,58 L28,52Z M22,52 L40,52 M31,58 L31,70 M66,22 L72,22 L72,60 L69,66 L66,60Z M60,60 L78,60 M69,66 L69,78',
  arco: 'M30,8 Q78,50 30,92 M30,8 L30,92 M26,50 L80,50 M74,44 L82,50 L74,56',
  guanteletes: 'M30,40 Q30,24 40,24 L62,24 Q70,24 70,34 L70,60 Q70,72 58,72 L42,72 Q30,72 30,60Z M40,24 L40,44 M50,24 L50,44 M60,24 L60,44 M36,72 L36,90 L64,90 L64,72',
  baston: 'M24,92 L76,8 M70,6 Q82,8 78,20 M22,86 Q18,96 30,94',
};

export function WeaponIcon({ family, size = 52 }: { family: WeaponFamily; size?: number }) {
  return <svg viewBox="0 0 100 100" width={size} height={size} className="weapon-icon" aria-hidden="true">
    <path d={PATHS[family]} fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
  </svg>;
}
