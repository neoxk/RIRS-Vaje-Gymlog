const request = require('supertest');
const { createApp, prijavljen, ustvariVaje } = require('./pomocniki');

function zapis(vaja, teze) {
  return { vajaId: String(vaja._id), serije: teze.map((teza) => ({ teza, ponovitve: 5 })) };
}

function trening(datum, ...zapisi) {
  return { datum, zapisi };
}

describe('US-10 napredek po vaji', () => {
  it('neprijavljen uporabnik dobi 401, trener in skrbnik 403', async () => {
    const [vaja] = await ustvariVaje();
    const pot = `/api/napredek/${vaja._id}`;

    await request(createApp()).get(pot).expect(401);
    const trener = await prijavljen('trener');
    await trener.agent.get(pot).expect(403);
    const admin = await prijavljen('admin');
    await admin.agent.get(pot).expect(403);
  });

  it('neobstoječa ali neveljavna vaja vrne 404', async () => {
    const { agent } = await prijavljen('clan');

    const neobstojeca = await agent.get('/api/napredek/aaaaaaaaaaaaaaaaaaaaaaaa').expect(404);
    expect(neobstojeca.body.napaka).toBe('Vaja ne obstaja');
    await agent.get('/api/napredek/ni-id').expect(404);
  });

  it('vaja brez treningov vrne prazen seznam in rekord null', async () => {
    const [vaja] = await ustvariVaje();
    const { agent } = await prijavljen('clan');

    const res = await agent.get(`/api/napredek/${vaja._id}`).expect(200);

    expect(res.body).toMatchObject({ vaja: { naziv: 'Potisk s prsi' }, rekord: null, tocke: [] });
  });

  it('vrne najvišjo težo po dnevih od najstarejšega do najnovejšega', async () => {
    const [potisk, pocep] = await ustvariVaje();
    const { agent } = await prijavljen('clan');

    // vneseno v nekronološkem vrstnem redu
    await agent.post('/api/treningi').send(trening('2026-11-10', zapis(potisk, [70, 75]))).expect(201);
    await agent.post('/api/treningi').send(trening('2026-11-01', zapis(potisk, [60]), zapis(pocep, [120]))).expect(201);
    // isti dan dva treninga in ista vaja dvakrat v enem treningu
    await agent.post('/api/treningi').send(trening('2026-11-05', zapis(potisk, [65]))).expect(201);
    await agent.post('/api/treningi').send(trening('2026-11-05', zapis(potisk, [62]), zapis(potisk, [67.5]))).expect(201);
    // trening brez te vaje se ne upošteva
    await agent.post('/api/treningi').send(trening('2026-11-07', zapis(pocep, [130]))).expect(201);

    const res = await agent.get(`/api/napredek/${potisk._id}`).expect(200);

    expect(res.body.tocke).toEqual([
      { datum: '2026-11-01', teza: 60 },
      { datum: '2026-11-05', teza: 67.5 },
      { datum: '2026-11-10', teza: 75 },
    ]);
    expect(res.body.rekord).toEqual({ datum: '2026-11-10', teza: 75 });
  });

  it('pri enaki teži je rekord prvi dosežek', async () => {
    const [vaja] = await ustvariVaje();
    const { agent } = await prijavljen('clan');

    await agent.post('/api/treningi').send(trening('2026-11-01', zapis(vaja, [80]))).expect(201);
    await agent.post('/api/treningi').send(trening('2026-11-03', zapis(vaja, [80]))).expect(201);
    await agent.post('/api/treningi').send(trening('2026-11-05', zapis(vaja, [70]))).expect(201);

    const res = await agent.get(`/api/napredek/${vaja._id}`).expect(200);

    expect(res.body.rekord).toEqual({ datum: '2026-11-01', teza: 80 });
  });

  it('treningi drugih članov se ne upoštevajo', async () => {
    const [vaja] = await ustvariVaje();
    const ana = await prijavljen('clan');
    const bine = await prijavljen('clan');

    await ana.agent.post('/api/treningi').send(trening('2026-11-01', zapis(vaja, [100]))).expect(201);
    await bine.agent.post('/api/treningi').send(trening('2026-11-02', zapis(vaja, [40]))).expect(201);

    const res = await bine.agent.get(`/api/napredek/${vaja._id}`).expect(200);

    expect(res.body.tocke).toEqual([{ datum: '2026-11-02', teza: 40 }]);
    expect(res.body.rekord).toEqual({ datum: '2026-11-02', teza: 40 });
  });
});
