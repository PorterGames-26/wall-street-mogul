module.exports = ({ test, fixture, assert }) => {
  for (const [f, mode] of [['live-1-br-boutique', 'br'], ['live-1-n-bar', 'n'], ['live-1-fb-pizza', 'fb']]) test('upgrades, seasons and daily challenge: ' + f, async p => {
    const s = JSON.parse(fixture(f)); s.cash += 30000; s.L.cap += 30000; s.speed = 0; s.queue = []; s.t = 24 * 660 / 2 - 60 * 24 + 24 * 25 + 22; // late December, 10 PM
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    await p.page.click('[data-tab=shop]'); await p.page.locator('[data-act=upg]').first().evaluate(e => e.scrollIntoView({ block: 'center' })); await p.shot('ups-' + mode);
    const n = await p.page.locator('[data-act=upg]').count(); for (let i = 0; i < n; i++) await p.page.locator('[data-act=upg]').first().click();
    assert.strictEqual(await p.page.locator('[data-act=upg]').count(), 0);
    const t = p.page.locator('[data-act=temps]'); if (await t.count()) { await t.click(); assert.strictEqual(await t.count(), 0); }
    await p.shot('ups2-' + mode); await p.page.click('[data-tab=city]'); await p.shot('ups-map-' + mode);
    await p.page.click('[data-spd="3"]'); await p.skip(12000);
    await p.dismiss(); await p.page.click('[data-tab=goals]'); assert(/daily challenge/.test(await p.page.textContent('#pB'))); await p.shot('goals-' + mode);
  });
};
