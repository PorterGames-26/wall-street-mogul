module.exports = ({ test, fixture, assert }) => {
  test('bank explains the rate, second shop shows the real buildout, rush pays', async p => {
    const s = JSON.parse(fixture('live-1-n-boutique')); s.t = s.t - s.t % 24 + 12; s.cash += 90000; s.L.cap += 90000; s.speed = 0; s.queue = [];
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    await p.page.click('[data-tab=office]'); await p.page.locator('#bank').scrollIntoViewIfNeeded(); await p.shot('bank');
    assert(/history/.test(await p.page.textContent('#bank')));
    await p.page.click('[data-tab=office]'); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); await p.page.waitForTimeout(1500);
    const keys = await p.page.evaluate(() => [...document.querySelectorAll('#rTk .tk')][0].querySelector('.p').textContent);
    for (const b of await p.page.locator('#rTops button').all()) if (keys.includes(await b.locator('span').first().textContent())) await b.click();
    await p.shot('rush'); await p.page.click('#rBake'); assert(await p.page.textContent('#rS') !== '$0');
    await p.page.waitForSelector('#modal.on', { timeout: 45000 }); await p.shot('rush-end'); await p.dismiss();
  });
};
