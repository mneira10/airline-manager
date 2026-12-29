import { CanvasSource, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'

// The queue is drawn from the side, facing the window and then the aircraft.
const hats = {
  straw: ['....xxxxxx...', '...xYYYYYYx..', '...xYyyyyyx..', '..xxooOOooxx.', '.xYYYYYYYYYYx', '..xxxxxxxxxx.'],
  curls: ['.....xxxx....', '..xxxxhhxxx..', '.xxhHhhHHhxx.', '.xHhhHhhhHHx.', '.xhhhhhhhhhx.', '.xhhhxxhhxx..'],
  cap:   ['....xxxxx....', '...xTTTTTxx..', '..xTTTTTTWTx.', '..xtTTTTTTxx.', '..xttttTTTTTx', '..xxxxxxxxxx.'],
}
const face = [
  '..xhhhsSSSSx.', '..xhShsSSxSx.', '..xhsSsSSxSx.', '...xhsSSSSSSx',
  '....xssSSxx..', '.....xsSSSx..', '....xxssxx...',
]
const jacket = [
  '....xTTxSTx..', '.xxxxtTTxtTx.', 'xBBBxTTTtxTx.', 'xBbbxTTTxbtX.',
  'xBbbxtttxbTx.', 'xBBBxsSSxbtX.', 'xBbbxsSSxttx.', '.xxxxxsxxXXx.',
]
const feet = [
  ['..xnnxxNNx...', '..xnnxxNNx...', '..xnnxxNNx...', '..xnnxxNNx...', '..xWWxxWWWx..', '..xxxxxxxxx..'],
  ['..xnnxNNxx...', '..xnnxxNNx...', '.xnnx..xNNx..', '.xnnx..xNNx..', '.xWWx..xWWWx.', '.xxxx..xxxxx.'],
  ['...xxNNxx....', '...xnNNx.....', '...xnnNx.....', '..xWWNNx.....', '..xxxWWWx....', '....xxxxx....'],
  ['...xNNxxnx...', '..xNNx.xnx...', '.xNNx..xnnx..', '.xNNx..xnnx..', '.xWWx..xWWWx.', '.xxxx..xxxxx.'],
]

// Hat, shirt, shirt shade, backpack and its shade, skin and its shade.
const travelers = [
  ['straw', '#fff9e9', '#acc0dd', '#3a669b', '#1e325f', '#ffbc80', '#cf704a'],
  ['curls', '#fe567e', '#be335d', '#f7ac42', '#b96735', '#ba6743', '#843939'],
  ['cap',   '#4baad8', '#216298', '#f9ca4a', '#da852f', '#ffbd81', '#dd7a52'],
  ['curls', '#9582d2', '#6556a1', '#63bea4', '#257779', '#ef995a', '#ad5339'],
  ['cap',   '#fa8054', '#bc4244', '#6288c6', '#25406a', '#ad603c', '#873839'],
  ['straw', '#ffcc56', '#c97e29', '#e87076', '#a73850', '#e58f53', '#b65938'],
] as const

const width = 18
const height = 28

function drawTravelers() {
  const canvas = document.createElement('canvas')
  canvas.width = width * feet.length
  canvas.height = height * travelers.length
  const ctx = canvas.getContext('2d')!
  travelers.forEach(([hat, T, t, B, b, S, s], index) => {
    const colors: Record<string, string> = {
      T, t, B, b, S, s, x: '#20182f', h: '#412336', H: '#783f3d',
      y: '#e89126', Y: '#ffda53', W: '#fff5d9', n: '#1e3055', N: '#37567c',
      o: '#ac3f34', O: '#fb6540', X: '#352841',
    }
    feet.forEach((pose, frame) => {
      const rows = [...hats[hat], ...face, ...jacket, ...pose]
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '.') continue
          ctx.fillStyle = colors[row[x]]
          ctx.fillRect(frame * width + x + 2, index * height + y + 1, 1, 1)
        }
      })
    })
  })
  return new CanvasSource({ resource: canvas, resolution: 1, scaleMode: 'nearest' })
}

