const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const base = pathToFileURL(path.resolve(__dirname, '..')).href;
  await page.goto(base + '/contact.html');

  // initial state: no red borders before typing
  console.log('invalid styling before typing:', await page.locator('.field.invalid').count());

  // empty submit -> inline errors, no success
  await page.click('#contact-submit');
  await page.waitForTimeout(150);
  console.log('empty submit success shown?', await page.isVisible('#form-success'));
  console.log('inline errors visible:', await page.locator('.field-error:visible').count());

  // bad email
  await page.fill('#contact-name', 'Jeet Test');
  await page.fill('#contact-email', 'not-an-email');
  await page.fill('#contact-message', 'Hello, I would like a demo.');
  await page.click('#contact-submit');
  await page.waitForTimeout(150);
  console.log('bad email error visible:', await page.locator('#err-email').isVisible());

  // fix email and submit
  await page.fill('#contact-email', 'jeet@example.com');
  await page.click('#contact-submit');
  await page.waitForTimeout(1000);
  const successVisible = await page.isVisible('#form-success');
  const successText = await page.textContent('#form-success');
  const toastVisible = await page.evaluate(() => document.getElementById('toast').classList.contains('show'));
  const toastBox = await page.locator('#toast').boundingBox();
  console.log('success visible:', successVisible, '| text has Message sent:', /Message sent/.test(successText));
  console.log('toast shown:', toastVisible, '| toast box:', JSON.stringify(toastBox), 'viewport:', await page.evaluate(() => [innerWidth, innerHeight]));
  await page.screenshot({ path: 'contact-success.png' });

  // send another message
  await page.click('#contact-reset');
  await page.waitForTimeout(150);
  console.log('form restored:', !(await page.isVisible('#form-success')), '| fields visible:', await page.locator('#contact-name').isVisible(), '| name focused:', await page.evaluate(() => document.activeElement.id));

  // error state screenshot
  await page.fill('#contact-email', 'bad');
  await page.click('#contact-submit');
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'contact-errors.png' });

  const m = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await m.goto(base + '/index.html');
  await m.click('.nav-toggle');
  console.log('mobile nav open:', await m.isVisible('#site-nav'));
  await m.keyboard.press('Escape');
  console.log('mobile nav closed by Escape:', !(await m.isVisible('#site-nav')));
  console.log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})();
