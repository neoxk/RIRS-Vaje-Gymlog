// Statično besedilo za vir gymlog://podatkovni-model. Povzema docs/03-podatkovni-model.md
// in docs/02-funkcionalnosti-in-obseg.md z vidika agenta, ki dela kot trener.

export const PODATKOVNI_MODEL = `# GymLog – podatkovni model in pravila za agenta

Agent je prijavljen kot uporabnik z vlogo **trener**. Vse spremembe gredo prek REST API-ja,
ki preverja pravice; agent vidi in spreminja samo svoje načrte.

## Zbirke (MongoDB, povezave so _id reference)

- **users** – \`_id\`, \`ime\`, \`email\`, \`vloga\` (\`clan\` | \`trener\` | \`admin\`), \`blokiran\`.
- **vaje** – knjižnica vaj: \`_id\`, \`naziv\` (unikaten), \`misicnaSkupina\`
  (\`prsa\` | \`hrbet\` | \`noge\` | \`ramena\` | \`roke\` | \`trebuh\`), \`oprema\`, \`opis\`.
- **nacrti** – načrt vadbe: \`_id\`, \`naziv\`, \`trenerId\`, \`clanId\` (po dodelitvi), \`stanje\`,
  \`dnevi: [{ naziv, postavke: [{ vajaId, serije (1–10), ponovitve (1–50) }] }]\`.
- **treningi** – opravljeni treningi člana: \`datum\`, \`nacrtId\` (neobvezno),
  \`zapisi: [{ vajaId, serije: [{ teza (kg), ponovitve }] }]\`, \`rekordi\`.

## Življenjski cikel načrta

\`osnutek\` → (trener dodeli članu) → \`dodeljen\` → (član sprejme) → \`aktiven\` → (trener zaključi) → \`zakljucen\`

- Nov načrt je vedno \`osnutek\`. Osnutek lahko trener izbriše ali dodeli.
- Dodeli se lahko samo osnutek, in samo članu, ki ni blokiran.
- Sprejme ga lahko samo član, ki mu je dodeljen (tega agent kot trener ne more).
- Zaključi se lahko samo **aktiven** načrt; zaključek je nepovraten. Na zaključen načrt član ne more
  več vezati novih treningov, obstoječi treningi ostanejo.

## Kako sestaviti načrt

1. ID-je vaj vzemi iz orodja \`seznam_vaj\` ali vira \`gymlog://knjiznica-vaj\` – ne izmišljuj si jih.
2. Vsak dan ima vsaj eno postavko; serije 1–10, ponovitve 1–50.
3. ID člana za dodelitev vzemi iz orodja \`seznam_clanov\`.
`
