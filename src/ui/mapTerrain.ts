// The regional chart uses a small, fixed pixel grid. The coast and mountain
// chains are deliberately stylised, with the central Andes enlarged.
export const chart = { width: 280, height: 200 }
type Point = [number, number]

const coast: Point[] = [
  [-2, 17], [9, 18], [13, 22], [22, 24], [29, 23], [37, 29], [48, 30],
  [54, 35], [61, 37], [69, 42], [74, 51], [79, 52], [82, 61], [87, 54],
  [86, 48], [98, 46], [101, 39], [107, 41], [108, 34], [114, 30],
  [114, 24], [123, 21], [128, 16], [138, 14], [145, 18], [154, 17],
  [161, 12], [170, 13], [177, 11], [187, 11], [196, 5], [200, -2],
]
const pacific: Point[] = [
  [-2, 29], [7, 31], [14, 39], [23, 38], [20, 32], [29, 32], [33, 37],
  [46, 39], [53, 45], [48, 47], [56, 54], [58, 62], [64, 66], [65, 73],
  [70, 74], [72, 84], [68, 88], [74, 93], [76, 101], [72, 110],
  [76, 116], [72, 123], [76, 131], [69, 135], [67, 145], [60, 151],
  [60, 156], [54, 155], [50, 161], [44, 162], [40, 168], [45, 171],
  [40, 177], [30, 178], [20, 185], [19, 190], [12, 191], [9, 202],
]

