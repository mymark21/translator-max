const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACTS_DIR = '/Users/terry/.gemini/antigravity-cli/brain/239ce65c-4113-40fd-9ca5-31126a656837';

async function capture() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2
  });

  const page = await context.newPage();

  console.log('1. Navigating to Home (http://localhost:3000)...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Home Hero screenshot
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'home_hero.png'),
    clip: { x: 0, y: 0, width: 1280, height: 750 }
  });
  console.log('✔ home_hero.png saved');

  // Scroll to Home Pricing Section
  const pricingSection = await page.waitForSelector('#pricing-section', { state: 'visible' });
  await pricingSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);

  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'home_pricing_section.png')
  });
  console.log('✔ home_pricing_section.png saved');

  // Scroll to Footer
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'footer_compliance.png')
  });
  console.log('✔ footer_compliance.png saved');

  // Dedicated /pricing page
  console.log('2. Navigating to /pricing...');
  await page.goto('http://localhost:3000/pricing', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'pricing_page.png')
  });
  console.log('✔ pricing_page.png saved');

  // Click Upgrade button to capture Pricing Modal
  const upgradeBtn = await page.waitForSelector('button:has-text("Upgrade to Pro — $3.99 / mo")', { state: 'visible' });
  await upgradeBtn.click();
  await page.waitForTimeout(600);

  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'pricing_modal.png')
  });
  console.log('✔ pricing_modal.png saved');

  await browser.close();
  console.log('All compliance screenshots captured successfully!');
}

capture().catch((err) => {
  console.error('Capture failed:', err);
  process.exit(1);
});
