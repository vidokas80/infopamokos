# Pabėk iš Kalėdų Senelio dirbtuvių – Python pabėgimo kambarys (9 klasė)

Vienas savarankiškas failas `src/9-10/kaledu-pabegimas/index.html`: HTML, CSS ir JS kartu, be išorinių bibliotekų. Kalba – lietuvių.

## Paskirtis
Netradicinė, lengvesnio turinio informatikos pamoka prieš Kalėdas (45 min). Mokiniai dirba poromis,
sprendžia 6 stoteles iš eilės, už kiekvieną gauna raidę ir iš raidžių sudėlioja seifo žodį.
Užduotys apima tik tai, kas išeita infopamokos.lt 9–10 kl. pamokose Python01–Python04:
`print`, aritmetika (`//`, `%`, `**`), kintamieji, `input`, `int`/`float`, tekstas ir skaičius, `if/elif/else`.
**Ciklų dar nėra** – jų užduotyse nenaudoti.

## Stotelės
1. `//` ir `%`, veiksmų tvarka (mintyse)
2. tekstas ir skaičius: `"2" * 3`, `int()`, teksto sujungimas (mintyse)
3. blokinė schema (SVG) su sąlyga, dvi x reikšmės – viena eina šaka „Taip“, kita – „Ne“ (mintyse)
4. `if/elif/else` su ribinėmis reikšmėmis (mintyse)
5. klaidų taisymas Thonny: trūksta kablelio ir skliausto, `input()` be `int()`
6. sava programa Thonny: dovanų pakavimas į dėžes (`//`, `%`, `if/else`)

## Mini žaidimai tarp stotelių
Masyvas `MINI` (po 1–5 stotelės), ekraną piešia `renderMini(k)`. Skirti pailsėti ir užpildyti pamoką: taškų neduoda ir neatima,
pralaimėti negalima.
1. **Suplėšytas atvirukas** – 16 dalių dėlionė (tempti arba paspausti dvi). Piešinys – `postcard()`; visos dalys turi būti skirtingos.
2. **Netvarka dirbtuvėse** – rasti 10 daiktų. 40 s nieko neradus Bitukas pasako, kurioje lentynoje ieškoti.
3. **Dovanų lietus** – sugauti 40 dovanų (`GOAL`), anglis atima vieną. Pelė, pirštas arba rodyklės.
4. **Elnių poros** – 10 porų, elniai skiriasi aksesuarais (`DEER`). Rasta pora sublizga ir išnyksta.
5. **Papuoškite eglutę** – bent 10 žaislų, girlianda ir žvaigždė. Ta pati eglutė (`treeGroup()`) rodoma už durų pergalės ekrane.

- Dėlionė, daiktų vietos ir kortelės priklauso nuo varianto numerio. Eiga saugoma `S.md[k]`, todėl perkrovus tęsiama.
- **Užduočių laikas:** `taskMs()` – visas laikas be mini žaidimų (`S.mstart`, `S.mend`). Jį rodo laikrodis juostoje, per mini žaidimą
  jis sustoja (⏸). Pabaigoje rodomi abu laikai: užduočių ir visas.
- **Pritrūkus laiko:** mokytojo režime, kai atidarytas mini žaidimas, yra mygtukas „Praleisti mini žaidimą“.

## Kaip veikia
- **Variantai:** paspaudus „Pradėti“ parenkamas atsitiktinis varianto numeris 1000–9999 (`S.seed`).
  `buildGame(seed)` deterministiškai sugeneruoja skaičius, atsakymus, seifo žodį, raidžių tvarką ir juokelius.
- **Seifo žodžiai:** masyvas `WORDS` – visi turi būti lygiai iš 6 raidžių (6 stotelės = 6 raidės).
- **Humoras:** `JOKES` (juokelis atrakinus kiekvieną užraktą ir pergalės ekrane), `WRONG` (žinutės po klaidingo atsakymo).
  Stotelių istorijos – `story` laukai `buildGame` funkcijoje.
