/* „Kelionė iš vidaus“ – 1 pasaulis: pagrindinė plokštė (pamoka 2.1).
   Faktai ir kortelių tekstai – iš pamokos „Kompiuterio aparatinės įrangos sandara“.
   Žemėlapis 15 eilučių (0 – viršus), žemė – 13–14 eilutės. Simboliai:
   # plokštė (kieta)  = takelis (užšokama iš apačios)  R OA blokas (dingsta be elektros)  * kibirkštys
   o bitas  K sąvokos kortelė (eilė – def.cards)  C kontrolinis taškas  E išėjimas  P pradžia  d dulkių kamuolys  z kibirkštis (priešas)
   Objektų koordinatės – langeliais. */
(function () {
  'use strict';

  KV.card('plokste', { title: 'Pagrindinė plokštė', like: 'kaip nervų sistema',
    text: 'Didžiausia plokštė kompiuterio viduje. Prie jos jungiamos visos kitos dalys, o plonais takeliais ji perduoda signalus tarp jų.' });
  KV.card('cpu', { title: 'Procesorius (CPU)', like: 'kaip smegenys',
    text: 'Atlieka skaičiavimus ir vykdo programas. Kuo galingesnis procesorius, tuo greičiau kompiuteris atlieka užduotis.' });
  KV.card('oa', { title: 'Operatyvioji atmintis (OA, RAM)', like: 'kaip trumpalaikė atmintis',
    text: 'Laiko tai, su kuo kompiuteris dirba dabar: atidarytas programas, žaidimą. Išjungus kompiuterį, OA išsivalo.' });
  KV.card('hdd', { title: 'Standusis diskas (HDD)', like: 'kaip ilgalaikė atmintis',
    text: 'Saugo operacinę sistemą, programas ir failus net išjungus kompiuterį. Viduje sukasi magnetinė plokštelė, todėl jis lėtesnis.' });
  KV.card('ssd', { title: 'SSD diskas', like: 'kaip ilgalaikė atmintis',
    text: 'Taip pat saugo duomenis ilgam, bet neturi judančių dalių – duomenys laikomi lustuose. Todėl SSD daug greitesnis už HDD.' });
  KV.card('gpu', { title: 'Vaizdo plokštė ir GPU', like: 'kaip akys',
    text: 'Kuria vaizdą ir siunčia jį į monitorių. Svarbiausia jos dalis – vaizdo procesorius GPU.' });
  KV.card('psu', { title: 'Maitinimo blokas (PSU)', like: 'kaip virškinimo sistema',
    text: 'Elektros srovę iš lizdo paverčia tokia, kokios reikia kompiuterio dalims, ir laidais tiekia energiją joms visoms.' });
  KV.card('ausintuvas', { title: 'Aušintuvas (ventiliatorius)', like: 'kaip prakaitavimas ir kvėpavimas',
    text: 'Dirbdamos dalys įkaista. Ventiliatoriai įpučia vėsaus oro ir išpučia šiltą, kad kompiuteris neperkaistų.' });

  /* ---------- 1-1. Maitinimas ---------- */
  var L1 = {
    id: '1-1', short: 'Maitinimas', name: 'Elektra visoms dalims', cards: ['psu', 'plokste'],
    intro: '<p>Kompiuteris dar išjungtas – be elektros neveikia nė viena jo dalis.</p>' +
      '<p>Prie maitinimo bloko paimk 3 maitinimo kištukus ir nunešk juos į lizdus. Gali nešti visus tris iš karto. Kol pagrindinė plokštė negavo elektros, keltuvai stovi.</p>',
    goals: [{ flag: 'mb', label: 'Plokštės maitinimas' }, { flag: 'cpu', label: 'Procesoriaus maitinimas' }, { flag: 'gpu', label: 'Vaizdo plokštės maitinimas' }],
    done: 'Maitinimo blokas elektros srovę iš lizdo paverčia tokia, kokios reikia kompiuterio dalims, ir laidais tiekia joms energiją. Pagrindinė plokštė sujungia visas dalis ir perduoda signalus tarp jų.',
    build: function (grid) {
      var m = grid(104);
      m.r(0, 13, 103, 14);
      m.s(11, 12, 'P');
      m.bits(12, 14, 20, 2);
      m.r(17, 10, 19, 10, '=').bits(9, 17, 19);
      m.s(22, 12, 'd');
      m.r(28, 13, 30, 14, ' ').s(28, 11, 'o').s(29, 10, 'o').s(30, 11, 'o');
      m.r(36, 7, 55, 14);                      // aukštuma su procesoriumi
      m.r(38, 4, 40, 4, '=').s(39, 3, 'K');
      m.bits(6, 37, 41);
      m.s(53, 6, 'd');
      m.s(58, 12, 'C');
      m.s(61, 12, '*').s(62, 12, '*').s(61, 10, 'o').s(62, 10, 'o');
      m.r(65, 13, 67, 14, ' ').s(65, 11, 'o').s(66, 10, 'o').s(67, 11, 'o');
      m.s(70, 12, 'z');
      m.r(74, 13, 81, 14, ' ');                 // plati duobė
      m.s(77, 10, 'K');
      m.bits(12, 84, 88, 2);
      m.s(96, 12, 'd');
      m.s(100, 12, 'E');
      return {
        map: m, objs: [
          { t: 'comp', kind: 'psu', x: 1, y: 9, w: 6, h: 4, label: 'Maitinimo blokas' },
          { t: 'item', kind: 'plug', x: 7, y: 12, cable: [6.4, 10.2] },
          { t: 'item', kind: 'plug', x: 8, y: 12, cable: [6.4, 10.2] },
          { t: 'item', kind: 'plug', x: 9, y: 12, cable: [6.4, 10.2] },
          { t: 'sign', x: 13, y: 12, text: 'Paimk visus 3 maitinimo kištukus – gali nešti kelis iš karto. Laidai driekiasi nuo maitinimo bloko.' },
          { t: 'target', x: 24, y: 11, w: 2, h: 2, accepts: 'plug', flag: 'mb', label: 'Plokštės lizdas',
            msg: 'Pagrindinė plokštė gavo elektros! Ji sujungia visas dalis, o plonais takeliais perduoda signalus. Keltuvai jau juda.' },
          { t: 'sign', x: 31, y: 12, text: 'Keltuvas veikia tik tada, kai pagrindinė plokštė gauna elektros.' },
          { t: 'mover', x: 34, y: 13, to: [34, 7], speed: 2.6, wait: 0.8, need: 'mb' },
          { t: 'comp', kind: 'cpu', x: 42, y: 2, w: 6, h: 5, label: 'Procesorius (CPU)' },
          { t: 'target', x: 49, y: 5, w: 2, h: 2, accepts: 'plug', flag: 'cpu', label: 'Procesoriaus lizdas',
            msg: 'Procesorius gavo energijos. Jis atlieka skaičiavimus ir vykdo programas – kaip kompiuterio smegenys.' },
          { t: 'mover', x: 74, y: 13, to: [80, 13], speed: 2.6, wait: 0.6, need: 'mb' },
          { t: 'comp', kind: 'gpu', x: 84, y: 9, w: 7, h: 4, label: 'Vaizdo plokštė (GPU)' },
          { t: 'target', x: 91, y: 11, w: 2, h: 2, accepts: 'plug', flag: 'gpu', label: 'Vaizdo plokštės lizdas',
            msg: 'Vaizdo plokštė gavo energijos. Ji kuria vaizdą ir siunčia jį į monitorių. Išėjimas atrakintas!' }
        ]
      };
    }
  };

  /* ---------- 1-2. Diskai ir operatyvioji atmintis ---------- */
  var L2 = {
    id: '1-2', short: 'Diskai ir OA', name: 'Iš disko į atmintį', cards: ['hdd', 'ssd', 'oa'],
    intro: '<p>Paspaudei žaidimo piktogramą. Žaidimo failai saugomi diskuose, bet procesorius su jais dirba tik tada, kai jie įkelti į <b>operatyviąją atmintį</b>.</p>' +
      '<p>Surink 3 žaidimo failus – du standžiajame diske (HDD) ir vieną SSD diske – ir nunešk juos į operatyviąją atmintį. Atsargiai: kelyje į OA trūkinėja elektra!</p>',
    goals: [{ flag: 'ram', label: 'Failai operatyviojoje atmintyje' }],
    outage: { period: 5, off: 1.6 },
    done: 'Diskai (HDD ir SSD) saugo failus ilgam, net išjungus kompiuterį. HDD viduje sukasi plokštelė, todėl jis lėtesnis, o SSD neturi judančių dalių ir yra daug greitesnis. Operatyvioji atmintis laiko tai, su kuo kompiuteris dirba dabar, ir išsivalo, kai dingsta elektra.',
    build: function (grid) {
      var m = grid(110);
      m.r(0, 13, 109, 14);
      m.s(2, 12, 'P');
      m.r(6, 3, 8, 3); m.r(20, 3, 22, 3);       // lentynos su failais
      m.s(14, 1, 'K');
      m.bits(12, 4, 24, 4);
      m.s(27, 12, 'd');
      m.r(36, 3, 39, 3);
      m.r(41, 5, 43, 5, '=').s(42, 4, 'K');
      m.bits(2, 36, 37);
      m.s(47, 12, 'C');
      m.r(50, 13, 99, 14, ' ');                 // duobė po OA
      m.r(51, 11, 55, 11, 'R').bits(10, 52, 54);
      m.r(57, 11, 58, 11);
      m.r(60, 10, 65, 10, 'R').bits(9, 61, 64);
      m.r(67, 10, 68, 10);
      m.r(70, 9, 75, 9, 'R').bits(8, 71, 74);
      m.s(72, 6, 'K');
      m.r(77, 9, 78, 9);
      m.r(80, 10, 85, 10, 'R').bits(9, 81, 84);
      m.r(87, 11, 88, 11);
      m.r(90, 11, 95, 11, 'R').bits(10, 91, 94);
      m.r(97, 11, 99, 11);
      m.s(105, 12, 'd');
      m.s(107, 12, 'E');
      return {
        map: m, objs: [
          { t: 'comp', kind: 'hdd', x: 4, y: 0, w: 20, h: 13, label: 'Standusis diskas (HDD)' },
          { t: 'platter', x: 14, y: 7.5, r: 4, n: 4, w: 2, speed: 0.55 },
          { t: 'sign', x: 3, y: 12, text: 'Standžiajame diske sukasi magnetinė plokštelė, todėl jis lėtesnis. Pasivažinėk ja ir paimk 2 failus nuo lentynų.' },
          { t: 'item', kind: 'file', x: 7, y: 2 },
          { t: 'item', kind: 'file', x: 21, y: 2 },
          { t: 'comp', kind: 'ssd', x: 29, y: 6, w: 17, h: 7, label: 'SSD diskas' },
          { t: 'sign', x: 31, y: 12, text: 'SSD neturi judančių dalių – duomenys laikomi lustuose. Todėl jis daug greitesnis už HDD. Pajusk, kaip greitai kyla keltuvas!' },
          { t: 'mover', x: 34, y: 13, to: [34, 3], speed: 7, wait: 0.5 },
          { t: 'item', kind: 'file', x: 38, y: 2 },
          { t: 'sign', x: 48, y: 12, text: 'Elektra trūkinėja! Kai dingsta elektra, operatyvioji atmintis išsivalo – juodos OA platformos dingsta. Kai jos pradeda mirksėti, bėk ant žalios plokštės salelės.' },
          { t: 'comp', kind: 'ram', x: 51, y: 1, w: 47, h: 4, label: 'Operatyvioji atmintis (OA, RAM)' },
          { t: 'target', x: 101, y: 11, w: 3, h: 2, accepts: 'file', need: 3, flag: 'ram', label: 'Operatyvioji atmintis',
            msg: 'Visi failai įkelti į operatyviąją atmintį – dabar procesorius gali su jais dirbti. Išėjimas atrakintas!' }
        ]
      };
    }
  };

  /* ---------- 1-3. Procesorius ir aušinimas ---------- */
  var L3 = {
    id: '1-3', short: 'Procesorius', name: 'Karštas darbas', cards: ['ausintuvas', 'cpu'],
    intro: '<p>Procesorius ima duomenis iš operatyviosios atminties ir juos apdoroja. Nunešk jam 3 duomenų paketus.</p>' +
      '<p>Dirbdamos dalys įkaista – kelią užtveria karštas oras. Įjunk aušintuvus: tada karštas oras išpučiamas, o ventiliatoriaus oro srovė gali tave net pakelti.</p>',
    goals: [{ flag: 'cpu', label: 'Duomenys procesoriui' }],
    done: 'Procesorius atlieka skaičiavimus ir vykdo programas. Dirbdamos dalys įkaista, todėl ventiliatoriai įpučia vėsaus oro ir išpučia šiltą, kad kompiuteris neperkaistų.',
    build: function (grid) {
      var m = grid(100);
      m.r(0, 13, 99, 14);
      m.s(2, 12, 'P');
      m.r(15, 0, 19, 5);                        // lubos virš 1 aušintuvo
      m.s(17, 6, 'K');
      m.s(22, 12, 'd');
      m.r(26, 10, 28, 10, '=').bits(9, 26, 28);
      m.r(30, 7, 32, 7, '=').bits(6, 30, 32);
      m.r(33, 7, 37, 7);
      m.s(38, 12, 'd');
      m.bits(12, 24, 40, 4);
      m.r(46, 5, 62, 14);                       // procesoriaus bokštas
      m.bits(4, 47, 49);
      m.s(61, 2, 'K');
      m.s(64, 12, 'C');
      m.bits(12, 66, 68);
      m.s(70, 9, 'o').s(71, 9, 'o');
      m.s(75, 12, 'd');
      m.s(80, 9, 'o').s(81, 9, 'o');
      m.s(88, 12, '*').s(88, 10, 'o');
      m.s(92, 12, 'd');
      m.s(97, 12, 'E');
      return {
        map: m, objs: [
          { t: 'comp', kind: 'ram', x: 1, y: 8, w: 9, h: 5, label: 'Operatyvioji atmintis' },
          { t: 'item', kind: 'data', x: 5, y: 12 },
          { t: 'item', kind: 'data', x: 6, y: 12 },
          { t: 'item', kind: 'data', x: 7, y: 12 },
          { t: 'sign', x: 10, y: 12, text: 'Paimk 3 duomenų paketus ir nunešk procesoriui. Karštas oras pavojingas – pirmiausia įjunk aušintuvą.' },
          { t: 'switch', x: 13, y: 12, flag: 'f1', label: 'Aušintuvas 1',
            msg: 'Aušintuvas įjungtas – karštas oras išpūstas! Ventiliatoriaus oro srovė tave pakels. Pabandyk.' },
          { t: 'vent', x: 16, y: 6, w: 3, h: 7, flag: 'f1' },
          { t: 'switch', x: 36, y: 6, flag: 'f2', label: 'Aušintuvas 2',
            msg: 'Antras aušintuvas veikia! Jo oro srovė užkels tave ant procesoriaus bokšto.' },
          { t: 'vent', x: 43, y: 2, w: 3, h: 11, flag: 'f2' },
          { t: 'comp', kind: 'cpu', x: 50, y: 0, w: 6, h: 5, label: 'Procesorius (CPU)' },
          { t: 'target', x: 57, y: 3, w: 3, h: 2, accepts: 'data', need: 3, flag: 'cpu', label: 'Procesorius',
            msg: 'Procesorius apdorojo duomenis ir rezultatus grąžina į OA. Dirbdamas jis įkaista – gerai, kad veikia aušintuvai. Toliau – į išėjimą!' },
          { t: 'gate', x: 62, y: 0, h: 5, need: 'cpu' },
          { t: 'vent', x: 70, y: 11, w: 2, h: 2 },
          { t: 'vent', x: 80, y: 11, w: 2, h: 2 }
        ]
      };
    }
  };

  /* ---------- 1-4. Duomenų kelias ---------- */
  var QUIZ = [
    { comp: ['hdd', 'Standusis diskas'],
      q: 'Paleidai žaidimą. Jo failai yra diske. Kur jie nukeliauja pirmiausia?',
      a: [{ label: 'Operatyvioji atmintis', ok: true, why: 'Žaidimo failai nuskaitomi iš disko į operatyviąją atmintį.' },
        { label: 'Vaizdo plokštė', why: 'Vaizdo plokštė kuria vaizdą. Failai iš disko pirmiausia įkeliami į operatyviąją atmintį.' },
        { label: 'Maitinimo blokas', why: 'Maitinimo blokas tiekia energiją, o ne duomenis. Failai keliauja į operatyviąją atmintį.' }] },
    { comp: ['ram', 'Operatyvioji atmintis'],
      q: 'Failai jau OA. Kas ima iš jos duomenis ir skaičiuoja, kur juda veikėjas?',
      a: [{ label: 'Procesorius', ok: true, why: 'Procesorius ima duomenis iš OA, juos apdoroja ir rezultatus grąžina atgal.' },
        { label: 'Standusis diskas', why: 'Diskas saugo failus ilgam, bet jų neapdoroja. Skaičiuoja procesorius.' },
        { label: 'Aušintuvas', why: 'Aušintuvas tik vėsina dalis. Skaičiuoja procesorius.' }] },
    { comp: ['cpu', 'Procesorius'],
      q: 'Procesorius apskaičiavo, kas vyksta žaidime. Kas iš šių duomenų sukuria vaizdą?',
      a: [{ label: 'Vaizdo plokštė', ok: true, why: 'Vaizdo plokštė gauna duomenis iš procesoriaus ir sukuria vaizdą.' },
        { label: 'Operatyvioji atmintis', why: 'OA tik laiko duomenis, su kuriais dirbama dabar. Vaizdą kuria vaizdo plokštė.' },
        { label: 'Maitinimo blokas', why: 'Maitinimo blokas tiekia energiją. Vaizdą kuria vaizdo plokštė.' }] },
    { comp: ['gpu', 'Vaizdo plokštė'],
      q: 'Vaizdas sukurtas. Kur vaizdo plokštė jį siunčia?',
      a: [{ label: 'Į monitorių', ok: true, why: 'Vaizdo plokštė dešimtis kartų per sekundę nupiešia naują vaizdą ir siunčia jį į monitorių.' },
        { label: 'Į SSD diską', why: 'SSD saugo failus ilgam, bet vaizdo nerodo. Vaizdas siunčiamas į monitorių.' },
        { label: 'Į procesorių', why: 'Procesorius duomenis jau perdavė vaizdo plokštei. Ji vaizdą siunčia į monitorių.' }] },
    { comp: ['monitor', 'Monitorius'],
      q: 'Pažaidei ir uždarai žaidimą. Kur jis lieka, kad kitą kartą vėl atsidarytų?',
      a: [{ label: 'Diske', ok: true, why: 'Uždarius žaidimą, jis dingsta iš operatyviosios atminties, bet lieka diske.' },
        { label: 'Operatyviojoje atmintyje', why: 'Uždarius žaidimą, jis dingsta iš operatyviosios atminties. Lieka tik diske.' },
        { label: 'Vaizdo plokštėje', why: 'Vaizdo plokštė tik kuria vaizdą. Žaidimas lieka diske.' }] }
  ];

  var L4 = {
    id: '1-4', short: 'Duomenų kelias', name: 'Kelias į ekraną', cards: ['gpu'],
    intro: '<p>Sek, kaip keliauja duomenys, kai paleidi žaidimą.</p>' +
      '<p>Kiekvienos atkarpos gale – klausimas ir trys vartai. <b>Įšok</b> į vartus su teisingu atsakymu. Neteisingi vartai užsidaro, o Bitukas paaiškina, kodėl. Vartų tvarka kaskart kita.</p>',
    goals: [],
    done: 'Žaidimo failai iš disko įkeliami į operatyviąją atmintį. Procesorius ima duomenis iš OA, juos apdoroja ir grąžina. Vaizdo plokštė gauna duomenis iš procesoriaus, sukuria vaizdą ir siunčia jį į monitorių. Uždarius žaidimą, jis dingsta iš OA, bet lieka diske.',
    build: function (grid) {
      var m = grid(144);
      var objs = [];
      m.r(0, 13, 143, 14);
      m.s(2, 12, 'P');
      QUIZ.forEach(function (s, i) {
        var X = i * 24;
        m.r(X + 23, 0, X + 23, 14);             // siena tarp atkarpų
        objs.push({ t: 'comp', kind: s.comp[0], x: X + 1, y: 1, w: 8, h: 4, label: s.comp[1] });
        objs.push({ t: 'quiz', x: X + 11, y: 9, gap: 4, q: s.q, qw: 11, answers: s.a, to: [X + 26, 12] });
        if (i === 0) {
          objs.push({ t: 'sign', x: X + 9, y: 12, text: 'Perskaityk klausimą ir įšok į vartus su teisingu atsakymu. Po vartais galima praeiti – jie suveikia tik įšokus.' });
          m.r(X + 5, 13, X + 7, 14, ' '); m.s(X + 5, 11, 'o').s(X + 6, 10, 'o').s(X + 7, 11, 'o'); }
        if (i === 1) { m.r(X + 4, 10, X + 6, 10, '=').bits(9, X + 4, X + 6); m.s(X + 8, 12, 'd'); }
        if (i === 2) { objs.push({ t: 'vent', x: X + 6, y: 11, w: 2, h: 2 }); m.s(X + 6, 9, 'o').s(X + 7, 9, 'o'); }
        if (i === 3) { m.r(X + 5, 10, X + 7, 10, '=').s(X + 6, 8, 'K'); m.s(X + 4, 12, '*').s(X + 9, 12, 'o'); }
        if (i === 4) {
          m.r(X + 4, 13, X + 8, 14, ' ');
          objs.push({ t: 'mover', x: X + 4, y: 13, to: [X + 7, 13], speed: 2, wait: 0.5 });
          m.s(X + 6, 10, 'o');
        }
      });
      // Pabaiga
      objs.push({ t: 'comp', kind: 'ssd', x: 124, y: 2, w: 12, h: 6, label: 'Diskas' });
      objs.push({ t: 'sign', x: 122, y: 12, text: 'Žaidimas uždarytas, bet liko diske – kitą kartą jis vėl bus nuskaitytas į operatyviąją atmintį. Kelias įveiktas!' });
      m.bits(12, 126, 136, 2);
      m.s(140, 12, 'E');
      return { map: m, objs: objs };
    }
  };

  KV.world({ n: 1, name: 'Pagrindinė plokštė', levels: [L1, L2, L3, L4] });
})();
