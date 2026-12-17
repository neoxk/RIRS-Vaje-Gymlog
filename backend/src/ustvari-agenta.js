// Ustvari ali posodobi račun, s katerim se MCP strežnik (mcp-server/) prijavi v API.
// Agent dela kot trener. Poverilnice pridejo samo iz okolja, nikoli iz repozitorija:
//   MONGODB_URI=... AGENT_EMAIL=agent@gymlog.si AGENT_GESLO=... npm run ustvari-agenta
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('./models/User');

async function ustvariAgenta() {
  const { MONGODB_URI, AGENT_EMAIL, AGENT_GESLO } = process.env;
  const ime = process.env.AGENT_IME || 'Agent MCP';

  if (!MONGODB_URI || !AGENT_EMAIL || !AGENT_GESLO) {
    console.error('Nastavi MONGODB_URI, AGENT_EMAIL in AGENT_GESLO (neobvezno AGENT_IME)');
    process.exit(1);
  }
  if (AGENT_GESLO.length < 12) {
    console.error('AGENT_GESLO mora imeti vsaj 12 znakov');
    process.exit(1);
  }

  await connectDB(MONGODB_URI);

  const email = AGENT_EMAIL.trim().toLowerCase();
  const obstojeci = await User.findOne({ email });
  if (obstojeci && obstojeci.vloga !== 'trener') {
    console.error(`Uporabnik ${email} že obstaja z vlogo ${obstojeci.vloga}; za agenta uporabi drug e-poštni naslov`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(AGENT_GESLO, 10);
  await User.findOneAndUpdate(
    { email },
    { email, ime, vloga: 'trener', blokiran: false, passwordHash },
    { upsert: true }
  );

  console.log(`${obstojeci ? 'Posodobljen' : 'Ustvarjen'} račun agenta ${email} (vloga trener)`);
  await mongoose.disconnect();
}

ustvariAgenta().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
