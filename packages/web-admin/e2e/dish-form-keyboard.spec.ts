import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { test, expect, type Page } from '@playwright/test'

const LIST_URL = '/restaurants/rest-1/dishes'
const PAUSE = 800
const VIDEO_DIR = resolve(__dirname, '.artifacts/keyboard-video')
const VIDEO_TARGET = resolve(__dirname, 'videos/dish-form-keyboard.webm')

const EXPECTED_FOCUS_ORDER = [
  'Volver a la lista de platos', 'dish-name', 'dish-price', 'dish-category', 'dish-available',
  'dish-description', 'dish-ingredient', 'dish-ingredient-qty', 'Añadir ingrediente', 'Cancelar', 'Guardar'
]

/** Identificador legible del elemento con foco: id, aria-label o texto. */
async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    return el.id || el.getAttribute('aria-label') || el.textContent?.trim() || el.tagName
  })
}

/** El elemento activo debe ser visible y mostrar un contorno sólido de ≥ 2px. */
async function expectFocusVisible(page: Page) {
  const info = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    return {
      visible: rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight,
      focusVisible: el.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth)
    }
  })
  expect(info.visible, 'el elemento con foco es visible').toBe(true)
  expect(info.focusVisible, 'coincide con :focus-visible').toBe(true)
  expect(info.outlineStyle).toBe('solid')
  expect(info.outlineWidth).toBeGreaterThanOrEqual(2)
}

