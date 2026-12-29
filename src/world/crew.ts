import { CanvasSource, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'

type Role = 'pilot' | 'ramp' | 'founder'

const colors = {
  x: '#18132b', h: '#392034', H: '#6a3641',
  S: '#ffbc80', s: '#ea8057', r: '#a8423e',
  W: '#fffcf1', w: '#b5c5e4', Y: '#ffe15a', y: '#e89126',
  n: '#172446', b: '#25406a', B: '#3a6492', t: '#75423d',
  O: '#ff7e23', o: '#c43c24', L: '#fffda4', P: '#ff4865',
  T: '#40d7c2', g: '#008e93', G: '#135369',
}

// One character per pixel. The heads, uniforms and moving limbs share a palette.
const heads = {
  pilot: [
    '....xxxxxxx...',
    '..xxbBBBBbbx..',
    '.xbbbbbbYYbx..',
    '.xbbnnnYyYnx..',
    '.xnnnnyYYxxx..',
    '..xxxxxxnnbbx.',
    '..xhhnxxxxxxxx',
    '.xSxxBnnxxBnx.',
    '.xsxxnnxSxnx..',
    '..xrsSSSSssx..',
    '...xssSxWWxx..',
    '....xrssSsx...',
    '.....xrrxx....',
  ],
  ramp: [
    '....xxxxxx....',
    '...xBBBBbbx...',
    '..xBBbbbbbbx..',
    '.xBBbbbnnbbx..',
    '.xnxxnnnxxxx..',
    '.xxbbxxxnnbbxx',
    '.xbYyxssssxxx.',
    '.xYYyxSSxSSx..',
    '.xYyoxSSxSsx..',
    '..xxxssSSSSx..',
    '...xrssSxxx...',
    '....xrrsssx...',
    '.....xrrxx....',
  ],
  founder: [
    '..xxx.........',
    '.xHHhx.xxxx...',
    'xHhhhxxhHHhx..',
    'xhhxPyhHhhhhx.',
    '.xxPyhhhhhxhx.',
    '..xhHHhxxxsxx.',
    '..xhhhxssSSx..',
    '.xShhxSSxSSx..',
    '.xsxhsSSxSsx..',
    '..xYrsSsSSSx..',
    '...xrsSSxxx...',
    '....xrsSSsx...',
    '.....xrrxx....',
  ],
}

const uniforms = {
  pilot: [
    '..xxWWsWWxx', '.xYYWxxWYYx', 'xwWWwxbWWwx', 'xwWWWbxWWWx',
    'xwWWWbxYYWx', 'xwWWWnxWWWx', 'xwWWWnxWWwx', 'xwwwWxWWWwx',
    'xwwwwwwwwwx', 'xxxxxyYxxxx',
  ],
  ramp: [
    '..xObrsbOx.', '.xYOObbOYOx', 'xoYOObbOYOx', 'xoYOObbOYOx',
    'xoYOObbOYOx', 'xOOOOxnOOOx', 'xyLLLxYLLYx', 'xyYYYxYYYyx',
    'xoOOOxnOOox', 'xxxxxxxxxxx',
  ],
  founder: [
    '..xgWrsWgx.', '.xTgWYYWgTx', 'xTgggyyggTx', 'xggTgWygTgx',
    'xggTgWWgYgx', 'xggggWWgggx', 'xGgggWWggGx', 'xGgggWWggGx',
    'xGgggwwggGx', 'xxxxxyYxxxx',
  ],
}

const sleeves = { pilot: 'xwWWx', ramp: 'xnbBx', founder: 'xGgTx' }

// Lateral stride, lift of each foot, vertical offset of the shoulders.
const poses = [
  [0, 0, 0, 0], [0, 0, 0, 1], [0, 0, 0, 0], // idle, breathe, blink
  [-4, 0, 0, 0], [-2, 2, 0, 1], [0, 3, 0, 0], [2, 2, 0, -1],
  [4, 0, 0, 0], [2, 0, 2, 1], [0, 0, 3, 0], [-2, 0, 2, -1],
] as const

const width = 26
const height = 36

function drawFrame(ctx: CanvasRenderingContext2D, role: Role, frame: number) {
  const [stride, nearLift, farLift, bob] = poses[frame]!
  function row(x: number, y: number, pixels: string) {
    for (let i = 0; i < pixels.length; i++) {
      const pixel = pixels[i]!
      if (pixel === '.') continue
      ctx.fillStyle = colors[pixel as keyof typeof colors]
      ctx.fillRect(x + i, y, 1, 1)
    }
  }

  function leg(x: number, step: number, lift: number, near: boolean) {
    const ankle = 33 - lift
    for (let y = 23 + bob; y < ankle; y++) {
      const progress = (y - 23 - bob) / (ankle - 23 - bob)
      const offset = Math.round(step * progress + lift * Math.sin(Math.PI * progress) * 0.5)
      row(x + offset, y, near ? 'xnbbx' : 'xnnbx')
    }
    row(x + step, ankle, 'xhhxx')
    row(x + step, ankle + 1, 'xhtthx')
    row(x + step, ankle + 2, 'xxxxxx')
  }

  function arm(x: number, swing: number) {
    row(x, 15 + bob, '.xxx.')
    for (let i = 0; i < 7; i++) {
      const offset = Math.round(swing * i / 6)
      row(x + offset, 16 + bob + i, i < 4 ? sleeves[role] : 'xrssx')
    }
    row(x + swing, 23 + bob, 'xsSSx')
    row(x + swing, 24 + bob, '.xxx.')
  }

  const walking = frame >= 3
  if (walking) {
    // Rotate the hips halfway through each stride, then bend the lifted knee.
    leg(11 - stride / 2, -stride / 2, farLift, false)
    leg(10 + stride / 2, stride / 2, nearLift, true)
  } else {
    leg(13, 0, 0, false)
    leg(8, 0, 0, true)
  }
  row(10, 24 + bob, 'nnbbn')
  row(10, 25 + bob, 'nnxxn')
  arm(walking ? 14 : 15, stride)
  uniforms[role].forEach((line, y) => row(7, 14 + bob + y, line))
  arm(walking ? 6 : 5, -stride)
  heads[role].forEach((line, y) => row(6, 2 + bob + y, line))
  if (frame === 2 && role !== 'pilot') row(14, 9, 'S')
}

export function portrait(role: Role) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 20
  const ctx = canvas.getContext('2d')!
  ctx.translate(-3, 0)
  drawFrame(ctx, role, 0)
  return canvas.toDataURL()
}

