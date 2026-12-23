import sharp from 'sharp'
let seed = 24
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="560" viewBox="0 0 1200 224">'
const path = (d, c, o = 1) => (svg += '<path d="' + d + '" fill="' + c + '" opacity="' + o + '"/>')
const gradient = (id, a, b, h = false) =>
  (svg +=
    '<linearGradient id="' +
    id +
    '" x2="' +
    +h +
    '" y2="' +
    +!h +
    '"><stop stop-color="' +
    a +
    '"/><stop offset="1" stop-color="' +
    b +
    '"/></linearGradient>')
gradient('sky', '#ffedc9', '#fff4ce')
gradient('sea', '#e0ebc7', '#6ebcb4')
gradient('fog', '#def2e6', '#def2e600', true)
svg +=
  '<radialGradient id="glow"><stop stop-color="#ffcf72"/><stop offset="1" stop-color="#ffdf9800"/></radialGradient><rect width="1200" height="224" fill="url(#sky)"/><circle cx="890" cy="89" r="174" fill="url(#glow)"/><circle cx="890" cy="89" r="46" fill="#fffce4"/>'
for (let i = 0; i < 40; i++) {
  let x = r() * 1200,
    y = r() * 116
  path('M' + x + ' ' + y + 'q42 -5 135 0q-67 2 -135 0', '#fffde4', 0.46)
}
function tree(x, y, size, c) {
  let d = 'M0 0'
  for (let i = 1; i < 16; i++)
    d += 'L' + -i * (0.75 + r() * 0.7) + ' ' + i * 6.4 + 'l' + i * 0.66 + ' -2'
  d += 'L0 94'
  for (let i = 15; i > 0; i--)
    d += 'L' + i * (0.75 + r() * 0.7) + ' ' + i * 6.4 + 'l-' + i * 0.66 + ' -2'
  svg +=
    '<g transform="translate(' +
    x +
    ' ' +
    (y - size) +
    ') scale(' +
    size / 100 +
    ')" fill="' +
    c +
    '"><path d="' +
    d +
    '"/><path d="M-1.6 105L0 20L2 105Z"/></g>'
}
function ridge(pts, c, base, noise, pines = 0) {
  let d = '',
    j = 1,
    n = 0,
    ys = []
  for (let x = 0; x <= 1200; x++) {
    if (x > pts[j][0]) j++
    const [a, b] = pts[j - 1],
      [e, f] = pts[j]
    n = n * 0.82 + noise * (r() - 0.5)
    const y = b + ((f - b) * (x - a)) / (e - a) + n
    ys.push(y)
    d += (x ? 'L' : 'M') + x + ' ' + y
  }
  path(d + 'V' + base + 'H0Z', c)
  if (pines)
    for (let i = 370; i < 1200; i += 1 + Math.floor(r() * 3))
      tree(i, ys[i] + 2, pines * (0.22 + r() * 0.85), c)
}
ridge(
  [
    [0, 36],
    [427, 60],
    [554, 22],
    [618, 65],
    [647, 55],
    [719, 93],
    [770, 78],
    [867, 131],
    [982, 72],
    [1005, 77],
    [1130, 23],
    [1200, 29],
  ],
  '#e6dba6',
  168,
  2,
)
ridge(
  [
    [0, 33],
    [440, 41],
    [565, 81],
    [623, 64],
    [661, 81],
    [722, 97],
    [780, 115],
    [819, 113],
    [887, 137],
    [1080, 61],
    [1130, 52],
    [1200, 14],
  ],
  '#b7cda8',
  169,
  2,
)
ridge(
  [
    [0, 107],
    [510, 51],
    [681, 101],
    [730, 105],
    [820, 141],
    [867, 148],
    [958, 114],
    [1024, 108],
    [1147, 56],
    [1200, 68],
  ],
  '#8fbba1',
  169,
  1.5,
)
ridge(
  [
    [0, 63],
    [470, 75],
    [598, 108],
    [635, 109],
    [688, 125],
    [729, 130],
    [830, 160],
    [901, 150],
    [1025, 111],
    [1075, 103],
    [1200, 44],
  ],
  '#65a695',
  167,
  1,
  6,
)
path('M0 165H1200V224H0Z', 'url(#sea)')
for (let i = 0; i < 410; i++) {
  let x = 600 + r() * 550,
    y = 165 + r() * 60
  path('M' + x + ' ' + y + 'h' + r() * 46 + 'l-12 .9Z', '#fff6ce', r() * 0.55)
}
for (let i = 0; i < 110; i++)
  path(
    'M' + (888 - r() * 44) + ' ' + (165 + r() * 59) + 'h' + r() * 62 + 'l-15 1.4Z',
    '#fff3b0',
    r() * 0.95,
  )
