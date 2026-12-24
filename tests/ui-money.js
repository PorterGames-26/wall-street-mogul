module.exports = ({ test, fixture, assert }) => {
  test('bank explains the rate, second shop shows the real buildout, rush pays', async p => {
    const s = JSON.parse(fixture('live-1-n-boutique')); s.t = s.t - s.t % 24 + 12; s.cash += 90000; s.L.cap += 90000; s.speed = 0; s.queue = [];
    await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    await p.page.click('[data-tab=office]'); await p.page.locator('#bank').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.shot('bank');
    assert(/history/.test(await p.page.textContent('#bank')));
    await p.page.click('[data-tab=office]'); await p.page.click('[data-tab=shop]'); await p.page.click('[data-act=rush]'); await p.skip(1500);
    const keys = await p.page.evaluate(() => [...document.querySelector('#rTk .tk').querySelectorAll('[data-k]')].map(i => i.dataset.k));
    for (const k of keys) await p.page.click(`#rTops [data-top="${k}"]`);
    await p.skip(2000); assert(await p.page.locator('#rTk .tk').count() > 0); await p.page.click('#rQuit'); await p.page.waitForSelector('#modal.on'); await p.dismiss();
  });
};
