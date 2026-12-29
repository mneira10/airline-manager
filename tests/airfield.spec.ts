import { expect, test } from '@playwright/test'

test('the public landing page stays independent of the game', async ({ page }) => {
  const gameRequests: string[] = []
  page.on('request', request => {
    if (request.url().includes('/airport/')) gameRequests.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading')).toHaveAccessibleName(/airline\s*manager/i)
  await expect(page.locator('.poster')).toHaveJSProperty('complete', true)
  expect(await page.locator('.poster').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(gameRequests).toEqual([])
})

test('pause freezes the airport while the camera remains usable', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', error => errors.push(error))
  await page.goto('/play')
  const canvas = page.locator('canvas')
  await page.getByRole('button', { name: 'Pause animation' }).click()
  await expect(page.getByRole('button', { name: 'Resume animation' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await canvas.focus()
  await page.mouse.move(580, 320)
  // Compare the actual scene, excluding the overlays and hover/focus changes.
  const frame = () => page.screenshot({ clip: { x: 160, y: 120, width: 880, height: 420 } })
  const home = await frame()
  expect((await frame()).equals(home)).toBe(true)
  await page.mouse.down()
  await page.mouse.move(540, 350, { steps: 3 })
  await page.mouse.up()
  expect((await frame()).equals(home)).toBe(false)
  await canvas.press('0')
  expect((await frame()).equals(home)).toBe(true)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  expect((await frame()).equals(home)).toBe(false)
  await page.getByRole('button', { name: 'Reset view' }).click()
  expect((await frame()).equals(home)).toBe(true)
  await page.getByRole('button', { name: 'Resume animation' }).click()
  await expect.poll(async () => (await frame()).equals(home)).toBe(false)
  expect(errors).toEqual([])
})

test('portrait starts framed, with motion optional and controls in reach', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/play')
  await expect(page.getByRole('button', { name: 'Resume animation' })).toBeInViewport()
  const zoomOut = page.getByRole('button', { name: 'Zoom out' })
  await expect(zoomOut).toBeDisabled()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(zoomOut).toBeEnabled()
  await page.setViewportSize({ width: 844, height: 390 })
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(zoomOut).toBeDisabled()
  await expect(page.locator('canvas')).toHaveCSS('width', '844px')
})

test('recovers from a temporary failure loading the aircraft', async ({ page }) => {
  let requests = 0
  await page.route('**/airport/caravan.png', route => {
    requests++
    if (requests === 1) return route.fulfill({ status: 503 })
    return route.continue()
  })
  await page.goto('/play')
  await expect(page.getByRole('button', { name: 'Pause animation' })).toBeVisible({ timeout: 15000 })
  expect(requests).toBe(2)
})
