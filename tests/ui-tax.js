module.exports = ({ test, fixture, assert }) => {
  const K = 'wsm-save-v1', boot = async (p, f, fn) => { const s = JSON.parse(fixture(f)); s.speed = 0; s.queue = []; s.cash += 9000; s.L.cap += 9000; await p.start({ [K]: JSON.stringify(s) }); await p.dismiss();
    const n = JSON.parse(await p.get(K)); n.speed = 0; n.queue = []; fn(n); await p.start({ [K]: JSON.stringify(n) }); await p.dismiss(); };
  const bill = (n, kind, amt) => { n.cash += amt; n.L[kind === 'sales' ? 'stp' : 'itp'] += amt; n.bills.push({ id: n.nextId++, kind, amt: n.L[kind === 'sales' ? 'stp' : 'itp'], label: kind === 'sales' ? 'Sales tax, Mar–May' : 'Income tax, Mar–May', due: n.t + 300 }); };
  const office = async p => { await p.page.click('[data-tab=office]'); await p.page.click('[data-act=offMain][data-k=money]'); };
  for (const f of ['live-1-n-pizza', 'live-1-fb-bar']) test('file taxes, straight and crooked: ' + f, async p => {
    const m = f.split('-')[2]; await boot(p, f, n => { bill(n, 'sales', 1800); bill(n, 'income', 2400); }); await p.shot('tax-map-' + m);
    await office(p); if (m === 'fb') await p.page.click('[data-k=debt]'); await p.page.locator('[data-act=countyGo]').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.shot('tax-office-' + m);
    await p.page.click('[data-act=countyGo]'); await p.shot('tax-county-' + m); await p.page.locator('[data-act=taxBill]').first().click(); await p.shot('tax-file-' + m);
    await p.page.click('[data-act=taxFile]'); assert(/Filed/.test(await p.page.textContent('#sheet h2'))); await p.page.click('#sheet [data-act=ok]'); await p.page.click('[data-act=countyGo]');
    await p.page.locator('[data-act=taxBill]').first().click(); await p.shot('tax-desk-' + m); assert.strictEqual(await p.page.locator('.prep').count(), 4); await p.page.click('[data-act=prepPick][data-k=hood]'); assert.strictEqual(await p.page.locator('#taxR').count(), 0, 'Linda does not fudge'); await p.page.click('[data-act=prepPick][data-k=rick]'); assert(/GOOD LUCK/.test(await p.page.textContent('#sheet'))); await p.shot('tax-rick-' + m); await p.page.click('#sheet [data-act=taxBill]'); await p.page.click('[data-act=prepPick][data-k=diy]');
    await p.page.fill('#taxR', '70'); await p.shot('tax-fudge-' + m); await p.page.click('[data-act=taxFile]'); assert(/Refund Rick would love to talk/.test(await p.page.textContent('#sheet'))); await p.shot('tax-done-' + m); await p.page.click('#sheet [data-act=ok]');
    await p.page.click('[data-tab=city]'); await p.saves(); const s = JSON.parse(await p.get(K)); assert.strictEqual(s.bills.length, 0); assert(s.L.hid > 100); assert.strictEqual(s.hush.length, 1);
  });
  test('lien shows and can be paid', async p => {
    await boot(p, 'live-1-fb-pizza', n => { n.L.lien = 5000; n.L.cap -= 5000; }); await p.shot('lien-map'); await office(p); await p.page.click('[data-k=debt]'); await p.page.click('[data-act=countyGo]'); await p.shot('lien'); await p.page.click('[data-act=lienPay]'); assert.strictEqual(await p.page.locator('[data-act=lienPay]').count(), 0);
  });
  test('Brain Rot taxes file themselves', async p => { await boot(p, 'live-1-br-pizza', () => {}); await office(p); await p.page.click('[data-act=countyGo]'); await p.shot('tax-br'); await p.page.click('[data-act=taxFudge]'); assert(await p.page.isVisible('.sw.on')); });
  for (const f of ['live-1-n-bar', 'live-1-fb-boutique', 'live-1-br-pizza']) test('theft controls and payroll: ' + f, async p => {
    const m = f.split('-')[2]; await boot(p, f, n => { const e = n.shops[0].emps; if (!e.length) e.push({ id: n.nextId++, name: 'Kayleigh', role: 'worker', skill: 3, wage: 18, mood: 70, q: 'snack', days: 30 }); n.shops[0].staff = e.length + 1; Object.assign(e[0], { sk: true, took: 420, cl: 9, os: -431, days: 30 }); });
    await p.page.click('[data-tab=office]'); await p.page.click('[data-act=offMain][data-k=team]'); await p.skip(400); if (await p.page.isVisible('[data-act=tipOk]')) await p.page.click('[data-act=tipOk]'); await p.page.locator('[data-act=shave]').evaluate(e => e.scrollIntoView({ block: 'center' })); await p.shot('theft-' + m);
    assert(!/notice/.test(await p.page.textContent('#pB')), 'never warns them'); await p.page.click('[data-act=shave]'); assert(!await p.page.isVisible('#modal.on')); await p.page.click('[data-act=shave]');
    if (m !== 'br') { await p.page.click('[data-act=ctl][data-k=cam]'); await p.page.locator('[data-act=askEmp]').first().click(); await p.shot('ask-' + m); await p.page.click('[data-act=confront]'); await p.shot('caught-' + m); await p.dismiss(); }
  });
};
