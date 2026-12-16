import { families } from './families.js'

export const assets = {}
export async function loadArt(
  names = [
    'fleet',
    'buoy',
    'waterfront',
    'people',
    'civic',
    'hydrant',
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
