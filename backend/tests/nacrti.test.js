const Nacrt = require('../src/models/Nacrt');
const request = require('supertest');
const { createApp, prijavljen, ustvariVaje } = require('./pomocniki');

function nacrtZaVajo(vaja, spremembe = {}) {
  return {
    naziv: 'Začetni program',
    dnevi: [{ naziv: 'Dan A', postavke: [{ vajaId: String(vaja._id), serije: 3, ponovitve: 10, ...spremembe }] }],
  };
}

describe('US-04 sestavljanje načrta', () => {
  it('trener shrani načrt kot osnutek', async () => {
    const [vaja] = await ustvariVaje();
    const { agent, user } = await prijavljen('trener');

    const res = await agent.post('/api/nacrti').send(nacrtZaVajo(vaja)).expect(201);

    expect(res.body.stanje).toBe('osnutek');
    expect(res.body.trenerId).toBe(String(user._id));
  });

  it('zavrne serije in ponovitve zunaj razpona', async () => {
    const [vaja] = await ustvariVaje();
    const { agent } = await prijavljen('trener');

    const res = await agent
      .post('/api/nacrti')
      .send(nacrtZaVajo(vaja, { serije: 11, ponovitve: 0 }))
      .expect(400);

    expect(res.body.napake).toEqual([
      'Dan 1, vaja 1: serije morajo biti od 1 do 10',
      'Dan 1, vaja 1: ponovitve morajo biti od 1 do 50',
    ]);
    expect(await Nacrt.countDocuments()).toBe(0);
  });

  it('član ne more sestaviti načrta', async () => {
    const [vaja] = await ustvariVaje();
    const { agent } = await prijavljen('clan');
    await agent.post('/api/nacrti').send(nacrtZaVajo(vaja)).expect(403);
  });
});

describe('US-05 in US-06 dodelitev in sprejem načrta', () => {
  it('osnutek → dodeljen → aktiven', async () => {
    const [vaja] = await ustvariVaje();
    const trener = await prijavljen('trener');
    const clan = await prijavljen('clan');

    const { body: nacrt } = await trener.agent.post('/api/nacrti').send(nacrtZaVajo(vaja));

    const dodeljen = await trener.agent
      .post(`/api/nacrti/${nacrt._id}/dodeli`)
      .send({ clanId: String(clan.user._id) })
      .expect(200);
    expect(dodeljen.body.stanje).toBe('dodeljen');

    const seznam = await clan.agent.get('/api/nacrti').expect(200);
    expect(seznam.body.map((n) => n._id)).toEqual([nacrt._id]);

    const sprejet = await clan.agent.post(`/api/nacrti/${nacrt._id}/sprejmi`).expect(200);
    expect(sprejet.body.stanje).toBe('aktiven');
  });

  it('dodeliti je mogoče samo osnutek', async () => {
    const [vaja] = await ustvariVaje();
    const trener = await prijavljen('trener');
    const clan = await prijavljen('clan');
    const { body: nacrt } = await trener.agent.post('/api/nacrti').send(nacrtZaVajo(vaja));
    const dodeli = () =>
      trener.agent.post(`/api/nacrti/${nacrt._id}/dodeli`).send({ clanId: String(clan.user._id) });

    await dodeli().expect(200);
    const res = await dodeli().expect(409);
    expect(res.body.napaka).toBe('Dodeliti je mogoče samo osnutek načrta');
  });

  it('trener ne more dodeliti načrta drugega trenerja', async () => {
    const [vaja] = await ustvariVaje();
    const avtor = await prijavljen('trener');
    const drugi = await prijavljen('trener');
    const clan = await prijavljen('clan');
    const { body: nacrt } = await avtor.agent.post('/api/nacrti').send(nacrtZaVajo(vaja));

    await drugi.agent
      .post(`/api/nacrti/${nacrt._id}/dodeli`)
      .send({ clanId: String(clan.user._id) })
      .expect(403);
  });

  it('član ne more sprejeti načrta, dodeljenega drugemu članu', async () => {
    const [vaja] = await ustvariVaje();
    const trener = await prijavljen('trener');
    const ana = await prijavljen('clan');
    const bine = await prijavljen('clan');
    const { body: nacrt } = await trener.agent.post('/api/nacrti').send(nacrtZaVajo(vaja));
    await trener.agent
      .post(`/api/nacrti/${nacrt._id}/dodeli`)
      .send({ clanId: String(ana.user._id) })
      .expect(200);

    await bine.agent.post(`/api/nacrti/${nacrt._id}/sprejmi`).expect(403);
  });
});

