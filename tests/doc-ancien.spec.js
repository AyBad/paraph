// An old Word file (.doc, Word 97-2003) cannot be read: the app explains how to convert it.
import { test, expect } from '@playwright/test';
import path from 'path';
import { startApp } from './helpers.js';

test('fichier .doc : explication pour le convertir', async ({ page }) => {
  await startApp(page);
  await page.setInputFiles('.file', path.resolve('samples/ancien-format-word-97.doc'));
  await expect(page.locator('.modal')).toContainText('Ancien format Word');
  await expect(page.locator('.modal ol.steps li')).toHaveCount(3);
  await page.locator('.modal .ok').tap();
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(page.locator('.editor')).toHaveCount(0);
});

test('fichier .doc renommé en .docx : reconnu quand même', async ({ page }) => {
  await startApp(page);
  const fs = await import('fs');
  await page.setInputFiles('.file', { name: 'questionnaire.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: fs.readFileSync('samples/ancien-format-word-97.doc') });
  await expect(page.locator('.modal')).toContainText('Ancien format Word');
});
