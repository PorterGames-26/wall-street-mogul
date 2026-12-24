module.exports = ({ test, fixture, assert }) => {
  for (const m of ['n', 'br', 'fb']) test('opening, tour and first shop: ' + m, async p => {
    await p.start({}); await p.shot('tut-setup1-' + m); await p.page.click('#suNext'); await p.page.click(`[data-su=diff][data-v=${m}]`); await p.shot('tut-setup2-' + m); await p.page.click('#suNext'); await p.page.fill('#suF', 'Dee'); await p.shot('tut-setup3-' + m); await p.page.click('#suGo'); await p.page.click('#mkDone');
    for (let i = 0; i < 4; i++) { await p.skip(400); if (i < 4) await p.shot(`tut-feed${i}-` + m); await p.page.click('#feedGo'); }
    await p.shot('tut-day1-' + m); if (m === 'fb') await p.page.click('[data-act=sbaLoan]'); else await p.page.click('#sheet [data-act=ok]'); await p.skip(600); assert(await p.page.isVisible('#mami.on')); await p.shot('tut-lease-' + m);
    await p.page.click('#card .go'); await p.shot('tut-sign-' + m); await p.page.click('[data-act=openDo]'); await p.dismiss(); await p.skip(600); await p.dismiss(); await p.skip(600); await p.shot('tut-shop-' + m);
    await p.page.click('[data-tab=shop]'); await p.skip(600); await p.shot('tut-price-' + m); await p.page.click('[data-act=tourNext]'); await p.skip(600); await p.page.click('[data-tab=office]'); await p.skip(600); await p.shot('tut-hire-' + m); assert(await p.page.isVisible('[data-act=iv]')); await p.page.click('[data-act=tourNext]'); await p.skip(600); await p.shot('tut-rush-' + m); await p.page.click('[data-act=tourNext]'); await p.skip(600);
    await p.page.click('[data-tab=office]'); await p.skip(600); await p.shot('tut-office-' + m); await p.page.click('[data-act=tourNext]'); await p.shot('tut-win-' + m); assert(/How to win/.test(await p.page.textContent('#sheet'))); await p.page.click('#sheet [data-act=ok]');
    assert.strictEqual(JSON.parse(await p.get('wsm-save-v1')).tour, null); await p.page.click('#help'); await p.shot('tut-help-' + m); await p.page.click('[data-act=tourAgain]'); await p.skip(600); assert(await p.page.isVisible('#mami.on')); await p.page.click('[data-act=tourSkip]');
  });
  test('tips show once, and old saves are not dragged through the tour', async p => {
    const s = JSON.parse(fixture('live-1-n-pizza')); s.queue = []; s.speed = 0; s.stats.lost = 50; await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss(); await p.skip(21000);
    const t = await p.page.textContent('#mami'); assert(t.length > 20 && !/Skip the tour/.test(t)); await p.shot('tip'); await p.page.click('[data-act=tipOk]'); await p.skip(21000); assert.notStrictEqual(await p.page.textContent('#mami'), t);
  });
};