export function createCrew(role: Role) {
  const canvas = document.createElement('canvas')
  canvas.width = width * poses.length
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const frames = poses.map((_, i) => {
    ctx.setTransform(1, 0, 0, 1, i * width, 0)
    drawFrame(ctx, role, i)
    return new Rectangle(i * width, 0, width, height)
  })
  const source = new CanvasSource({ resource: canvas, resolution: 1, scaleMode: 'nearest' })
  const textures = frames.map(frame => new Texture({ source, frame }))
  const sprite = new Container()
  const shadow = new Graphics().rect(-8, -1, 16, 2).rect(-6, -2, 12, 4).fill(0x2a1642)
  shadow.alpha = 0.35
  const body = new Sprite(textures[0])
  body.anchor.set(0.5, 1)
  sprite.addChild(shadow, body)
  const phase = { pilot: 0, ramp: 0.6, founder: 1.3 }[role]

  return {
    sprite,
    update(seconds: number, moving: boolean, facing: 1 | -1) {
      const t = seconds + phase
      const idle = t % 3.6
      const idleFrame = idle < 0.12 ? 2 : idle > 2.8 ? 1 : 0
      const frame = moving ? 3 + Math.floor(t * 10) % 8 : idleFrame
      body.texture = textures[frame]!
      body.scale.x = facing
    },
    destroy() {
      sprite.destroy({ children: true })
      textures.forEach(texture => texture.destroy())
      source.destroy()
    },
  }
}
