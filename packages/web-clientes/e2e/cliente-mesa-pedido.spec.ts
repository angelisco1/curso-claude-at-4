import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { test, expect, type APIRequestContext } from '@playwright/test'

const API = 'http://localhost:3000/api/v1'
const RESTAURANT_ID = 'rest-1'
const PAUSE = 800
const VIDEO_DIR = resolve(__dirname, '.artifacts/mesa-pedido-video')
const VIDEO_TARGET = resolve(__dirname, 'videos/cliente-mesa-pedido.webm')

async function api_login(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post(`${API}/auth/login`, { data: { email, password: email } })
  expect(res.ok()).toBe(true)
  return (await res.json()).token
}

/** Libera las mesas grandes que haya podido ocupar una ejecución anterior (el seed no restablece estados). */
async function liberar_mesas(request: APIRequestContext) {
  const token = await api_login(request, 'admin@resttek.com')
  const headers = { Authorization: `Bearer ${token}` }
  const res = await request.get(`${API}/restaurants/${RESTAURANT_ID}/tables`, { headers })
  const tables: { id: string; capacity: number; status: string }[] = await res.json()
  for (const t of tables.filter(t => t.capacity >= 5 && t.status === 'ocupada')) {
    await request.patch(`${API}/restaurants/${RESTAURANT_ID}/tables/${t.id}/status`, { headers, data: { status: 'libre' } })
  }
}

test('un cliente elige mesa para 5 personas y hace un pedido', async ({ browser, request }) => {
  await liberar_mesas(request)

  // Inicio de sesión fuera de la grabación: se reutiliza el estado de sesión.
  const loginContext = await browser.newContext()
  const loginPage = await loginContext.newPage()
  await loginPage.goto('/login')
  await loginPage.locator('#email').fill('cliente1@resttek.com')
  await loginPage.locator('#password').fill('cliente1@resttek.com')
  await loginPage.getByRole('button', { name: 'Iniciar sesión' }).click()
  await loginPage.waitForURL(url => !url.pathname.includes('/login'))
  const storageState = await loginContext.storageState()
  await loginContext.close()

  mkdirSync(VIDEO_DIR, { recursive: true })
  const context = await browser.newContext({
    storageState,
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } }
  })
  const page = await context.newPage()
  const pause = (ms = PAUSE) => page.waitForTimeout(ms)

  await page.goto('/restaurants')
  await expect(page.getByRole('heading', { name: 'Restaurantes' })).toBeVisible()
  await pause()

  await page.getByRole('link', { name: /Restaurante El Gourmet/ }).click()
  await expect(page.getByText('Elige dónde vas a sentarte antes de pedir')).toBeVisible()
  await pause()

  await page.locator('.chips').getByRole('button', { name: '5', exact: true }).click()
  await expect(page.locator('.free-label')).toContainText('para 5 personas')
  // Las mesas de menos de 5 plazas quedan deshabilitadas (atenuadas).
  await expect(page.getByRole('button', { name: /Mesa 1, 2 personas/ })).toBeDisabled()
  await pause()

  const mesa = page.getByRole('button', { name: /Mesa 5, 6 personas, Libre/ })
  await expect(mesa).toBeEnabled()
  await mesa.click()
  await expect(page.getByText('Mesa M5').first()).toBeVisible()
  await expect(page.getByText('Elegida en sala')).toBeVisible()
  await pause()

  await page.getByRole('button', { name: 'Continuar a la carta' }).click()
  await page.waitForURL(`**/restaurants/${RESTAURANT_ID}`)
  await expect(page.getByText('Mesa M5')).toBeVisible()
  await pause()

  await page.getByRole('button', { name: 'Añadir' }).first().click()
  await pause()
  await page.getByRole('link', { name: /carrito/i }).first().click()
  await page.waitForURL('**/cart')
  await expect(page.getByText('Mesa M5')).toBeVisible()
  await pause()

  await page.getByRole('button', { name: 'Confirmar pedido' }).click()
  await page.waitForURL('**/orders/*')
  await expect(page.getByRole('heading', { name: /Pedido #/ })).toBeVisible()
  await pause(1500)

  // El pedido queda asociado a la mesa elegida (la API solo expone tableId).
  const token = await api_login(request, 'cliente1@resttek.com')
  const orders = await (await request.get(`${API}/orders/mine`, { headers: { Authorization: `Bearer ${token}` } })).json()
  expect(orders.some((o: { tableId: string | null }) => o.tableId === 'table-rest-1-05')).toBe(true)

  const video = page.video()
  await context.close()
  copyFileSync(await video!.path(), VIDEO_TARGET)
})
