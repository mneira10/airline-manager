import { Container, Graphics } from 'pixi.js'

// The fabric follows a gust from the mast to the narrow tip. Each two-unit
// column is a strip of cloth, so the silhouette stays on the pixel grid.
export function createWindsock() {
  const mast = new Container()
  const pole = new Graphics()
    .rect(-3, 0, 6, 76).rect(-5, 74, 10, 4).fill(0x332438)
    .rect(-2, 1, 4, 74).fill(0x887086)
    .rect(-2, 2, 2, 73).rect(-4, 74, 8, 2).fill(0xffefc8)
    .rect(-2, -2, 4, 4).fill(0xffb948)
    .rect(2, 3, 6, 3).fill(0x40273a)
  const cloth = new Graphics()
  mast.addChild(pole, cloth)
  mast.position.set(207, 66)
  let lastFrame = -1
  function update(time: number) {
    const frame = Math.floor(time * 12)
    if (lastFrame === frame) return
    lastFrame = frame
    const t = frame / 12
    cloth.clear()
    for (let i = 0; i < 34; i++) {
      const u = i / 33
      const lift = Math.sin(t * 1.6 - u * 1.9) * 4 + Math.sin(t * 5 - u * 6) * 2.5
      const middle = 4 + Math.round(u * (10 + lift) / 2) * 2
      const radius = Math.round(5 - u * 2.5) * 2
      const x = 7 + 2 * i
      const top = middle - radius
      const red = Math.floor(i / 7) % 2 === 0
      cloth.rect(x, top - 1, 2.5, 2 * radius + 2).fill(0x6f2c39)
        .rect(x, top, 2.5, 2 * radius).fill(red ? 0xf64a1c : 0xfff4e6)
        .rect(x, top + 1, 2.5, 3).fill(red ? 0xff9544 : 0xffffff)
        .rect(x, middle + radius - 4, 2.5, 4).fill(red ? 0xb8251d : 0xc3a8bc)
    }
    cloth.rect(5, -4, 4, 16).fill(0x912139).rect(5, -3, 2, 14).fill(0xff8426)
  }
  return { mast, update }
}

export function createApron() {
  const cones = new Container()
  // Project the high wing onto the concrete, keeping the contact shadows
  // underneath the three wheels. The parked plane has its own transparent layer.
  const shadow = new Graphics().poly([
    315, 414, 349, 402, 378, 398, 469, 368, 262, 307, 268, 301, 308, 296,
    533, 353, 662, 317, 612, 303, 626, 298, 692, 309, 733, 299, 745, 303,
    716, 316, 767, 331, 748, 337, 684, 325, 590, 368, 747, 416, 740, 424,
    701, 430, 535, 388, 424, 419, 390, 424, 354, 423, 334, 420,
  ]).fill({ color: 0x342150, alpha: 0.67 })
    .ellipse(391, 421, 20, 4).ellipse(578, 409, 24, 4).fill({ color: 0x312046, alpha: 0.72 })
  for (const [x, y] of [[798, 389], [818, 382], [304, 388]]) {
    const cone = new Graphics()
      .rect(-18, -2, 22, 4).fill({ color: 0x412843, alpha: 0.5 })
      .rect(-10, -5, 20, 6).fill(0x482037)
      .rect(-9, -5, 17, 3).rect(-6, -11, 12, 6).rect(-4, -17, 8, 6).rect(-2, -24, 4, 8).fill(0xc83919)
      .rect(-8, -5, 12, 2).rect(-6, -9, 8, 4).rect(-4, -16, 5, 4).rect(-2, -24, 2, 6).fill(0xff8224)
      .rect(-5, -12, 10, 3).rect(-3, -19, 6, 3).fill(0xffffe8)
    cone.position.set(x, y)
    cones.addChild(cone)
  }
  return { cones, shadow }
}

// A few highlights on the puddles, and the taxiway edge lights in the distance.
export function createGlints() {
  const group = new Container()
  const points = [[196, 336], [548, 467], [702, 425], [601, 455], [155, 332]]
  const glints = points.map(([x, y]) => {
    const star = new Graphics().rect(-5, -1, 10, 2).rect(-1, -5, 2, 10).fill(0xfffbe0)
    star.position.set(x, y)
    group.addChild(star)
    return star
  })
  const lights = [[610, 170], [788, 112], [854, 92], [914, 70]].map(([x, y]) => {
    const light = new Graphics().circle(0, 0, 9).fill({ color: 0x59faff, alpha: 0.35 })
      .rect(-2, -2, 4, 4).fill(0xffffff)
    light.position.set(x, y)
    group.addChild(light)
    return light
  })
  return {
    group,
    update(t: number) {
      glints.forEach((star, i) => {
        star.scale.set(Math.max(0, Math.round(Math.sin(2.4 * t + i * 5) * 5 - 2)) / 2)
      })
      lights.forEach((light, i) => { light.alpha = Math.max(0, Math.sin(t * 2.6 - i * 0.5)) })
    },
  }
}
