# Łuna: nocny lot

Planszówka solo na lot samolotem. Za oknem jest noc, pod skrzydłem ciemne miasto, a Ty zapalasz je kafel po kaflu. Działa bez internetu.

![Rozbłysk grupy domów w Paryżu](docs/rozblysk.jpg)

*Łuna is an offline solo tile-laying game with a roguelike route: light up cities seen from a plane window. The interface is in Polish.*

## Jak zagrać w samolocie

**Zagraj:** https://vod123qwe.github.io/luna-nocny-lot/

**Telefon:** otwórz ten adres przed startem i wybierz „Dodaj do ekranu głównego". Uruchom grę raz z ikony, a potem włącz tryb samolotowy. Działa w pionie i w poziomie.

**Laptop:** wystarczy otworzyć adres raz przed lotem. Możesz też pobrać [`index.html`](index.html) (przycisk „Download raw file") i otworzyć go w przeglądarce. To jeden plik, około 1 MB, ze wszystkim w środku.

Gra zapisuje się po każdym ruchu, w tej przeglądarce, w której grasz.

## Zasady w pół minuty

1. Kładziesz kafel dzielnicy. Cała połączona grupa w jego kolorze rozbłyska i daje światło.
2. Park nie świeci sam, ale podnosi mnożnik każdej grupy, której dotyka.
3. Zabytek świeci w każdym kolorze naraz, więc łączy wszystko.
4. Po osiągnięciu celu możesz lądować albo lecieć dalej po gwiazdki.
5. Za mile kupujesz w duty free magnesy na lodówkę. Każdy zmienia zasady do końca wyprawy.

Osiem lotów to pełna trasa. Każde z 16 miast ma własną mapę i własną regułę, magnesów jest 28, a „Lot dnia" jest codziennie inny.

## Sterowanie

| | Mysz | Dotyk | Klawiatura |
|---|---|---|---|
| Wybór kafla | klik w kafel | dotknięcie kafla | 1, 2, 3 |
| Podgląd wyniku | najazd na pole | pierwsze dotknięcie pola | strzałki |
| Położenie | klik w pole | drugie dotknięcie albo przeciągnięcie kafla | Enter |
| Wymiana, cofnięcie, lądowanie | przyciski | przyciski | W, Ctrl+Z, L |

W menu jest oszczędzanie baterii: mniej klatek i niższa rozdzielczość.

| Kabina | Telefon |
|---|---|
| ![Ekran tytułowy](docs/kabina.jpg) | ![Gra na telefonie](docs/telefon.jpg) |

## Dla ciekawych

```
npm install
npm run build     # składa index.html z folderu src
npm run balance   # symuluje wyprawy i pokazuje, jak daleko dolatuje prosty bot
```

- `src/rules.js` i `src/data.js`: zasady, miasta i magnesy, bez grafiki.
- `src/gl/`: scena w three.js. Budynki, zabytki i skrzydło powstają w kodzie, bez pobranych modeli.
- `src/audio.js`: dźwięki generowane na żywo, bez plików audio.

Użyte biblioteki i kroje pisma są opisane w [THIRD_PARTY.md](THIRD_PARTY.md).
