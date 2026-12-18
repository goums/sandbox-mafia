import { families } from './families.js'

export const assets = {}
export async function loadArt(
  names = [
    'fleet',
    'buoy',
    'waterfront',
    'people',
    'civic',
    'rescue',
    'hydrant',
    'fireball',
    'stores-0',
    'stores-1',
    'grounds-marina',
    'grounds-mill',
    'grounds-villa',
    'grounds-yard',
    'grounds-garden',
    ...[0, 1, 3].flatMap((n) => [`grounds-${n}`, `pier-${n}`]),
    ...Array.from({ length: 6 }, (_, i) => `outer-${i}`),
    ...families.flatMap((f) => ['hq-' + f.index, 'yard-' + f.index]),
  ],
) {
  await Promise.all(
    names.map(async (name) => {
      const image = new Image()
      image.src = new URL(`${name}.webp`, import.meta.url)
      await image.decode()
      assets[name] = image
    }),
  )
}
