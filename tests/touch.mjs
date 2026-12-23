import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
})
const tap = (name) => page.getByRole('button', { name, exact: true }).tap()
page.setDefaultTimeout(6000)
try {
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:4173/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('.dailyGrid').waitFor()
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.waitForTimeout(300)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  for (const control of await page.locator('.dailyRow,.shortcuts button,.tiffinSlots button').all()) {
    const box = await control.boundingBox()
    assert(box.height >= 44 && box.width >= 44)
    assert(box.y + box.height < (await page.locator('nav').boundingBox()).y)
  }
  await tap('Complete Study')
  await tap('Mark Night tiffin')
  await tap('Taken Sample supplement Evening')
  await tap('Log food')
  await page.locator('.repeats button').first().tap()
  await tap('Add expense')
  await page.locator('.repeats button').first().tap()
  await page.waitForTimeout(250)
  await page.reload()
  await page.getByText('₹490', { exact: true }).waitFor()
  await page.getByText('2 entries', { exact: true }).waitFor()
  for (const name of ['Complete Study', 'Mark Night tiffin', 'Taken Sample supplement Evening']) {
    assert.equal(
      await page.getByRole('button', { name, exact: true }).getAttribute('aria-pressed'),
      'true',
    )
  }
  console.log('PASS seven offline taps logged five items, persisted after reload on touch viewport')
} finally {
  await browser.close()
}
