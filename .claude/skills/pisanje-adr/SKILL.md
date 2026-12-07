---
name: pisanje-adr
description: Pisanje novega arhitekturnega zapisa odločitve (ADR) v docs/adr/. Uporabi, ko implementacija zahteva odločitev, ki je ni enostavno spremeniti (način izračuna ali shranjevanja podatkov, nova knjižnica, struktura API-ja, avtentikacija, namestitev), ali ko nova odločitev nadomesti obstoječi ADR.
---

# Pisanje ADR

ADR-ji so v `docs/adr/NNNN-kratek-opis.md`, v slovenščini, kratki (do ~40 vrstic). Sprejetih ADR-jev ne prepisuj; nova odločitev obstoječi ADR **nadomesti**.

## Koraki

1. Preberi obstoječe ADR-je (`ls docs/adr/`) in preveri, ali odločitev že obstaja ali ji nasprotuje.
2. Določi naslednjo številko in ime datoteke:
   ```
   bash .claude/skills/pisanje-adr/naslednji-adr.sh "kratek opis odločitve"
   ```
   Skripta izpiše npr. `docs/adr/0011-kratek-opis-odlocitve.md`.
3. Kopiraj `predloga.md` iz tega skilla na to pot in jo izpolni:
   - **Kontekst in problem:** kaj rešujemo in zakaj zdaj (poveži na US-XX ali spec).
   - **Obravnavane alternative:** vsaj dve realni možnosti, ne slamnatih.
   - **Sprejeta odločitev in utemeljitev:** katera in zakaj, v 2–4 stavkih.
   - **Posledice:** pozitivne in negativne; negativne naj bodo iskrene.
4. Datum je današnji (`date +%F`). Status `predlagano`, dokler uporabnik ne potrdi; po potrditvi `sprejeto`.
5. Če nadomesti star ADR: v novem dodaj vrstico `- Nadomešča: ADR-XXXX`, v starem pa spremeni **samo** status v `nadomeščeno z ADR-YYYY` (za to vprašaj uporabnika, ker so obstoječi ADR-ji zaščiteni).
6. Če ADR spremeni opis arhitekture, posodobi še `docs/04-arhitektura-in-tehnoloski-sklad.md` ali `docs/03-podatkovni-model.md`.

## Slog

- Kratke povedi, brez marketinga. Glej `docs/adr/0006-rekordi-ob-shranjevanju-treninga.md` kot zgled.
- Naslov: `# ADR-NNNN: <odločitev kot trditev>`, npr. »Napredek po vaji se izračuna ob branju«.
- Commit: `docs: ADR-NNNN <kratek opis>`.
