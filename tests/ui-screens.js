// Open every tab and sub-tab in every mode and business: nothing may crash or print NaN.
module.exports = ({ test, fixture, assert }) => {
  const all = []; for (const mode of ['br', 'n', 'fb']) for (const type of ['pizza', 'bar', 'boutique']) all.push([mode, type, `live-1-${mode}-${type}`], [mode, type, `live-2-${mode}-${type}`]); for (const x of ['n-owner', 'fb-owner', 'n-investor', 'fb-investor', 'fb-lien', 'n-fudge']) all.push([x.split('-')[0], x, 'live-2-' + x]);
  for (const [mode, type, file] of all) test('every screen opens: ' + file, async p => {
    const errs = []; p.page.on('pageerror', e => errs.push(e.message)); const s = JSON.parse(fixture(file)); s.speed = 0; s.queue = []; await p.start({ 'wsm-save-v1': JSON.stringify(s) }); await p.dismiss();
    const look = async w => { const m = await p.page.evaluate(() => (document.body.innerText.match(/.{0,40}(\bNaN\b|\bundefined\b|\[object).{0,20}/) || [])[0]); assert(!m, w + ' shows: ' + m); assert.deepStrictEqual(errs, [], w); };
    const keys = act => p.page.evaluate(a => [...document.querySelectorAll(`#panel [data-act=${a}]`)].map(b => b.dataset.k), act);
    let n = 0; for (const tab of ['shop', 'office', 'goals', 'news']) { await p.page.click(`[data-tab=${tab}]`); await look(tab); n++; if (tab !== 'office') continue;
      for (const k of await keys('offMain')) { await p.page.click(`#panel [data-act=offMain][data-k="${k}"]`); await p.dismiss(); await look('office ' + k); n++; for (const o of await keys('offTab')) { await p.page.click(`#panel [data-act=offTab][data-k="${o}"]`); await look('office ' + k + ' ' + o); n++; } } }
    assert(n >= (mode === 'fb' ? 12 : 6), 'only opened ' + n);
  });
};
