// Shared setup for the browser tests (puppeteer-core drives your installed Chrome).
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

// The site under test: the local dev app by default.
export const BASE = (process.env.E2E_BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '');

// Chrome: CHROME_PATH if set, otherwise the usual install location per OS.
export function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = {
    win32: ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  }[process.platform] ?? [];
  const found = candidates.find(existsSync);
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH to your Chrome/Chromium executable.');
  return found;
}

export const launchBrowser = () =>
  puppeteer.launch({ executablePath: chromePath(), headless: 'new', args: ['--hide-scrollbars', '--no-sandbox'] });

// Screenshots go to e2e/screenshots/<test name>/ (ignored by git)
export function outDir(name) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'screenshots', name);
  mkdirSync(dir, { recursive: true });
  return dir.replaceAll('\\', '/');
}
