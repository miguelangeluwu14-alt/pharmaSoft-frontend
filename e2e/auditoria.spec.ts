import { expect, test } from '@playwright/test';
import { iniciarSesion } from './apoyo';

test('E2E-12: administrador consulta y filtra la auditoría, persiste en URL tras F5', async ({ page }) => {
  await iniciarSesion(page, 'admin', '/auditoria');
  await expect(page).toHaveURL(/\/auditoria(?:\?.*)?$/);
  await expect(page.getByTestId('tabla-auditoria')).toBeVisible();
  await page.getByTestId('filtro-accion').fill('VENTA_REGISTRADA');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/accion=VENTA_REGISTRADA/);
  await page.reload();
  await expect(page.getByTestId('filtro-accion')).toHaveValue('VENTA_REGISTRADA');
  await expect(page.getByTestId('tabla-auditoria')).toBeVisible();
});

test('E2E-13: vendedor no ve Auditoría y no puede abrirla por URL', async ({ page }) => {
  await iniciarSesion(page, 'vendedor');
  await expect(page.getByRole('link', { name: 'Auditoría' })).toHaveCount(0);
  await page.goto('/auditoria');
  await expect(page.getByRole('heading', { name: /Acceso denegado/i })).toBeVisible();
});
