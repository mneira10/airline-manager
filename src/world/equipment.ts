import { CanvasSource, Container, Sprite, Texture } from 'pixi.js'

const palette: Record<string, string> = {
  x: '#19142b', n: '#36304b', b: '#615878', m: '#9592ae', s: '#cbd2dc', W: '#fff9e2',
  y: '#9d481d', o: '#e37a12', Y: '#ffbf1b', L: '#ffe961', C: '#fffba1',
  v: '#104c63', g: '#008088', T: '#19bdb0', t: '#85f3ce',
  r: '#9e1b47', R: '#ec354c', P: '#ff8069', B: '#2152a1', A: '#219be3', a: '#6ddaff',
  _: '#32204456',
}

type Stamp = (x: number, y: number, rows: string[]) => void

// Build each layer once at the same two world units per pixel as the crew.
function layer(parent: Container, width: number, height: number, draw: (stamp: Stamp) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  draw((x, y, rows) => {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue
        ctx.fillStyle = palette[row[i]]
        ctx.fillRect(x + i, y + j, 1, 1)
      }
    })
  })
  const source = new CanvasSource({ resource: canvas, resolution: 1, scaleMode: 'nearest' })
  return parent.addChild(new Sprite(new Texture({ source })))
}

const wheel = [
  '..xxxx..',
  '.xnnbnx.',
  'xnbssbnx',
  'xnbWmbnx',
  'xnnbbbnx',
  '.xnnnnx.',
  '..xxxx..',
]

const shadow = [
  '......_____________________________',
  '.._____________________________________',
  '________________________________________',
  '..._________________________________',
  '..........____________________',
]

function cart(parent: Container) {
  const base = parent.addChild(new Container())
  base.scale.set(2)
  base.position.set(674, 382)
  layer(base, 40, 26, paint => {
    paint(0, 20, shadow)
    paint(9, 14, wheel)
    paint(27, 15, wheel)
    paint(4, 5, [
      '.....xxxxxxxxxxx....................',
      '...xxWWWWWWWWWWWxxxxxxxxxx..........',
      '.xxWWbnnnnnnnnnnWWWWWWWWWWxxxxxxxxx.',
      'xWWnx...........nnnnnnnnnnWWWWWWWWmx',
      'xsn.x.....................nnnnnnnxmx',
      'xsn.xxxxxxxxxxxxx................xmx',
      'xsnxmmmmmmmmmmmmmxxxxxxxxxx......xmx',
      'xsnmmmmmmmmmmmmmmmmmmmmmmmmxxxxxxxmx',
      'xsmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmbbx',
      'xmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmbbxx.',
      'xxxxxxxxxxxmmmmmmmmmmmmmmmmmmbbxx...',
      'xWWWWWWWWWWxxxxxxxxxxxmmmmmbbxx.....',
      'xssYossmsssWWWWWWWWWWWxxxxxxx.......',
      '.xxxxxxxxxxsssmsssmsmsWWWWWWx.......',
      '...........xxxxxxxxxxxssYosmx.......',
      '......................xxxxxx........',
    ])
    paint(7, 16, wheel)
    paint(25, 17, wheel)
  }).x = -4

  const luggage = [
    [
      '...xxxx...', '...x..x...', '.xxxxxxxx.', 'xPPPPPPrrx', 'xPRRRRRRrx',
      'xRrrrWWRrx', 'xRRRRWrRrx', 'xRPrRRRRrx', 'xRPRRRRRrx', 'xRPPPPPRrx',
      'xRrrrrrrrx', 'xrrrrrrrxx', '.xxxxxxxx.',
    ],
    [
      '...xxxx...', '...m..m...', '...m..m...', '.xxxxxxxx.', 'xaAAAAABBx',
      'xAaaAAABnx', 'xAABABABnx', 'xAABABABnx', 'xAABABABnx', 'xAABABABnx',
      'xAABABABnx', 'xAAAAAABnx', 'xBBBBBBnnx', '.xxxxxxxx.',
    ],
    [
      '...xxxxx...', '...x...x...', '.xxxxxxxxx.', 'xLLLCLLLLox', 'xYyYYLYyYox',
      'xYxYYYYxYox', 'xYLxYLxLYox', 'xYyYYYYyYox', 'xYxYYYYxYox', 'xoyooooyoyx', '.xxxxxxxxx.',
    ],
  ]
  const bags = luggage.map((rows, i) => {
    const bag = layer(base, 11, rows.length, paint => paint(0, 0, rows))
    bag.position.set(3 + i * 9, 14 + i - rows.length)
    return bag
  })
  layer(base, 36, 24, paint => {
    paint(0, 7, [
      'xx...............................xx.',
      'xWx............................xxWx.',
      'xsx.........................xxxWmnx.',
      'xsx.......................xxWWmnxmx.',
      'xsx.......................xWmmx.xmx.',
      'xsx.......................xsx...xmx.',
      'xsx.......................xsx.xxmnx.',
      'xsx.......................xsxxmmnx..',
      'xmx.......................xmmmnxx...',
      '.nn.......................xnnxx.....',
    ])
  })
  return bags
}