export function paintTerrain(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false })!
  const { width, height } = chart
  // Repeat the same little details on every visit, with no per-frame work.
  let seed = 631
  function random(limit: number) {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed * limit / 2147483647)
  }
  function box(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function stroke(points: Point[], thickness: number, color: string) {
    const offset = Math.floor(thickness / 2)
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const dx = points[i][0] - x
      const dy = points[i][1] - y
      const steps = Math.max(Math.abs(dx), Math.abs(dy))
      for (let j = 0; j <= steps; j++) {
        box(color, x + dx * j / steps - offset, y + dy * j / steps - offset, thickness, thickness)
      }
    }
  }
  function oval(color: string, x: number, y: number, rx: number, ry: number) {
    for (let i = -ry; i <= ry; i++) {
      const dx = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.5)) ** 2))
      box(color, x - dx, y + i, dx * 2 + 1, 1)
    }
  }
  const shoreline = [...coast, [width, -2], [width, height + 1], ...[...pacific].reverse()] as Point[]
  // A scanline fill keeps the shore on the same pixel grid as the sprites.
  for (let y = 0; y < height; y++) {
    box('#297da3', 0, y, width, 1)
    const crossings: number[] = []
    for (let k = 0; k < shoreline.length; k++) {
      const [x0, y0] = shoreline[k]
      const [x1, y1] = shoreline[(k + 1) % shoreline.length]
      if ((y0 <= y) === (y1 <= y)) continue
      crossings.push(Math.round(x0 + (x1 - x0) * (y - y0) / (y1 - y0)))
    }
    crossings.sort((a, b) => a - b)
    for (let k = 0; k < crossings.length; k += 2) {
      box('#a7c95e', crossings[k], y, crossings[k + 1] - crossings[k], 1)
    }
  }
  for (const edge of [coast, pacific]) {
    stroke(edge, 19, '#308eb0')
    stroke(edge, 12, '#35a8b7')
    stroke(edge, 7, '#63cbbe')
    stroke(edge, 4, '#f9df93')
    stroke(edge, 2, '#9cb654')
  }
  const ground = ctx.getImageData(0, 0, width, height).data
  const land = (x: number, y: number) => ground[(y * width + x) * 4] === 167
  for (let i = 0; i < 625; i++) {
    const x = random(width), y = random(height)
    if (land(x, y)) {
      oval(['#96c15d', '#b6d265', '#90bf61', '#a9cd61'][i % 4], x, y, 3 + random(9), 2 + random(4))
    } else if (ground[(y * width + x) * 4] < 70) {
      box(i % 4 ? '#469fbc' : '#83d9d6', x, y, 2 + random(6), 1)
    }
  }

  // Lowland forest, the three cordilleras and the much smaller coastal range.
  const forest: Point[][] = [
    [[241, 75], [250, 99], [202, 137], [180, 162], [140, 202]],
    [[76, 73], [86, 112], [80, 135], [65, 153]],
    [[5, 23], [44, 33], [63, 48], [75, 63]],
    [[97, 182], [125, 184], [140, 163], [167, 149]],
  ]
  for (const path of forest) {
    stroke(path, 12, '#72b162')
    stroke(path, 6, '#58a165')
  }
  const ridges: Point[][] = [
    [[98, 59], [104, 84], [100, 110], [91, 137], [64, 182], [48, 202]],
    [[120, 62], [131, 81], [134, 106], [125, 122], [114, 144], [78, 185], [71, 202]],
    [[237, 7], [202, 32], [188, 57], [181, 86], [171, 110], [132, 150], [84, 184]],
    [[143, 29], [159, 23], [175, 31]],
  ]
  for (const ridge of ridges) {
    stroke(ridge, 15, '#79af54')
    stroke(ridge, 9, '#538e62')
  }

  const rivers: Point[][] = [
    [[93, 167], [110, 147], [112, 127], [117, 117], [112, 90], [114, 75], [123, 58], [139, 47]],
    [[126, 150], [142, 133], [142, 118], [152, 107], [153, 96], [164, 81], [159, 73],
      [163, 60], [153, 48], [137, 48], [137, 39], [129, 32], [134, 15]],
    [[189, 92], [202, 95], [213, 89], [228, 91], [244, 78], [258, 79], [280, 61]],
    [[108, 169], [129, 175], [146, 169], [157, 177], [176, 173], [192, 185], [213, 188], [224, 200]],
    [[149, 137], [168, 134], [179, 141], [207, 134], [222, 143], [239, 142], [261, 155], [280, 155]],
  ]
  for (const river of rivers) {
    stroke(river, 3, '#70ad83')
    stroke(river, 1, '#49aab6')
  }

  function peak(x: number, y: number, high: number) {
    const snowy = high >= 11
    oval('#508c5f', x + 1, y, high, 2)
    for (let j = 0; j < high; j++) {
      const left = Math.floor(j * 0.94)
      const right = Math.floor(j * 0.76)
      const cover = snowy && j < high * 0.38
      box(cover ? '#c5e4db' : '#377a65', x - left, y - high + j, left + right + 1, 1)
      box(cover ? '#fffbea' : '#8dc663', x - left, y - high + j, left + 1 - Math.floor(j / 3), 1)
      if (j >= 3 && !cover) box('#589c60', x - left + 1, y - high + j, Math.ceil(j / 3), 1)
    }
    if (snowy) box('#fef8cf', x - 2, y - high + 4, 2, 2)
  }
  for (const ridge of ridges) {
    for (let i = 1; i < ridge.length; i++) {
      const [x, y] = ridge[i - 1]
      const dx = ridge[i][0] - x, dy = ridge[i][1] - y
      const count = Math.ceil(Math.hypot(dx, dy) / 9)
      for (let j = 0; j < count; j++) {
        peak(x + dx * j / count + random(5) - 2, y + dy * j / count, 5 + random(5))
      }
    }
  }
  peak(160, 29, 13)
  peak(134, 109, 11)
  peak(183, 84, 12)
  peak(202, 38, 14)
  peak(193, 42, 10)
  peak(142, 144, 13)
  peak(131, 147, 8)
  peak(102, 158, 11)
  peak(63, 197, 12)

  // Keep the broadly textured plains calm behind the labels.
  for (let i = 0; i < 127; i++) {
    const x = random(width), y = random(height)
    if (!land(x, y) || (x < 190 && y < 140)) continue
    for (let k = 0; k < 4; k++) {
      const a = x + random(10), b = y + random(6)
      box('#498958', a, b, 4, 2)
      box('#72b960', a + 1, b - 2, 3, 3)
      box('#b5d565', a + 1, b - 2, 2, 1)
    }
  }

  // Coffee terraces, red tile roofs and a track to the river.
  stroke([[183, 140], [195, 154], [207, 157], [217, 152]], 2, '#ecd077')
  for (let i = 0; i < 4; i++) {
    stroke([[183 + i * 3, 149], [178 + i * 3, 157]], 2, '#85ac4a')
    stroke([[177 + i * 3, 159], [183 + i * 3, 164]], 2, '#d5bd50')
  }
  for (const [x, y] of [[194, 151], [200, 157], [204, 150]]) {
    box('#50844f', x, y, 7, 2)
    box('#fff4cb', x, y - 3, 6, 4)
    box('#3d4751', x + 3, y - 2, 2, 3)
    box('#b65a36', x - 1, y - 4, 8, 2)
    box('#f18340', x, y - 5, 6, 2)
  }

  // A tiny trading boat in the Pacific.
  box('#23698e', 19, 104, 24, 2)
  box('#9ce3dc', 17, 103, 6, 1)
  box('#9ce3dc', 39, 104, 5, 1)
  box('#194059', 23, 101, 15, 2)
  box('#d05f3e', 24, 102, 13, 2)
  box('#213e4a', 30, 89, 1, 13)
  for (let i = 0; i < 9; i++) {
    box('#fff5d0', 29 - Math.floor(i * 0.7), 91 + i, 1 + Math.floor(i * 0.7), 1)
    box('#ffd25b', 32, 91 + i, 1 + Math.floor(i * 0.55), 1)
  }
  box('#f99149', 31, 89, 4, 2)
}
