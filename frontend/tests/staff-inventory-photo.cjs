// Run on an isolated demo server. Photos are generated locally and recognition is deterministic.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { ORIGIN, STAFF_KEY, PW, CHROME, WK } = process.env;
assert(STAFF_KEY && ['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

(async () => {
  const pw = require(PW || 'playwright');
  const browser = await pw[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const id = randomUUID();
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
  const api = async (action, data) => {
    const res = await page.request.post(ORIGIN + '/api/' + action, {
      headers: { Origin: ORIGIN },
      data,
    });
    assert(res.ok(), action + ' ' + res.status());
    return res.json();
  };
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let seeded = false;
  try {
    const [submitted, picked] = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 24;
      return ['orange', 'white'].map((color) => {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 24, 24);
        return canvas.toDataURL('image/jpeg');
      });
    });
    const original = [{ name: '책상', count: 1 }];
    await api('submit', {
      id,
      record: {
        name: '검증 고객',
        phone: '01000000000',
        size: '11~20평',
        type: '일반이사',
        inventory: original,
        consents: { contact: true, partner: true },
        photoConsent: true,
        photos: [submitted],
      },
    });
    seeded = true;
    await page.goto(ORIGIN + '/?staff#' + key);
    await page.locator('#staffFilter').fill(id.slice(0, 10));
    await page.locator('.staff-row:visible').click();
    await page.evaluate(() => {
      window.tf = { ready: async () => {} };
      window.cocoSsd = {
        load: async () => ({
          detect: () =>
            new Promise((resolve) => {
              window.releaseDetection = () => resolve([{ class: 'tv' }]);
            }),
        }),
      };
    });
    const edit = () => page.getByRole('button', { name: '짐 목록 수정' }).click();
    const panel = page.locator('.case-edit-panel[open]');
    const save = panel.getByRole('button', { name: '짐 목록 저장' });
    const close = async () => {
      await panel.getByRole('button', { name: '닫기' }).click();
      await panel.waitFor({ state: 'hidden' });
    };
    const upload = async () => {
      await panel.locator('.photo-access > summary').click();
      await panel
        .locator('[data-photo-input]')
        .setInputFiles({
          name: 'synthetic.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from(picked.split(',')[1], 'base64'),
        });
      await page.waitForFunction(() => typeof window.releaseDetection === 'function');
    };
    async function release() {
      await page.evaluate(() => {
        window.releaseDetection();
        delete window.releaseDetection;
      });
    }
    await edit();
    assert.equal(await panel.locator('.photo-row').count(), 0);
    await upload();
    assert(await save.isDisabled());
    await close();
    await edit();
    await release();
    assert.equal(await panel.locator('.photo-row').count(), 0);
    assert.equal(await panel.locator('.item-row').count(), 1);
    const count = panel.locator('input[data-count-index]').first();
    for (const invalid of ['0', '200', '1.5']) {
      await count.fill(invalid);
      await save.click();
      assert(await panel.isVisible());
      assert(!(await count.evaluate((el) => el.checkValidity())));
    }
    await count.fill('2');
    await upload();
    await release();
    await panel.getByText('사진에서 찾음').waitFor();
    await save.click();
    await panel.waitFor({ state: 'hidden' });
    const saved = await api('staff', { id, key });
    assert.deepEqual(saved.inventory, original);
    assert.deepEqual(saved.photos, [submitted]);
    assert.equal(saved.photoConsent, true);
    assert.deepEqual(saved.consultation.changes.inventory, [
      { name: '책상', count: 2 },
      { name: 'TV', count: 1, source: '사진 제안' },
    ]);
    assert(!JSON.stringify(saved.consultation).includes('data:image'));
    await edit();
    assert.equal(await panel.locator('.photo-row').count(), 0);
    assert.equal(await panel.locator('.item-row').count(), 2);
    await close();
    assert.deepEqual(errors, []);
    console.log(
      'PASS saved customer photo and consent, canceled pending detection, staff quantity validation, derived inventory and no staff photo persistence',
    );
  } finally {
    try {
      if (seeded) await api('remove', { id, key });
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
