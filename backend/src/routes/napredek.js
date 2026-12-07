const express = require('express');
const mongoose = require('mongoose');
const Trening = require('../models/Trening');
const Vaja = require('../models/Vaja');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Napredek po vaji (US-10): samo član, samo njegovi treningi.
// /api/napredek/:vajaId vrne { vaja, rekord, tocke }, kjer so tocke najvišje teže
// po dnevih od najstarejšega do najnovejšega, rekord pa najvišja med njimi (ADR-0011).
router.get('/:vajaId', requireRole('clan'), async (req, res) => {
  if (!OBJECT_ID.test(req.params.vajaId)) {
    return res.status(404).json({ napaka: 'Vaja ne obstaja' });
  }

  try {
    const vaja = await Vaja.findById(req.params.vajaId).select('naziv misicnaSkupina');
    if (!vaja) {
      return res.status(404).json({ napaka: 'Vaja ne obstaja' });
    }

    const vajaId = new mongoose.Types.ObjectId(req.params.vajaId);
    const dnevi = await Trening.aggregate([
      { $match: { clanId: req.user._id, 'zapisi.vajaId': vajaId } },
      { $unwind: '$zapisi' },
      { $match: { 'zapisi.vajaId': vajaId } },
      { $unwind: '$zapisi.serije' },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$datum' } },
          teza: { $max: '$zapisi.serije.teza' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const tocke = dnevi.map((d) => ({ datum: d._id, teza: d.teza }));

    // pri enaki teži ostane prvi dosežek, ker so točke urejene po datumu
    let rekord = null;
    for (const t of tocke) {
      if (!rekord || t.teza > rekord.teza) rekord = t;
    }

    return res.json({ vaja, rekord, tocke });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ napaka: 'Napaka strežnika' });
  }
});

module.exports = router;
