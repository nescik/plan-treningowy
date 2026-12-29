# Plan treningowy

Prosta aplikacja do układania planu i zapisywania treningów na siłowni, przeznaczona na telefon.

- kalendarz z zaznaczonymi dniami treningowymi
- konta z loginem i hasłem, dane w chmurze i kopia w telefonie
- kilka planów do wyboru, każdy podzielony na dni, z osobnym ciężarem i powtórzeniami dla każdej serii
- wykres postępu dla każdego ćwiczenia
- liczba serii na każdą partię mięśniową w tygodniu
- dwa wyglądy do wyboru w Koncie: ciemny i „Talerze”
- pomiar czasu treningu i średni czas w Progresie
- zamiana i dodawanie ćwiczeń w trakcie treningu, bez zmiany planu
- trening z odhaczaniem serii, zmianą ciężaru i podglądem poprzedniego wyniku

## Uruchomienie lokalne

```bash
python3 -m http.server 8000
```

Potem otwórz http://localhost:8000.

Po każdej zmianie plików, przed publikacją, zaktualizuj wersję, bo inaczej telefony jej nie pobiorą:

```bash
python3 tools/wersja.py
```

## Pliki

- `js/app.js`: przełączanie ekranów i obsługa przycisków
- `js/views.js`: wygląd ekranów
- `js/talerze.js`: ekrany motywu „Talerze” z własnym układem (start, trening, progres)
- `css/talerze.css`: drugi wygląd, nadpisuje kolory z `css/style.css`
- `js/store.js`: kształt danych i ich kopia w telefonie
- `js/progress.js`: obliczanie postępu z historii
- `js/chart.js`: rysowanie wykresu
- `js/cloud.js`: konta i synchronizacja z Firebase
- `firestore.rules`: reguły dostępu do bazy
- `js/rest.js`: odliczanie przerwy między seriami
- `fonts/`: krój Archivo (licencja OFL w `fonts/LICENCJA-Archivo.txt`)
- `js/pwa.js`, `sw.js`: instalacja na telefonie, praca bez internetu i aktualizacje
- `js/exercises.js`: lista ćwiczeń według partii
- `js/muscles.js`: partie ćwiczeń i liczba serii w tygodniu

## Firebase

Konta są w Firebase Authentication, a dane w Firestore. Nowe konto wymaga kodu zaproszenia, który jest zapisany tylko w regułach w panelu Firebase.

`vendor/firebase.js` to paczka zbudowana z `vendor/entry.js`:

```bash
npm install firebase@13.5.1 esbuild
npx esbuild vendor/entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile=vendor/firebase.js
```