- **Taškai:** `POINTS_PER_STATION = 2`, užuomina („Paklausti elfo“) kainuoja `HINT_COST = 1`. Iš viso daugiausia 12.
- **Atsakymų tikrinimas:** `norm()` sulygina tekstą (mažosios raidės, be diakritikų, kableliai ir tarpai suvienodinami).
- **Būsena:** saugoma `localStorage` (`STORE_KEY = "kaledu_pabegimas_v2"`), todėl perkrovus puslapį progresas lieka.
  Jei stotelė jau išspręsta, po perkrovimo iškart rodoma raidė ir mygtukas „Toliau“ (`showSolved()`).
- **Užuominos:** tik nukreipia (kur ieškoti, ką prisiminti), bet nerodo formulių ir neišvardija klaidų.
- **Animacijos:** jei įrenginyje įjungta `prefers-reduced-motion`, sniegas nejuda, nėra konfeti ir kortelės purtymo.
- **Mokytojo režimas:** mygtukas „Mokytojui“ apačioje, PIN žino tik mokytojas. Kode yra tik maiša `PIN_HASH` (funkcija `h()`).
  Paties PIN nerašyti nei į kodą, nei į README: puslapio kodą ir saugyklą mato visi.
  Rodo dabartinio varianto atsakymus ir mygtuką „Pradėti iš naujo“.
- **Apsauga:** kodo blokų ir schemos negalima kopijuoti (`.nocopy`, copy/contextmenu/dragstart įvykiai).
  `buildGame` neturi būti pasiekiama per `window` – kitaip mokiniai konsolėje gautų atsakymus.

## Grafika
Viskas nupiešta SVG tame pačiame faile. Spalvos – CSS kintamieji `:root` ir klasės `.f-*`, `.s-*`.
- **Durys:** `doorSvg(letters, anim, open)` – 6 spynos, atrakintose matosi raidė. Rodomos pradžioje, atrakinus užraktą
  ir pergalės ekrane (atviros, su eglute ir dovanomis).
- **Bitukas:** `bituk(mood)` – svetainės robotukas su elfo kepure. Nuotaikos: `idle`, `laugh`, `happy`, `whisper`.
  `setMood()` keičia nuotaiką prie istorijos.
- **Atrakinimas:** atsidaro spyna, raidė nuskrenda į viršutinę juostą (`flyLetter()`).
- **Žaidžiant** (`body.playing`) antraštė yra vienos eilutės, o juosta su laiku ir taškais lieka matoma slenkant.
- **Stotelių piktogramos:** masyvas `ICONS` (stotelių eilės tvarka), rodo `iconSvg(i)`.
- **Sniegas:** už antraštės ir poraštės teksto snaigės beveik išnyksta (`draw()`, `zones`).
- **Mini žaidimų stilius** – kaip „Elfo kalėdinės misijos“ (`src/elfas/`): rudas kontūras (`--cocoa`), šviesioji ir tamsioji pusė.
  Piešiniai: `giftSvg(c)` – dovana (4 spalvos), `nightBg()` – dangus, mėnulis, kalvos ir eglės, `snowGround()`, `SLEIGH`, `treeGroup()`.
  Daiktų lentynos (2 žaidimas) sąmoningai paliktos paprastesnės: daiktai smulkūs, turi likti įskaitomi.
- **Efektai:** `sparks()` – žvaigždutės ar dūmelis, `effect()` – „+1“ / „−1“, mirksi `.tw`. Esant `prefers-reduced-motion` jų nėra.
- **3 stotelė:** kompiuteryje klausimas yra šalia schemos (`.split`), telefone – po ja.

## Svetainė
infopamokos.lt nėra WordPress. Pamokos yra adresais `/9-10/python-1/` … `/9-10/python-4/`.
Žaidimo adresas: `/9-10/kaledu-pabegimas/`, kortelė – 9–10 klasių puslapyje (`src/9-10/index.html`),
kortelės paveikslėlis – `src/assets/img/kaledu-pabegimas.svg`.
