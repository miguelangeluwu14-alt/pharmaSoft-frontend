import { expect, test } from '@playwright/test';
import { iniciarSesion } from './apoyo';

// Estos casos NO confirman ventas ni modifican el inventario.
// Se apoyan en un cliente y producto activos existentes en la base de desarrollo.
const clientePrueba = process.env.E2E_CLIENTE_BUSQUEDA ?? 'Martinez';
const productoPrueba = process.env.E2E_PRODUCTO_BUSQUEDA ?? 'Vitamina B12';

async function seleccionarCliente(page: import('@playwright/test').Page) {
  await page.getByTestId('buscar-cliente').fill(clientePrueba);
  const opcion = page.getByTestId('opcion-cliente').first();
  await expect(opcion).toBeVisible();
  await opcion.click();
}

test('E2E-08: venta con cantidad mayor al stock se bloquea antes de confirmar', async ({ page }) => {
  await iniciarSesion(page, 'vendedor', '/ventas/nueva');
  await seleccionarCliente(page);

  await page.getByTestId('buscar-producto').fill(productoPrueba);
  const opcion = page.getByTestId('opcion-producto').first();
  await expect(opcion).toBeVisible();
  const stock = Number(await opcion.getAttribute('data-stock'));
  expect(Number.isFinite(stock) && stock > 0).toBeTruthy();
  await opcion.click();

  await page.getByTestId('cantidad').last().fill(String(stock + 1));
  await expect(page.getByText(/Supera el stock/i)).toBeVisible();
  await page.getByRole('button', { name: 'Revisar venta' }).click();
  await expect(page.getByRole('dialog', { name: 'Confirmar venta' })).toHaveCount(0);
  // La validación cliente evita llegar al POST; la respuesta HTTP 409 se verifica aparte en Postman.
});

test('E2E-09: venta sin productos no puede confirmarse', async ({ page }) => {
  await iniciarSesion(page, 'vendedor', '/ventas/nueva');
  await seleccionarCliente(page);
  await expect(page.getByText(/Aún no hay productos/i)).toBeVisible();
  await page.getByRole('button', { name: 'Revisar venta' }).click();
  await expect(page.getByText(/Agregue al menos un producto/i)).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Confirmar venta' })).toHaveCount(0);
});

test('E2E-11: al filtrar Ventas desde página 3 vuelve a página 1 y conserva filtro tras F5', async ({ page }) => {
  await iniciarSesion(page, 'admin', '/ventas?pagina=2&tamanio=10&orden=fecha&dir=desc');
  await expect(page.getByTestId('tabla-ventas')).toBeVisible();
  await expect(page).toHaveURL(/pagina=2/);

  await page.getByLabel('Desde').fill('2026-01-01');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/pagina=0/);
  await expect(page).toHaveURL(/desde=2026-01-01/);
  await page.reload();
  await expect(page.getByLabel('Desde')).toHaveValue('2026-01-01');
  await expect(page).toHaveURL(/pagina=0/);
});
