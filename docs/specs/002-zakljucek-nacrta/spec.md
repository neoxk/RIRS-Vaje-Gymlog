# 002 – Zaključek načrta

- Uporabniška zgodba: US-12 (F10)
- Vloga: trener
- Stanje: potrjeno

## Opis
Kot trener želim načrt zaključiti, ko ga član izpolni, da se ne uporablja več za nove treninge.

Končani načrti se ločijo od aktivnih in nihče ne vnaša treningov v načrt, ki ga član ne dela več. Zgodovina ostane.

## Zahteve
- Z-1: Trener lahko zaključi aktiven načrt, ki ga je sestavil sam. Načrt preide v stanje »zaključen« in ostane v tem stanju.
- Z-2: Na zaključen načrt ni več mogoče vezati novih treningov.
- Z-3: Zaključen načrt in treningi, ki so bili nanj vezani, ostanejo vidni treneru in članu.

## Sprejemni kriteriji
- SK-1: Na strani z načrti je gumb »Zaključi« samo pri **aktivnem** načrtu, ki ga je sestavil prijavljeni trener. Po kliku in potrditvi je stanje načrta »Zaključen«, gumb izgine in prikaže se sporočilo o uspehu.
- SK-2: Zaključiti je mogoče samo aktiven načrt. Osnutek, dodeljen ali že zaključen načrt strežnik zavrne s sporočilom »Zaključiti je mogoče samo aktiven načrt«.
- SK-3: Načrta drugega trenerja ni mogoče zaključiti (napaka 403). Član in skrbnik načrta ne moreta zaključiti (403), neprijavljen uporabnik dobi 401, neobstoječ načrt vrne 404 »Načrt ne obstaja«.
- SK-4: Član ne more vnesti novega treninga, vezanega na zaključen načrt (strežnik vrne napako »Trening je mogoče povezati samo z aktivnim načrtom«).
- SK-5: Zaključen načrt ostane na seznamu načrtov pri trenerju in pri članu z oznako »Zaključen«; član ga pri vnosu novega treninga ne more izbrati. Že vneseni treningi ostanejo v zgodovini nespremenjeni.
- SK-6: Zaključenega načrta ni mogoče znova aktivirati ali spremeniti v drugo stanje (ponoven zaključek ali sprejem vrne napako).

## Izven obsega
- Samodejni zaključek načrta (npr. po določenem številu treningov ali datumu).
- Ponovno odpiranje zaključenega načrta in kopiranje načrta v nov osnutek.
- Obvestilo članu o zaključku.

## Odprta vprašanja / predpostavke
- Predpostavka: zaključek je nepovraten, zato uporabnik pred zaključkom potrdi dejanje (potrditveno okno brskalnika).
- Predpostavka: dodeljenega, a še ne sprejetega načrta ni mogoče zaključiti – trener ga lahko pusti ali počaka na sprejem; zgodba govori samo o aktivnem načrtu.
- Predpostavka: SK-4 in SK-5 delno že izpolnjuje obstoječa koda (vnos treninga dovoli samo aktiven načrt); tu ju potrdimo s testi.