ridge(
  [
    [0, 105],
    [505, 65],
    [575, 106],
    [656, 132],
    [703, 141],
    [749, 161],
    [827, 175],
    [1200, 177],
  ],
  '#398a80',
  176,
  1,
  11,
)
path('M814 164H1200V181H814Z', 'url(#sea)', 0.01)
ridge(
  [
    [0, 195],
    [881, 185],
    [970, 165],
    [1025, 139],
    [1101, 111],
    [1200, 91],
  ],
  '#28796d',
  187,
  1,
  13,
)
ridge(
  [
    [0, 207],
    [940, 200],
    [1015, 159],
    [1060, 153],
    [1080, 138],
    [1100, 141],
    [1200, 106],
  ],
  '#15594f',
  224,
  1,
  17,
)
path('M0 178H785L898 190L970 186L911 205L854 224H0Z', '#96cabe')
for (let i = 0; i < 230; i++)
  path(
    'M' + (600 + r() * 400) + ' ' + (177 + r() * 50) + 'h' + r() * 46 + 'l-12 .9Z',
    '#fff6ce',
    r() * 0.55,
  )
ridge(
  [
    [0, 135],
    [480, 89],
    [614, 139],
    [708, 182],
    [749, 197],
    [844, 225],
    [1200, 280],
  ],
  '#337e69',
  250,
  1,
  20,
)
for (let i = 0; i < 58; i++) {
  let x = 430 + r() * 295
  tree(x, 144 + (x - 500) * 0.36, 25 + r() * 54, '#286f5e')
}
for (const [x, y, h] of [
  [985, 189, 51],
  [1022, 178, 40],
  [1100, 149, 57],
  [1118, 154, 77],
  [1133, 143, 45],
  [1157, 142, 120],
  [1190, 158, 141],
  [1200, 144, 100],
  [1140, 190, 79],
])
  tree(x, y, h, '#114f46')
// A small hilltop temple
path('M1032 152V129H1081V152Z', '#ffd799')
path('M1060 153V129H1081V153Z', '#b56b3a')
path('M1050 125Q1063 112 1067 87Q1071 112 1084 125Z', '#d17739')
path('M1050 125Q1063 112 1067 87L1069 125Z', '#ffb356')
path('M1066 86V67H1068V88Z', '#855437')
path('M1067 68Q1075 63 1087 69Q1079 68 1067 75Z', '#df6929')
path('M1060 97L1067 84L1074 97ZM1023 133L1045 117L1067 133ZM1055 133L1068 122L1088 133Z', '#854a2b')
path('M1037 153V138Q1043 129 1049 138V153ZM1066 152V137H1072V152Z', '#593d2b')
path('M1001 179L1021 152L1071 149L1120 131L1200 132V224H873Z', '#144c43')
path(
  'M943 224L1039 180L1023 178L1056 163L1035 163L1041 151L1047 151L1042 161L1065 160L1036 177L1058 178L995 224Z',
  '#c8a359',
)
for (let i = 0; i < 35; i++) {
  let x = 1085 + r() * 125
  tree(x, 172 + r() * 69, 40 + r() * 87, '#0a403b')
}
for (const [x, y, s] of [
  [786, 54, 1],
  [813, 41, 0.66],
  [758, 39, 0.54],
  [964, 69, 0.62],
  [980, 61, 0.43],
])
  svg +=
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')" d="M-14 -6Q-6 -7 0 0Q6 -8 15 -7Q4 -4 0 4Q-5 -3 -14 -6" fill="#32594b"/>'
svg +=
  '<linearGradient id="fade"><stop stop-color="#daf2e6"/><stop offset=".36" stop-color="#daf2e6"/><stop offset=".66" stop-color="#daf2e6" stop-opacity="0"/></linearGradient><rect width="1200" height="224" fill="url(#fade)"/></svg>'
await sharp(Buffer.from(svg)).webp({ quality: 94 }).toFile('src/hills.webp')
