import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4178 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(3500)
  await page.goto(server.resolvedUrls.local[0])
  const key = (k) => page.keyboard.press(k)
  const click = (t) => page.getByTitle(t, { exact: true }).click()
  const items = () => page.evaluate(() => JSON.parse(localStorage.getItem('tdc_elements') || '[]'))
  const camera = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('tdc_camera')))
  const drag = async (x, y, x2, y2) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x2, y2, { steps: 9 })
    await page.mouse.up()
  }
  const label = async (x, y, text) => {
    await page.mouse.dblclick(x, y)
    await page.locator('textarea').fill(text)
    await key('Enter')
  }
  // Drawings saved by the original release had no fill, opacity, or text preferences.
  await page.evaluate(() => {
    localStorage.setItem(
      'tdc_elements',
      JSON.stringify([
        {
          id: 'old',
          type: 'rectangle',
          x: 325,
          y: 250,
          width: 160,
          height: 80,
          points: [],
          strokeColor: '#000000',
          strokeWidth: 2,
        },
      ]),
    )
    sessionStorage.setItem('tdc_camera', JSON.stringify({ x: 0, y: 0, zoom: 0 }))
  })
  await page.reload()
  await page.waitForSelector('canvas')
  await page.mouse.click(385, 280)
  await key('Control+d')
  await key('Shift+s')
  await key('ArrowRight')
  assert.deepEqual(
    (await items()).map((item) => item.x),
    [326, 348],
  )
  await key('r')
  await drag(580, 390, 780, 480)
  await key('Shift+KeyS')
  await page.keyboard.type('tart')
  assert.equal(await page.locator('textarea').inputValue(), 'Start')
  await key('Escape')
  await page.mouse.click(680, 445)
  await page.keyboard.type('Vote')
  assert.equal(await page.locator('textarea').inputValue(), 'Vote')
  await key('Escape')
  await click('Clear canvas')
  await key('v')
  await page.getByRole('button', { name: 'dots', exact: true }).click()
  // Use real keyboard input rather than filling an unfocused field.
  const typing = page.locator('textarea')
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click()
  await drag(310, 270, 520, 380)
  await page.keyboard.type('Start here')
  assert.equal(await typing.inputValue(), 'Start here')
  const appearance = await typing.evaluate((el) => {
    const css = getComputedStyle(el)
    return [
      document.activeElement === el,
      el.placeholder,
      css.backgroundColor,
      css.borderWidth,
      css.outlineStyle,
      css.boxShadow,
    ]
  })
  assert.deepEqual(appearance, [true, '', 'rgba(0, 0, 0, 0)', '0px', 'none', 'none'])
  await key('Shift+Enter')
  await page.keyboard.type('Next')
  await key('Enter')
  assert.equal((await items())[0].text, 'Start here\nNext')
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click()
  await page.mouse.dblclick(400, 325)
  assert.ok(await typing.evaluate((el) => document.activeElement === el))
  await page.keyboard.type('Hello')
  await key('Enter')
  assert.equal((await items())[0].text, 'Hello')
  assert.equal((await items()).length, 1)
  await page.getByRole('button', { name: 'Text', exact: true }).click()
  await page.mouse.click(400, 325)
  await page.keyboard.type('Cancel me')
  assert.equal(await typing.inputValue(), 'Cancel me')
  await key('Escape')
  assert.equal((await items())[0].text, 'Hello')
  await key('v')
  await page.mouse.click(400, 325)
  await click('Fill #dbe4ff')
  await click('dashed')
  assert.equal((await items())[0].fillColor, '#dbe4ff')
  await label(400, 325, 'Input')
  await label(400, 325, 'Review')
  assert.equal((await items())[0].text, 'Review')
  await key('d')
  await drag(1070, 415, 830, 235)
  await click('Fill #b2f2bb')
  await label(950, 325, 'Approve?')
  await key('a')
  await drag(525, 325, 825, 325)
  await drag(675, 325, 675, 225)
  assert.deepEqual((await items())[2].bend, { x: 675, y: 225 })
  await page.mouse.click(700, 495)
  await page.mouse.click(675, 225)
  await page.getByText('Straighten', { exact: true }).click()
  assert.equal((await items())[2].bend, undefined)
  await key('Control+z')
  assert.equal((await items())[2].bend.y, 225)
  await label(410, 155, 'Order flow')
  assert.equal((await items()).length, 4)
  await page.mouse.dblclick(416, 160)
  await page.locator('textarea').fill('Discard')
  await key('Escape')
  assert.equal((await items())[3].text, 'Order flow')
  await page.mouse.click(675, 225)
  await page.waitForTimeout(80)
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
  const download = page.waitForEvent('download')
  await click('Export PNG')
  assert.match((await download).suggestedFilename(), /\.png$/)
  await page.mouse.click(400, 330)
  await page.keyboard.down('Shift')
  await page.mouse.click(950, 325)
  await page.keyboard.up('Shift')
  await click('Fill #ffec99')
  assert.equal((await items()).filter((i) => i.fillColor === '#ffec99').length, 2)
  await key('Control+d')
  assert.equal((await items()).length, 6)
  await key('Delete')
  assert.equal((await items()).length, 4)
  await drag(274, 118, 1100, 493)
  await key('Shift+ArrowRight')
  assert.equal((await items())[2].bend.x, 685)
  await key('Control+a')
  await key('Control+d')
  assert.equal((await items()).length, 8)
  await key('Control+z')
  assert.equal((await items()).length, 4)
  await click('Clear canvas')
  assert.equal((await items()).length, 0)
  await click('Undo')
  assert.equal((await items()).length, 4)
  await click('Redo')
  assert.equal((await items()).length, 0)
  await key('Control+z')
  await key('e')
  await page.mouse.move(410, 325)
  assert.equal((await items()).length, 4)
  await page.mouse.click(410, 325)
  assert.equal((await items()).length, 3)
  await key('Control+z')
  await key('v')
  await page.reload()
  await page.waitForSelector('canvas')
  assert.equal((await items())[2].bend.x, 685)
  const wheel = async (ctrlKey) =>
    page.locator('canvas').evaluate(
      (el, ctrlKey) =>
        el.dispatchEvent(
          new WheelEvent('wheel', {
            clientX: 500,
            clientY: 300,
            deltaX: 30,
            deltaY: 60,
            ctrlKey,
            cancelable: true,
          }),
        ),
      ctrlKey,
    )
  await wheel(false)
  const before = await camera()
  assert.equal(before.x, -30)
  assert.equal(before.y, -60)
  await wheel(true)
  const after = await camera()
  assert.ok(after.zoom < 1 && Math.abs((500 - after.x) / after.zoom - 530) < 1e-5)
  await page.locator('canvas').evaluate((el) => {
    for (const [type, scale] of [
      ['gesturestart', 1],
      ['gesturechange', 1.2],
      ['gestureend', 1.2],
    ]) {
      const event = new MouseEvent(type, { clientX: 500, clientY: 300, cancelable: true })
      Object.defineProperty(event, 'scale', { value: scale })
      el.dispatchEvent(event)
    }
  })
  assert.ok(Math.abs((await camera()).zoom - after.zoom * 1.2) < 0.0001)
  await key('Shift+1')
  await key('?')
  await page.locator('dialog').waitFor()
  assert.equal(await page.locator('dialog kbd').count(), 17)
  assert.equal(await page.locator('dialog nav a').count(), 2)
  await click('Close')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  await click('Keyboard shortcuts (?)')
  await page.locator('dialog').waitFor()
  await key('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.waitForSelector('canvas')
  if (process.env.SCREENSHOT)
    await page.screenshot({ path: process.env.SCREENSHOT.replace('.png', '-phone.png') })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  await click('Fit board')
  const mobileCamera = await camera()
  assert.ok(mobileCamera.zoom < 0.5)
  const session = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const first = { x: 135, y: 320, id: 1 }
  await touch('touchStart', [first, { x: 220, y: 320, id: 2 }])
  await touch('touchMove', [first, { x: 290, y: 320, id: 2 }])
  await touch('touchEnd', [])
  assert.ok((await camera()).zoom > mobileCamera.zoom)
  assert.equal((await items()).length, 4)
  const published = server.resolvedUrls.local[0]
  assert.equal(
    await page.locator('link[rel=canonical]').getAttribute('href'),
    'https://nexboard.vishalraghav.dev/',
  )
  const site = 'https://nexboard.vishalraghav.dev/'
  const schema = async () =>
    JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  const nodes = (await schema())['@graph']
  const entity = (type) => nodes.find((node) => node['@type'] === type)
  assert.equal(entity('WebSite').name, 'NexBoard')
  assert.equal(entity('WebApplication').author['@id'], entity('Person')['@id'])
  assert.equal(entity('WebPage').mainEntity['@id'], entity('WebApplication')['@id'])
  const sitemap = await (await page.request.get(published + 'sitemap.xml')).text()
  const robots = await (await page.request.get(published + 'robots.txt')).text()
  assert.ok(robots.includes('Sitemap: ' + site + 'sitemap.xml'))
  assert.ok(sitemap.includes('<loc>' + site + '</loc>'))
  const staticPage = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  })
  await staticPage.goto(published)
  assert.equal(await staticPage.locator('noscript nav a:visible').count(), 2)
  for (const path of ['guide.html', 'system-design.html']) {
    assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'))
    assert.equal(await staticPage.locator('noscript a[href="/' + path + '"]').count(), 1)
    await page.goto(published + path)
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), site + path)
    const article = await schema()
    assert.equal(article['@type'], 'TechArticle')
    assert.equal(article.headline, await page.locator('h1').textContent())
    assert.equal(article.url, site + path)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    if (path === 'guide.html')
      assert.equal(await page.locator('img').evaluate((img) => img.naturalWidth), 1280)
    else assert.equal(await page.getByRole('img', { name: 'Short link lookup' }).count(), 1)
  }
  await staticPage.close()
  assert.deepEqual(errors, [])
  console.log('Passed editor, history, export, gesture, reload, mobile and discovery checks.')
} finally {
  await browser.close()
  await server.close()
}
