import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("upload → diagnosis → improve → pay → download", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Sube tu CV y recibe tu diagnóstico gratis/ }).click();
  await expect(page).toHaveURL(/\/analizar/);

  await page.getByTestId("file-input").setInputFiles("tests/fixtures/cv.pdf");
  await expect(page.getByTestId("score")).toBeVisible();

  await page.getByRole("button", { name: /Mejorar mi CV/ }).click();
  await expect(page.getByTestId("preview")).toContainText("Banco Andino");

  await page.getByRole("button", { name: "✨ Mejorar" }).nth(1).click();
  await page.getByTestId("suggestion").getByRole("button", { name: "Aceptar" }).click();
  await expect(page.getByTestId("preview")).toContainText("Hacía dashboards en power bi para el área comercial.");

  await page.getByRole("button", { name: /Descargar PDF — S\/ 9.90/ }).click();
  await expect(page).toHaveURL(/\/listo\?orden=/);
  const download = page.waitForEvent("download");
  await page.getByTestId("download").click();
  const file = await (await download).path();
  expect(readFileSync(file).subarray(0, 4).toString()).toBe("%PDF");
});

test("an unpaid order cannot be downloaded", async ({ request }) => {
  const resume = JSON.parse(JSON.stringify({ basics: { name: "Test" } }));
  const created = await request.post("/api/orders", { data: { resume, lang: "es" } });
  expect(created.ok()).toBeTruthy();
  const { orderId } = await created.json();
  const pdf = await request.get(`/api/orders/${orderId}/pdf`);
  expect(pdf.status()).toBe(402);
});

test("an unsupported upload shows a friendly error", async ({ page }) => {
  await page.goto("/analizar");
  await page.getByTestId("file-input").setInputFiles({ name: "foto.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf at all") });
  await expect(page.locator(".alert")).toContainText("Solo aceptamos archivos PDF o Word");
});
