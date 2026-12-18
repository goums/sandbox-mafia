const districts = [
  ['boat', 'Boat', '#263FA9', 2, 3, 'Pier 9', 'Nobody saw us leave the harbor.'],
  ['munito', 'Munito', '#702CF6', 2, 2, 'Velvet Club', 'What happens at the club stays at the club.'],
  ['briq', 'briq', '#F06A3C', 3, 2, 'Brickworks', 'We built this town, brick by brick.'],
  ['instabox', 'InstaBox', '#3ECF8E', 0, 1, 'Green Room', 'Bags packed. Just say the word.'],
  ['luxor', 'Luxor', '#FFC547', 1, 2, 'Golden Palace', 'The house always wins, boss.'],
  ['agents37', 'Agent37', '#819B68', 0, 2, 'The Bureau', 'You never saw me, understand?'],
  ['runcloud', 'run.cloud', '#6EE7F9', 2, 1, 'Blue Note', 'One more run before sunrise.'],
  ['lizard', 'Lizard', '#10B981', 3, 1, 'Palm House', 'Keep it cool, keep it quiet.'],
  ['celesto', 'Celesto', '#F04C24', 1, 1, 'Star Cinema', 'Give the people a show.'],
  ['superserve', 'Superserve', '#B2FAB4', 2, 0, 'The Gardens', 'Table for two, back of the house.'],
  ['orble', 'Orble', '#5B3FD9', 1, 0, 'Moon Plaza', 'I got eyes all over town.'],
  ['depot', 'Depot', '#00AAFF', 1, 3, 'West Terminal', 'The next shipment is on the house.'],
  ['styne', 'Styne', '#D9A07A', 0, 0, 'Old Town', 'I keep the books. You keep the change.'],
  ['avrea', 'Avrea', '#D88D26', 3, 0, 'East Bay', 'Fast cars, faster favors.'],
  ['archil', 'Archil', '#CA5551', 0, 3, 'The Vault', 'The family fortune is in good hands.'],
  [
    'groundbox',
    'Groundbox',
    '#E27D4E',
    4,
    2,
    'The Relay',
    'Every call on this coast goes through us.',
    'One ring for business. Two for trouble.',
    'Keep the meter running. I’ll take the long way.',
  ],
]

export const block = 340
export const slope = 0.51
export const families = districts.map(([id, name, color, i, j, place, ...lines], index) => ({
  id,
  name,
  color,
  i,
  j,
  place,
  lines,
  index,
  x: (i - j) * block,
  y: (i + j - 4) * block * slope,
}))
export const byId = new Map(families.map((f) => [f.id, f]))
export function neighbors(f) {
  return families.filter((g) => Math.abs(g.i - f.i) + Math.abs(g.j - f.j) === 1)
}
