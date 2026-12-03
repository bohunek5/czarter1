# Czarter Stillo 31 — Sztynort

Roboczy podgląd strony RAD'LIGHT dla Radka, w wersjach PL i EN. GitHub Pages publikuje katalog `docs/`; strona i zasoby są odszyfrowywane po dotychczasowym logowaniu.

Podgląd przedstawia ofertę łodzi, rowerów i dwóch wariantów SUP, port Sztynort, moduł zatwierdzanych opinii, projekt UE, dostępność oraz demonstrację spaceru między dwiema wizualizacjami wnętrza. Kalendarz używa jawnie przykładowej dostępności i cen. Potwierdzenie jest lokalnym podglądem: nie tworzy rezerwacji, płatności ani wiadomości.

W `wordpress/stillo31-wordpress.zip` znajduje się zaszyfrowana paczka źródłowej wtyczki. Po rozpakowaniu hasłem podglądu otrzymuje się instalacyjny ZIP. Zaplecze obejmuje kontrolę stanów, zamówienia łączone i osobne, granicę 18:00 poprzedniego dnia, moderację opinii powiązanych z zakończonymi rezerwacjami, cenniki sezonowe, Przelewy24 i potwierdzenia z czterema znakami UE. Produkcyjna konfiguracja jest osobnym etapem.

## Aktualizacja podglądu

Eksportuj widoki aktualnej wtyczki, nie starszy duplikat generatora:

```sh
python tools/export/build.py --source ../czartergizycko-radek --output .work/public --php /path/to/php
python tools/gate/pack.py .work/public .work/publikacja --login admin
```

Wymagane: PHP CLI, Python, `beautifulsoup4`, `html5lib`, `cryptography`; do archiwum wtyczki również `pyzipper`. Ostatnie polecenie odczytuje hasło bez zapisywania go. Zastąp `docs/` kompletną zaszyfrowaną paczką, wraz z `.nojekyll`, dopiero po kontroli podglądu. Aktualizuj także zaszyfrowaną wtyczkę; pomijaj katalogi testów i materiały robocze.