describe('US-12 zaključek načrta', () => {
  // aktiven načrt prek API-ja: trener sestavi in dodeli, član sprejme
  async function aktivenNacrt() {
    const [vaja] = await ustvariVaje();
    const trener = await prijavljen('trener');
    const clan = await prijavljen('clan');
    const { body: nacrt } = await trener.agent.post('/api/nacrti').send(nacrtZaVajo(vaja)).expect(201);
    await trener.agent
      .post(`/api/nacrti/${nacrt._id}/dodeli`)
      .send({ clanId: String(clan.user._id) })
      .expect(200);
    await clan.agent.post(`/api/nacrti/${nacrt._id}/sprejmi`).expect(200);
    return { vaja, trener, clan, nacrt };
  }

  it('aktiven → zakljucen', async () => {
    const { trener, nacrt } = await aktivenNacrt();

    const res = await trener.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(200);

    expect(res.body._id).toBe(nacrt._id);
    expect(res.body.stanje).toBe('zakljucen');
    expect((await Nacrt.findById(nacrt._id)).stanje).toBe('zakljucen');
  });

  it('osnutka, dodeljenega in zaključenega načrta ni mogoče zaključiti (409)', async () => {
    const [vaja] = await ustvariVaje();
    const trener = await prijavljen('trener');
    const clan = await prijavljen('clan');
    const zakljuci = (id) => trener.agent.post(`/api/nacrti/${id}/zakljuci`);

    const { body: osnutek } = await trener.agent.post('/api/nacrti').send(nacrtZaVajo(vaja));
    const res = await zakljuci(osnutek._id).expect(409);
    expect(res.body.napaka).toBe('Zaključiti je mogoče samo aktiven načrt');

    await trener.agent
      .post(`/api/nacrti/${osnutek._id}/dodeli`)
      .send({ clanId: String(clan.user._id) })
      .expect(200);
    await zakljuci(osnutek._id).expect(409);

    await clan.agent.post(`/api/nacrti/${osnutek._id}/sprejmi`).expect(200);
    await zakljuci(osnutek._id).expect(200);
    await zakljuci(osnutek._id).expect(409);
    expect((await Nacrt.findById(osnutek._id)).stanje).toBe('zakljucen');
  });

  it('trener ne more zaključiti načrta drugega trenerja (403)', async () => {
    const { nacrt } = await aktivenNacrt();
    const drugi = await prijavljen('trener');

    await drugi.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(403);
    expect((await Nacrt.findById(nacrt._id)).stanje).toBe('aktiven');
  });

  it('član in skrbnik dobita 403, neprijavljen 401', async () => {
    const { clan, nacrt } = await aktivenNacrt();
    const admin = await prijavljen('admin');

    await clan.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(403);
    await admin.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(403);
    await request(createApp()).post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(401);
    expect((await Nacrt.findById(nacrt._id)).stanje).toBe('aktiven');
  });

  it('neobstoječ in neveljaven id → 404', async () => {
    const { agent } = await prijavljen('trener');

    const res = await agent.post('/api/nacrti/64b7f0c2a1b2c3d4e5f60718/zakljuci').expect(404);
    expect(res.body.napaka).toBe('Načrt ne obstaja');
    await agent.post('/api/nacrti/ni-id/zakljuci').expect(404);
  });

  it('treninga ni mogoče vezati na zaključen načrt (409)', async () => {
    const { vaja, trener, clan, nacrt } = await aktivenNacrt();
    await trener.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(200);

    const res = await clan.agent
      .post('/api/treningi')
      .send({
        datum: '2026-12-01',
        nacrtId: nacrt._id,
        zapisi: [{ vajaId: String(vaja._id), serije: [{ teza: 50, ponovitve: 8 }] }],
      })
      .expect(409);
    expect(res.body.napaka).toBe('Trening je mogoče povezati samo z aktivnim načrtom');
  });

  it('zaključen načrt ostane na seznamu trenerja in člana, že vnesen trening ostane nespremenjen', async () => {
    const { vaja, trener, clan, nacrt } = await aktivenNacrt();
    const { body: trening } = await clan.agent
      .post('/api/treningi')
      .send({
        datum: '2026-11-30',
        nacrtId: nacrt._id,
        zapisi: [{ vajaId: String(vaja._id), serije: [{ teza: 60, ponovitve: 5 }] }],
      })
      .expect(201);

    await trener.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(200);

    for (const { agent } of [trener, clan]) {
      const seznam = await agent.get('/api/nacrti').expect(200);
      expect(seznam.body.map((n) => [n._id, n.stanje])).toEqual([[nacrt._id, 'zakljucen']]);
    }
    const shranjen = await clan.agent.get(`/api/treningi/${trening._id}`).expect(200);
    expect(shranjen.body.nacrtId).toEqual({ _id: nacrt._id, naziv: nacrt.naziv });
    expect(shranjen.body.zapisi[0].serije).toEqual([{ teza: 60, ponovitve: 5 }]);
  });

  it('zaključenega načrta ni mogoče znova sprejeti', async () => {
    const { trener, clan, nacrt } = await aktivenNacrt();
    await trener.agent.post(`/api/nacrti/${nacrt._id}/zakljuci`).expect(200);

    await clan.agent.post(`/api/nacrti/${nacrt._id}/sprejmi`).expect(409);
    expect((await Nacrt.findById(nacrt._id)).stanje).toBe('zakljucen');
  });
});