function bowser(parent: Container) {
  const tank = parent.addChild(new Container())
  tank.position.set(480, 396)
  tank.scale.set(2)
  tank.visible = false
  layer(tank, 42, 28, paint => {
    paint(0, 22, shadow)
    paint(2, 0, [
      '............xxxxxx....................',
      '...........xWsmmmbx...................',
      '.........xxxnnbnnnxxxxxxxxx...........',
      '.......xxCCLLLxLLLLLLLLLLYYxxxx.......',
      '......xCCLLLLLmxCCLLLLLLLLYYLCCxx.....',
      '.....xLLLYYYYsmxLLLLLLLLYYLLCCLYyx....',
      '....xLLYYYYYYsmxYYYYYYYYYLYYCCCCYyx...',
      '....xLYYYYYYYmbxYYYYYYYYxLYYYYYLYyx...',
      '...xLYYYYYYYYmbxYYYYYYYxgxYYYYYYoyx...',
      '...xYYYYYYYYYmbxYYYYYYxgTgxYYYYYoyx...',
      '...xYYYYYYYYYmbxYYYYYxgtTTgxYYYooox...',
      '...xYYYYYYYYYmbxYYYYYxgTTTgxYYoooox...',
      '...xoYYYYYYYYmbxYYYYYYxgggxYYooyoyx...',
      '...xooYYYYYYYmbxYYYYYYYxxxooooyyoyx...',
      '....xoooooooobnxoooooooooooooyyoyx....',
      '....xyoooooooooxooooooooooyyyyoyx.....',
      '.....xxxxxxyyyyyyyyyyyyyyyyyyxx.......',
      '.xxxxxTTTTxxxxxxxxxxxxxxxxxxxxxxx.....',
      'xWsmmxggggTTTTTTTTTTTTTTTTTTTTTTTxxx..',
      '.xxxxvvvvvgggggWggWWggWWgggggggggggvx.',
      '.....xxxxxvvvvvvvvvvvvvvvvvvvvvvvvvx..',
      '..........xxxxxxxxxxxxxxxxxxxxxxxxx...',
    ])
    paint(6, 18, wheel)
    paint(27, 19, wheel)
    paint(32, 10, [
      '.xxxxxxx.', 'xWsssssxx', 'xsnxxnbmx', 'xsnWgmbmx', 'xsbbbbnmx',
      'xmxnnxmnx', 'xmnxxnbnx', 'xmbnnbnnx', '.xxxxxxx.',
    ])
  }).x = -2
  return tank
}

// The fittings stay fixed on the pump and the wing. Only the slack flexes.
function hose(tank: Container, sway: number) {
  const pipe = layer(tank, 44, 61, paint => {
    const bends = [
      [3, 48], [5, 49], [7, 55], [11, 57], [19, 57 + sway], [24, 54],
      [28, 42], [36 + sway, 29], [38 + sway, 18], [35, 6],
    ]
    for (let i = 1; i < bends.length; i++) {
      const [x, y] = bends[i - 1]
      const dx = bends[i][0] - x
      const dy = bends[i][1] - y
      const steps = Math.max(Math.abs(dx), Math.abs(dy))
      for (let j = 0; j < steps; j++) {
        const u = Math.round(x + dx * j / steps)
        const v = Math.round(y + dy * j / steps)
        paint(u - 1, v - 1, ['nx', 'nx'])
      }
    }
    paint(0, 46, ['.xxx.', 'xYYox', 'xLLox', 'xoyyx', '.xxx.'])
    paint(31, 0, [
      '.xxxxx..', 'xWsssmx.', '.xmbbx..', '.xYYoox.', 'xLYYYoxx',
      'xoxnyx.x', '.xxnxxx.', '...xnx..',
    ])
  })
  pipe.position.set(31, -34)
  return pipe
}

export function createEquipment() {
  const sprite = new Container()
  const bags = cart(sprite)
  const tank = bowser(sprite)
  const hoses = [-1, 0, 1].map(sway => hose(tank, sway))

  return {
    sprite,
    update(baggage: number, refueling: boolean, time: number) {
      const loaded = Math.floor(baggage * bags.length)
      for (let i = 0; i < bags.length; i++) bags[i].visible = i >= loaded
      tank.visible = refueling
      if (!refueling) return
      const frame = 1 + Math.round(Math.sin(time * 3))
      for (let i = 0; i < hoses.length; i++) hoses[i].visible = frame === i
    },
    destroy() {
      sprite.destroy({ children: true, texture: true, textureSource: true })
    },
  }
}
