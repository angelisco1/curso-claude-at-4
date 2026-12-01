import { test, expect } from '@playwright/test'

test('la pantalla de login carga con el título RestTek', async ({ page }) => {
  await page.goto('/login')
  await expect(page).toHaveTitle(/RestTek/)
})
