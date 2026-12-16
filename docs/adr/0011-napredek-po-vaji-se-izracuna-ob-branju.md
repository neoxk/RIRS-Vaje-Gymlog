# ADR-0011: Napredek po vaji se izračuna ob branju

- Status: sprejeto
- Datum: 2026-12-07

## Kontekst in problem
US-10 zahteva seznam najvišjih tež po dnevih in trenutni osebni rekord za izbrano vajo ([spec 001](../specs/001-napredek-po-vaji/spec.md)). Rekordi pri treningih se po ADR-0006 izračunajo ob shranjevanju in ostanejo shranjeni, zato se ne preračunajo, če član naknadno vnese starejši trening. Določiti je treba, ali naj napredek uporabi te shranjene podatke ali naj se izračuna sproti.

## Obravnavane alternative
- Napredek sestaviti iz shranjenih rekordov (`treningi.rekordi`).
- Ločena zbirka z najvišjo težo po dnevu in vaji, posodobljena ob vsakem shranjevanju treninga.
- Izračun ob vsaki zahtevi z agregacijo MongoDB nad `treningi` (`$unwind` zapisov in serij, `$group` po dnevu z `$max`).

## Sprejeta odločitev in utemeljitev
Izbran je izračun ob branju z agregacijo. Shranjeni rekordi ne vsebujejo vseh dni (prvi vnos in nižje teže niso rekord) in so lahko zastareli. Ločena zbirka bi podvojila podatke in zahtevala spremembo modela. Agregacija vrne pravilno stanje iz izvornih podatkov, pri količini treningov enega člana pa je dovolj hitra.

## Posledice

### Pozitivne
- Napredek in rekord na strani Napredek sta vedno pravilna, tudi pri naknadno vnesenih treningih.
- Brez sprememb modela in brez izpeljanih podatkov, ki bi jih bilo treba vzdrževati.

### Negativne
- Rekord na strani Napredek se lahko razlikuje od oznake REKORD v zgodovini (ADR-0006), ki odraža stanje ob shranjevanju.
- Vsaka zahteva preišče vse treninge člana; pri večji količini bo potreben indeks `{ clanId: 1, 'zapisi.vajaId': 1 }`.
