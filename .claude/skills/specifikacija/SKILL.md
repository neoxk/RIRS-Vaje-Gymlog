---
name: specifikacija
description: Specifikacijski tok za novo funkcionalnost GymLog – spec.md (zahteve in sprejemni kriteriji), plan.md (tehnični načrt) in tasks.md (naloge) v docs/specs/NNN-ime/. Uporabi, ko uporabnik zahteva novo uporabniško zgodbo ali večjo funkcionalnost, preden začneš pisati kodo.
---

# Specifikacijski tok

Vsaka funkcionalnost ima mapo `docs/specs/NNN-kratko-ime/` (NNN = naslednja prosta številka, `ls docs/specs`). Predloge so v tem skillu: `spec-predloga.md`, `plan-predloga.md`, `tasks-predloga.md`.

## Faza 1 – spec.md (KAJ in ZAKAJ)

- Izhajaj iz zgodbe v `docs/05-uporabniške zgodbe.md`. Sprejemne kriterije prepiši in jih oštevilči (`SK-1`, `SK-2` …), da se nanje sklicujejo naloge in testi.
- Dopolni, kar zgodba pušča odprto (robni primeri, pravice, prazna stanja), in to označi v razdelku **Odprta vprašanja / predpostavke**.
- Brez tehničnih podrobnosti (poti, komponente) – te sodijo v plan.

## Faza 2 – plan.md (KAKO)

- Preberi `docs/03-podatkovni-model.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md` in ADR-je, ki se tičejo področja.
- Opiši: API (metoda, pot, vloge, oblika odgovora, kode napak), spremembe modela (če so – zahtevajo potrditev), frontend (strani, komponente, poti v `App.jsx`), testno strategijo (kateri test pokrije kateri SK), tveganja.
- Če plan vsebuje arhitekturno odločitev, predvidi ADR (skill `pisanje-adr`).
- **Ustavi se.** Uporabniku povzemi plan in počakaj na pregled. Popravke uporabnika vnesi v plan in jih zabeleži v razdelek **Pregled načrta**.

## Faza 3 – tasks.md (NALOGE)

- Razdeli plan na majhne naloge (`T1`, `T2` …), vsaka je zaključena celota, ki jo je mogoče testirati in commitati posebej.
- Pri vsaki: datoteke, SK, ki jih pokrije, skill, ki ga uporabiš (`nova-api-tocka`, `nova-stran`, `pisanje-adr`), in kako preveriš (`npm test` …).
- Vrstni red: backend → testi backenda → frontend → testi frontenda → dokumentacija.

## Faza 4 – implementacija

- Delaj naloge po vrsti, po vsaki odkljukaj `- [x]` v `tasks.md` in zaženi lint + teste dela, ki si ga spremenil.
- Če med delom odstopiš od plana, posodobi plan (razdelek **Odstopanja**), ne samo kode.
- Na koncu zaženi celoten nabor ukazov iz AGENTS.md (»Preden oddaš spremembo«) in preveri, da je vsak SK pokrit s testom (tabela v plan.md).

## Faza 5 – pull request

Opis PR naj vsebuje: povezavo na spec, seznam SK s testi, kateri skilli so bili uporabljeni in kako, ter ročne posege uporabnika.
