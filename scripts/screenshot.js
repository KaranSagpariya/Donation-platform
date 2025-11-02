import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const screenshotsDir = join(rootDir, 'screenshots');

const baseUrl = 'http://localhost:5173';
const pages = [
  { route: '/', name: 'home' },
  { route: '/identity', name: 'identity' },
  { route: '/campaigns', name: 'campaigns' },
  { route: '/donate', name: 'donate' },
  { route: '/dashboard', name: 'dashboard' },
];

async function waitForServer(url, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          req.destroy();
          resolve();
        });
        req.on('error', reject);
        req.setTimeout(1000, () => {
          req.destroy();
          reject(new Error('Timeout'));
        });
      });
      return true;
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`Server at ${url} not ready after ${maxAttempts} attempts`);
}

async function takeScreenshots() {
  console.log('📸 Starting screenshot capture...\n');

  // Ensure screenshots directory exists
  if (!existsSync(screenshotsDir)) {
    await mkdir(screenshotsDir, { recursive: true });
    console.log(`✓ Created screenshots directory`);
  }

  // Wait for server to be ready
  console.log('⏳ Waiting for dev server to be ready...');
  try {
    await waitForServer(baseUrl);
    console.log('✓ Server is ready\n');
  } catch (e) {
    console.error('❌ Error: Dev server is not running. Please start it with: npm run dev');
    process.exit(1);
  }

  // Launch browser
  console.log('🌐 Launching browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();

  // Set viewport size
  await page.setViewport({
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
  });

  // Take screenshots of each page
  for (const { route, name } of pages) {
    try {
      console.log(`📷 Capturing ${name}...`);
      const url = `${baseUrl}${route}`;
      
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000,
      });

      // Wait a bit for any animations/transitions
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Take full page screenshot
      const screenshotPath = join(screenshotsDir, `${name}.png`);
      await page.screenshot({
        path: screenshotPath,
        fullPage: true,
        type: 'png',
      });

      console.log(`  ✓ Saved: screenshots/${name}.png`);
    } catch (error) {
      console.error(`  ❌ Failed to capture ${name}:`, error.message);
    }
  }

  await browser.close();
  console.log('\n✅ Screenshot capture complete!');
  console.log(`📁 Screenshots saved to: ${screenshotsDir}`);
}

takeScreenshots().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});

