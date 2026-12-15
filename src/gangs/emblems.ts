import type { ProviderId } from "../types";
import { GANG_BASE, type GangPalette } from "./defs";

const path = (fill: string, d: string, stroke?: string, width = 2) =>
  `<path fill="${fill}" d="${d}"${stroke ? ` stroke="${stroke}" stroke-width="${width}"` : ""}/>`;

const dot = (fill: string, x: number, y: number, r: number) =>
  `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;

const pinwheel = (n: number, blade: string) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 32 32)">${blade}</g>`).join("");

const crests: Record<ProviderId, (palette: GangPalette) => string> = {
  boat: ({ primary, secondary, neon, dark }) =>
    path(primary, "M22 8H42L59 13V32H56V40H53Q48 54 32 61 16 54 11 40H8V32H5V13Z", neon, 2.5) +
    path(dark, "M32 8 55 16V28H52V37H49Q45 49 32 56 19 49 15 37H12V28H9V16Z") +
    path(secondary, "M29 18H35V25H44V30H35V45Q41 43 44 38L40 36 51 32 49 44 47 41Q43 48 32 53 21 48 17 41L15 44 13 32 24 36 20 38Q23 43 29 45V30H20V25H29Z") +
    path(dark, "M12 19 19 16 22 5 31 7 40 4 44 15 53 17Q44 24 12 21Z", neon) +
    path(secondary, "M21 14Q32 16 42 12L43 16Q32 19 20 17Z"),

  munito: ({ primary, secondary, neon, dark }) =>
    path(dark, "M32 2 58 15V48L32 62 6 48V15Z", neon, 2.5) +
    path(neon, "M32 5 54 16 32 27 10 16Z") +
    path(primary, "M32 10 44 16 32 22 20 16ZM8 20 30 31V58L8 46ZM34 31 44 26V37L56 31V46L34 58Z") +
    path(dark, "M16 36C11 31 13 24 18 27S25 37 21 38L23 46 14 41Z") +
    path(neon, "M34 51 56 40V46L34 58Z") +
    path(secondary, "M47 22 60 15V28L47 35Z", dark, 2.5),

  briq: ({ primary, secondary, neon, dark }) =>
    path(dark, "M5 22H59V50L52 57H12L5 50Z", neon, 2.5) +
    path(primary, "M9 24H55V38H9ZM9 41H30V53H14L9 48ZM34 41H55V48L50 53H34Z") +
    path(neon, "M9 41H30V44H9ZM34 41H55V44H34Z") +
    path(dark, "M13 24H51V33L48 36H16L13 33Z") +
    path(secondary, "M19 27H26V33H19ZM38 27H45V33H38Z") +
    path(dark, "M4 20 14 17 18 5 32 8 46 5 50 17 60 20V23H4Z", neon, 2.5) +
    path(primary, "M17 14H47L48 18H16Z") +
    path(secondary, "M37 11H41L38 18H34Z"),

  instabox: ({ primary, secondary, neon, dark }) =>
    path(secondary, "M14 8H50L59 17V47L50 56H14L5 47V17Z", neon, 2.5) +
    path(primary, "M15 12H32L10 38V17ZM54 26V47L49 52H32ZM10 43H22L20 52H15L10 47ZM54 21H42L44 12H49L54 17Z") +
    path(neon, "M43 2 14 37H29L21 62 50 27H35Z", dark, 3) +
    path(primary, "M32 35 45 30 25 54Z") +
    path(neon, "M12 18 16 14H23L19 18ZM52 46 48 50H41L45 46Z"),

  luxor: ({ primary, secondary, neon, dark }) =>
    path(dark, "M32 2 43 15 48 51H53L57 59H7L11 51H16L21 15Z", neon, 2.5) +
    path(primary, "M32 6 40 15H24ZM24 18H40L45 51H19ZM13 54H51L52 57H12Z") +
    path(neon, "M32 6V15H24ZM24 18H32V51H19Z") +
    path(primary, "M2 20 17 23 12 29 6 27ZM62 20 47 23 52 29 58 27ZM6 31 10 32 14 41 10 39ZM58 31 54 32 50 41 54 39Z") +
    path(dark, "M12 33Q32 11 52 33 32 55 12 33Z", primary) +
    path(neon, "M18 33Q32 20 46 33 32 46 18 33Z") +
    dot(dark, 32, 33, 8) + dot(secondary, 32, 33, 5) +
    path(dark, "M32 28 34 33 32 38 30 33ZM28 45H36L32 49Z"),

  agents37: ({ primary, secondary, neon, dark }) =>
    path("none", "M42 4Q65 4 46 17", secondary, 3) +
    path(primary, "M6 23 21 9H43L58 23V56L54 60H10L6 56Z", neon, 2.5) +
    path(dark, "M9 24H55V53H9Z") +
    path(secondary, "M12 27H28L31 30V37L29 39 31 41V47L28 50H12V45H25V41H17V36H25V32H12ZM34 27H52V33L43 50H36L46 32H34Z") +
    dot(dark, 32, 16, 5) + path("none", "M32 16Q32 4 42 4", secondary, 3) +
    path(dark, "M14 55H17V58H14ZM19 55H25V58H19ZM27 55H29V58H27ZM32 55H35V58H32ZM37 55H44V58H37ZM46 55H49V58H46Z"),

  runcloud: ({ primary, secondary, neon, dark }) =>
    path(primary, "M14 46C0 46-2 27 11 24Q12 16 20 15C25 1 46 3 49 20 65 20 67 44 51 46Z", neon, 2.5) +
    path(secondary, "M5 30 16 26 20 16 31 19 42 14 47 24 59 26Q36 33 5 30Z") +
    path(neon, "M19 24 44 21 45 24 18 27Z") +
    path(dark, "M13 33H51L44 41H20Z") +
    path(neon, "M20 34 29 35 27 38H23ZM44 34 35 35 37 38H41Z") +
    path(primary, "M15 49H21L16 56H10ZM46 49H52L47 56H41Z") +
    path(neon, "M31 43H42L35 49H41L23 62 28 52H22Z", dark, 2),

  lizard: ({ primary, secondary, neon, dark }) =>
    path(primary, "M12 41Q4 35 6 24C6 15 12 10 21 10 28 0 45 4 47 16L57 21Q66 26 56 34 48 41 34 42L30 51 13 48Z", neon, 2.5) +
    path(dark, "M12 24Q14 11 23 14 32 2 43 13L46 22Q37 32 24 25L18 27Z") +
    dot(neon, 34, 18, 7) + path(dark, "M34 11 37 18 34 25 31 18Z") +
    dot(secondary, 31, 15, 1.75) +
    dot(dark, 53, 24, 2) +
    path(dark, "M17 29Q30 36 58 30 32 44 17 29Z") +
    path(neon, "M8 30 13 31 13 35ZM15 37 20 36 19 41Z") +
    path(secondary, "M9 42 26 48 43 42 41 60 26 54 11 60Z", dark, 3) +
    path(neon, "M21 46H31V56H21Z", dark, 2.5),

  celesto: ({ primary, secondary, neon, dark }) =>
    dot(primary, 32, 32, 27) + dot(dark, 29, 30, 21) +
    path(neon, "M32 5Q58 8 57 34 50 11 32 5ZM6 37Q13 58 38 57 14 63 6 37Z") +
    path(primary, "M3 11H9V17H3ZM53 3H57V7H53ZM56 48H62V54H56ZM12 56H16V60H12Z") +
    path(secondary, "M15 22 20 18 33 30 20 42 15 38 24 30ZM32 36H44V42H32Z") +
    path(secondary, "M45 2 47 9 54 11 47 13 45 20 43 13 36 11 43 9Z"),

  superserve: ({ primary, secondary, neon, dark }) =>
    path(primary, "M10 49Q1 31 15 19L16 23Q21 12 33 10L32 14Q45 7 56 4L55 21 59 19Q59 34 51 39L55 40Q47 58 16 53L8 61 3 56Z", neon, 2) +
    path(secondary, "M6 57 26 35 29 39 8 59ZM42 20 53 9 46 23Z") +
    dot(dark, 32, 32, 19) + dot(neon, 32, 32, 16.5) +
    pinwheel(3, path(dark, "M29 30C20 23 28 14 36 19Q42 23 36 23 33 23 34 30Z")) +
    dot(dark, 32, 32, 5) + dot(primary, 32, 32, 2),

  orble: ({ primary, secondary, neon, dark }) =>
    path(dark, "M5 38 32 23 59 38V50L32 61 5 50Z", neon, 2.5) +
    path(primary, "M18 36Q6 34 8 20 8 5 24 4H34Q47 4 47 17V22C55 16 60 26 54 32L44 42 21 44Z", neon, 3) +
    path(dark, "M18 37Q11 27 20 23H38V19Q38 15 43 15V25Q48 20 54 22 45 23 44 32L38 38Z") +
    path(secondary, "M13 18Q14 8 25 8H30L28 12H24Q18 12 17 18ZM22 28H27V34H22ZM33 28H38V34H33Z") +
    path(primary, "M8 38 30 46V57L8 48ZM34 46 56 38V48L34 57Z") +
    path(neon, "M1 39 6 32 32 42 58 32 63 39 39 49 32 43 25 49Z", dark, 2),

  depot: ({ primary, secondary, neon, dark }) =>
    path(dark, "M2 14H17L23 7H41L47 14H62L57 26H54L49 37H45L40 46 32 56 24 46 19 37H15L10 26H7Z", neon, 2.5) +
    path(primary, "M6 17H18V23H9ZM13 27H18V34H16ZM58 17H46V23H55ZM51 27H46V34H48ZM20 16 25 10H39L44 16V33L39 37H25L20 33Z") +
    path(dark, "M23 16H30V23H23ZM34 16H41V23H34Z") +
    path(secondary, "M20 25H44V30H20Z") +
    dot(dark, 32, 29, 5.5) + dot(neon, 32, 29, 3) +
    path(neon, "M26 40H38L36 43H28ZM30 46H34L32 49Z"),

  styne: ({ primary, secondary, neon, dark }) =>
    pinwheel(4,
      path(primary, "M19 19V15Q19 3 32 3H42Q54 3 54 15V19H32V22Z", neon) +
      path(dark, "M23 18Q23 7 32 7H46Q28 8 28 18Z")
    ) +
    path(dark, "M18 18H46V46H18Z", neon, 2.5) +
    path(secondary, "M22 23H25V41H22ZM28 23H42V26H28ZM28 30H42V33H28ZM28 37H31V40H28Z") +
    path(primary, "M34 37H41V48L37 45 34 48Z"),
};

/** Transparent, font-independent gang crest shared by the HUD and rooftop decals. */
export function emblemSvg(id: ProviderId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke-linejoin="round">${crests[id](GANG_BASE[id].palette)}</svg>`;
}