function clamp(n: number) {
  return Math.min(1, Math.max(0, n))
}

// Let each traveler stop for service, then advance the line one place.
function advance(served: number) {
  return Math.floor(served) + clamp((served % 1 - 0.62) / 0.38)
}

// Keep the line clear of the propeller, cones and nose wheel. Passengers
// cross the apron on the same front walkway that the crew use.
function approachCabin(progress: number) {
  if (progress < 0.28) {
    const t = progress / 0.28
    return { x: 200 + t * 86, y: 382 + t * 83 }
  }
  if (progress < 0.78) {
    const t = (progress - 0.28) / 0.5
    return { x: 286 + t * 216, y: 465 }
  }
  const t = (progress - 0.78) / 0.22
  return { x: 502 + t * 4, y: 465 - t * 125 }
}

function boardingSteps() {
  const steps = new Graphics()
  for (let i = 0; i < 5; i++) {
    const y = 344 + i * 10
    steps.rect(490, y, 32, 12).fill(0x19142b)
      .rect(492, y + 2, 28, 4).fill(0xcbd2dc)
      .rect(492, y + 6, 28, 4).fill(0x615878)
      .rect(492, y + 2, 4, 4).rect(516, y + 2, 4, 4).fill(0xffbf1b)
  }
  return steps
}

export function createPassengers() {
  const sprite = new Container()
  sprite.eventMode = 'none'
  const steps = sprite.addChild(boardingSteps())
  const source = drawTravelers()
  const people = travelers.map((_, i) => {
    const frames = feet.map((_, j) => new Texture({
      source, frame: new Rectangle(j * width, i * height, width, height),
    }))
    const person = new Container()
    const body = new Sprite(frames[0])
    body.anchor.set(0.5, 1)
    const shadow = new Graphics().rect(-7, -1, 14, 2).rect(-5, -2, 10, 4).fill(0x2a183e)
    shadow.alpha = 0.3
    person.scale.set(2)
    person.addChild(shadow, body)
    sprite.addChild(person)
    return { person, body, frames }
  })
  return {
    sprite,
    update(checkIn: number, boarding: number, seconds: number) {
      steps.visible = boarding > 0 && boarding < 1
      const checked = checkIn * people.length
      const boarded = boarding * people.length
      const desk = advance(checked)
      const gate = advance(boarded)
      people.forEach(({ person, body, frames }, i) => {
        const line = Math.max(0, i - desk)
        const ready = Math.max(0, i - gate)
        const transfer = clamp((checked - i - 0.4) / 0.6)
        const leaving = clamp((boarded - i - 0.08) / 0.92)
        // Show only the front few travelers in each queue. The others wait
        // beyond the visible line until space opens up on the apron.
        const deskSlots = Math.max(1, Math.min(3, 5 - i))
        const waiting = clamp((deskSlots - line) * 3)
        const joining = clamp((checked - i - 0.42) / 0.19)
        const atGate = clamp((3 - ready) * 3)
        person.alpha = (waiting + (atGate - waiting) * joining) * clamp((1 - leaving) * 16)
        person.visible = person.alpha > 0
        if (!person.visible) return

        const slot = Math.min(ready, 3)
        const { x, y } = leaving ? approachCabin(leaving) : {
          x: 167 - 32 * line + transfer * (33 - 32 * slot),
          y: 310 + 11 * line + transfer * (72 + 10 * slot),
        }
        person.position.set(x, y)
        const walking = line % 1 || transfer % 1 || ready % 1 || leaving % 1
        const step = 1 + Math.floor((line + 3 * transfer + ready + 9 * leaving) * 5) % 3
        body.texture = frames[walking ? step : 0]
        const bob = walking ? step === 2 : (seconds + i * 0.85) % 4 > 3.5
        body.y = bob ? -1 : 0
      })
    },
    destroy() {
      sprite.destroy({ children: true })
      people.forEach(({ frames }) => frames.forEach(frame => frame.destroy()))
      source.destroy()
    },
  }
}
