const marks = {
  boat: ['https://boat.dev/brand/logomark-ocean.svg', '#f5f5f5'],
  munito: ['https://munito.ai/favicon.ico', '#211629'],
  briq: ['https://briq.cloud/icon.svg', '#fff6e7'],
  instabox: ['https://instabox.sh/assets/29b3abed529f59b9/favicon.svg', '#101010'],
  luxor: ['https://luxor.ai/icon.svg', '#000000'],
  agents37: ['https://www.agent37.com/192.png', '#ffffff'],
  runcloud: ['https://run.cloud/run-cloud-logo.svg', '#041c31'],
  lizard: ['https://lizard.build/favicon.ico', '#070707'],
  celesto: ['https://ik.imagekit.io/gradsflow/celestoai/logo/celesto-logo_KDV0f6bxO.svg', '#121212'],
  superserve: ['https://www.superserve.ai/favicon.svg', '#141414'],
  orble: ['https://orble.tech/logo.svg', '#fbfaf7'],
  depot: ['https://depot.dev/favicon-light/favicon.svg', '#ffffff'],
  styne: ['https://styne.ai/icon.svg?icon.0-3-tzxrlv6i6.svg', '#f8f6f3'],
  avrea: ['https://avrea.com/favicon.svg', '#f5f4f7'],
  archil: ['https://archil.com/icon.svg', '#1e1918'],
  groundbox: ['https://groundbox.dev/brand/mark.svg', '#23211f'],
}
document.addEventListener(
  'error',
  (e) => {
    if (e.target.matches?.('.mark img')) e.target.replaceWith(e.target.alt)
  },
  true,
)

export function mark(f) {
  const [url, bg] = marks[f.id]
  return `<i class="mark" style="background:${bg}"><img src="${url}" referrerpolicy="no-referrer" alt="${f.name.slice(0, 1)}"></i>`
}
