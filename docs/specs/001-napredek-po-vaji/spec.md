# 001 – Napredek po vaji

- Uporabniška zgodba: US-10 (F8)
- Vloga: član
- Stanje: osnutek (čaka na pregled)

## Opis
Kot član želim videti, kako se je skozi čas spreminjala moja najvišja teža pri izbrani vaji, da vidim svoj napredek.

Tako se vidi, ali načrt dela, in lažje izberem težo za naslednji trening. Stran »Napredek« je v meniju člana že od začetka, a trenutno prikaže samo »Ta stran še ni na voljo«.

## Zahteve
- Z-1: Član na strani »Napredek« izbere vajo iz knjižnice vaj.
- Z-2: Za izbrano vajo se prikaže seznam dni, na katere je vajo treniral, in najvišja teža tistega dne.
- Z-3: Nad seznamom je prikazan trenutni osebni rekord pri tej vaji (najvišja teža med vsemi njegovimi treningi).
- Z-4: Upoštevajo se samo treningi prijavljenega člana.
- Z-5: Stran in podatki so dostopni samo vlogi član.

## Sprejemni kriteriji
- SK-1: Vajo izberem iz knjižnice (seznam vseh vaj, urejen po mišični skupini in nazivu).
- SK-2: Pokaže se seznam datumov z najvišjo težo na ta dan, od najstarejšega do najnovejšega. Če sem isti dan vajo vnesel v več treningov ali večkrat v istem treningu, je za ta dan ena vrstica z najvišjo težo.
- SK-3: Na vrhu je moj trenutni osebni rekord pri tej vaji, z datumom, ko sem ga prvič dosegel.
- SK-4: Če vaje še nisem vnesel v noben trening: »Ni podatkov za to vajo«.
- SK-5: Treningi drugih članov se ne upoštevajo.
- SK-6: Neprijavljen uporabnik dobi 401, trener in skrbnik 403. Neobstoječa vaja vrne 404 »Vaja ne obstaja«.

## Izven obsega
- Graf napredka (v 02-funkcionalnosti je to kasnejša nadgradnja »Grafi napredka po vaji«). Seznam ima le preprost vizualni stolpec teže, brez knjižnice za grafe.
- Napredek po ponovitvah ali volumnu (teža × ponovitve); upošteva se samo teža.
- Pregled napredka članov za trenerja (sodi k US-11).

## Odprta vprašanja / predpostavke
- Osebni rekord na strani Napredek je najvišja teža čez **vse** treninge, tudi starejše kot kasneje vnesene. To se lahko razlikuje od oznak REKORD v zgodovini, ki se izračunajo ob shranjevanju (ADR-0006, znana omejitev v 07-pregled-projekta). Napredek tako vedno kaže pravilno stanje.
- Prvi vnos vaje se na seznamu prikaže (je izhodišče), čeprav po US-08 ni rekord. Rekord na vrhu je pri enem samem vnosu kar ta teža.
- Datum treninga je shranjen kot dan (12:00 UTC), zato je združevanje po koledarskem dnevu nedvoumno.
