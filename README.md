# Plan treningowy

Prosta aplikacja do układania planu i zapisywania treningów na siłowni, przeznaczona na telefon.

- kalendarz z zaznaczonymi dniami treningowymi
- kilka planów do wyboru, każdy podzielony na dni, z osobnym ciężarem i powtórzeniami dla każdej serii
- wykres postępu dla każdego ćwiczenia
- trening z odhaczaniem serii, zmianą ciężaru i podglądem poprzedniego wyniku

## Uruchomienie lokalne

```bash
python3 -m http.server 8000
```

Potem otwórz http://localhost:8000.

## Pliki

- `js/app.js`: przełączanie ekranów i obsługa przycisków
- `js/views.js`: wygląd ekranów
- `js/store.js`: odczyt i zapis danych (na razie w przeglądarce)
- `js/progress.js`: obliczanie postępu z historii
- `js/chart.js`: rysowanie wykresu
- `js/demo.js`: tymczasowe przykładowe treningi
- `js/exercises.js`: lista ćwiczeń