test('formulario de platos completable solo con teclado', async ({ browser }) => {
  // Inicio de sesión fuera de la grabación: se reutiliza el estado de sesión.
  const loginContext = await browser.newContext()
  const loginPage = await loginContext.newPage()
  await loginPage.goto('/login')
  await loginPage.locator('#email').fill('admin@resttek.com')
  await loginPage.locator('#password').fill('admin@resttek.com')
  await loginPage.getByRole('button', { name: 'Iniciar sesión' }).click()
  await loginPage.waitForURL('**/dashboard')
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
  const press = async (key: string, ms = PAUSE) => {
    await page.keyboard.press(key)
    await pause(ms)
  }
  const type = async (text: string) => {
    await page.keyboard.type(text, { delay: 90 })
    await pause()
  }
  /** Tab/Shift+Tab hasta que el elemento activo cumpla la condición (máx. 40 pulsaciones). */
  const tabUntil = async (target: string, { reverse = false, includes = false } = {}) => {
    for (let i = 0; i < 40; i++) {
      await press(reverse ? 'Shift+Tab' : 'Tab', 350)
      const name = await focused(page)
      if (includes ? name.includes(target) : name === target) return
    }
    throw new Error(`No se alcanzó "${target}" con el teclado`)
  }

  await page.goto(LIST_URL)
  await expect(page.getByRole('heading', { name: 'Platos' })).toBeVisible()
  await pause(1500)

  // 1. Entrar en "Nuevo plato" tabulando hasta el enlace y pulsando Enter.
  await tabUntil('Nuevo plato', { includes: true })
  await press('Enter', 1200)
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo plato' })).toBeVisible()

  // 2. Recorrer el formulario con Tab hasta Guardar, comprobando foco visible y orden.
  await tabUntil('Volver a la lista de platos')
  await expectFocusVisible(page)
  const visited = [await focused(page)]
  while (visited[visited.length - 1] !== 'Guardar') {
    await press('Tab')
    await expectFocusVisible(page)
    visited.push(await focused(page))
    expect(visited.length).toBeLessThan(30)
  }
  expect(visited).toEqual(EXPECTED_FOCUS_ORDER)

  //    Enter en Guardar con el formulario vacío → resumen de errores con foco.
  await press('Enter', 1200)
  const summary = page.locator('#error-summary')
  await expect(summary).toBeFocused()
  await expect(summary).toContainText('Hay 2 errores en el formulario')
  await expect(page.locator('#dish-name')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#dish-price')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#dish-name-error')).toHaveText('El nombre es obligatorio')
  await expect(page.locator('#dish-price-error')).toHaveText('El precio debe ser mayor que 0')
  await pause(1500)

  // 3. Enter en un enlace del resumen → el foco va al primer campo erróneo.
  await press('Tab')
  await expect(summary.getByRole('link', { name: 'El nombre es obligatorio' })).toBeFocused()
  await expectFocusVisible(page)
  await press('Enter')
  await expect(page.locator('#dish-name')).toBeFocused()
  await expectFocusVisible(page)

  // 4. Hasta ingredientes: intentar añadir sin seleccionar (error), elegir con flechas y añadir.
  await tabUntil('dish-ingredient')
  await press('Tab') // cantidad
  await press('Tab') // botón añadir
  await expect(page.getByRole('button', { name: 'Añadir ingrediente' })).toBeFocused()
  await press('Enter')
  await expect(page.locator('#dish-ingredient-error')).toHaveText('Selecciona un ingrediente')
  await expect(page.locator('#dish-ingredient')).toHaveAttribute('aria-invalid', 'true')
  await press('Shift+Tab')
  await press('Shift+Tab')
  await expect(page.locator('#dish-ingredient')).toBeFocused()
  await press('ArrowDown')
  await expect(page.locator('#dish-ingredient')).not.toHaveValue('')
  await expect(page.locator('#dish-ingredient-error')).toHaveCount(0)
  await press('Tab')
  await page.keyboard.press('Control+A')
  await type('2')
  await press('Tab')
  await press('Enter')
  await expect(page.locator('[aria-live="polite"]')).toContainText(/Ingrediente .+ añadido/)
  await expect(page.locator('.ingredient-chip')).toHaveCount(1)
  await expect(page.locator('#dish-ingredient')).toBeFocused()

  // 5. Quitar el ingrediente con su botón; el foco queda coherente (select).
  await press('Shift+Tab')
  await expect(page.getByRole('button', { name: /^Quitar / })).toBeFocused()
  await expectFocusVisible(page)
  await press('Enter')
  await expect(page.locator('[aria-live="polite"]')).toContainText(/Ingrediente .+ quitado/)
  await expect(page.locator('.ingredient-chip')).toHaveCount(0)
  await expect(page.locator('#dish-ingredient')).toBeFocused()

  // 6. Volver a los campos con Shift+Tab y rellenar con datos correctos.
  await tabUntil('dish-name', { reverse: true })
  const dishName = `Paella ${Date.now().toString().slice(-5)}`
  await type(dishName)
  await press('Tab')
  await page.keyboard.press('Control+A')
  await type('14.5')
  await press('Tab')
  await expect(page.locator('#dish-category')).toBeFocused()
  await press('ArrowDown') // principal → postre
  await press('Tab')
  await expect(page.locator('#dish-available')).toBeFocused()
  await press('ArrowDown') // Sí → No
  await press('ArrowUp') // No → Sí
  await press('Tab')
  await type('Arroz con marisco, preparado solo con el teclado')
  await press('Tab')
  await expect(page.locator('#dish-ingredient')).toBeFocused()
  await press('ArrowDown')
  await press('Tab')
  await page.keyboard.press('Control+A')
  await type('3')
  await press('Tab')
  await press('Enter')
  await expect(page.locator('.ingredient-chip')).toHaveCount(1)
  await expect(page.locator('.field-error')).toHaveCount(0)
  await tabUntil('Guardar')
  await expectFocusVisible(page)
  await pause(1000)
  await press('Enter', 1500)

  // 7. Redirección a la lista y el plato aparece.
  await expect(page).toHaveURL(new RegExp(`${LIST_URL}$`))
  await expect(page.getByRole('cell', { name: dishName })).toBeVisible()
  await pause(2500)

  // Cerrar el contexto finaliza el vídeo; se copia a una ruta estable.
  const video = page.video()!
  await context.close()
  mkdirSync(resolve(__dirname, 'videos'), { recursive: true })
  copyFileSync(await video.path(), VIDEO_TARGET)
})
