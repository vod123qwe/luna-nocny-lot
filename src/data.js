// Treść gry: miasta, magnesy, ulepszenia. Same dane, bez logiki rysowania.

export const COLORS = ['dom', 'biuro', 'neon'];

export const KIND = {
  dom: { name: 'Domy', one: 'domy', gen: 'domów', hex: '#ffb454' },
  biuro: { name: 'Biura', one: 'biura', gen: 'biur', hex: '#8fd6ff' },
  neon: { name: 'Neony', one: 'neony', gen: 'neonów', hex: '#ff5d8f' },
  park: { name: 'Park', one: 'park', gen: 'parków', hex: '#6fdc8c' },
  dworzec: { name: 'Dworzec', one: 'dworzec', gen: 'dworców', hex: '#fff3dc' },
};

export const HOME = { code: 'WAW', name: 'Warszawa' };

// Mapa: 7 rzędów heksów (4,5,6,7,6,5,4).
// . pole   ~ woda   ^ wzgórze   * zabytek   o pole karnawału   p gotowy park
export const CITIES = [
  { id: 'LIS', name: 'Lizbona', country: 'Portugalia', mark: 'zamek', markName: 'Wieża Belém', tier: 0, k: 1.1,
    rule: 'Nabrzeże', text: 'Kafle nad wodą świecą o 3 mocniej.', fx: { coast: 3 },
    map: ['....', '.....', '......', '...*...', '.....~', '~..~~', '~~~~'] },
  { id: 'CDG', name: 'Paryż', country: 'Francja', mark: 'wieza', markName: 'Wieża Eiffla', tier: 0, k: 1.15,
    rule: 'Miasto świateł', text: 'Zabytek świeci za 15 zamiast za 5.', fx: { landmark: 15 },
    map: ['....', '.....', '~~....', '..~*...', '...~~.', '....~', '....'] },
  { id: 'FCO', name: 'Rzym', country: 'Włochy', mark: 'koloseum', markName: 'Koloseum', tier: 0, k: 0.8,
    rule: 'Dwa zabytki', text: 'Na mapie stoją dwa zabytki. Połącz je jedną grupą.', fx: {},
    map: ['....', '.*...', '...~..', '...~...', '..~...', '.~.*.', '~...'] },
  { id: 'AMS', name: 'Amsterdam', country: 'Holandia', mark: 'wiatrak', markName: 'Wiatrak De Gooyer', tier: 0, k: 0.85,
    rule: 'Rowerem przez park', text: 'Parki mnożą podwójnie, ale masz o 2 kafle mniej.', fx: { parkMult: 2, fuel: -2 },
    map: ['~~~~', '.....', '......', '.~~*~~.', '......', '~~.~~', '....'] },
  { id: 'ATH', name: 'Ateny', country: 'Grecja', mark: 'swiatynia', markName: 'Akropol', tier: 1, k: 1,
    rule: 'Wzgórza', text: 'Kafle przy wzgórzu świecą o 4 mocniej.', fx: { hill: 4 },
    map: ['^...', '^^...', '...*..', '....^..', '^.....', '...~~', '..~~'] },
  { id: 'VCE', name: 'Wenecja', country: 'Włochy', mark: 'kampanila', markName: 'Dzwonnica św. Marka', tier: 1, k: 0.95,
    rule: 'Mosty', text: 'Grupy łączą się przez jedno pole wody.', fx: { jump: true },
    map: ['~..~', '..~..', '..~..~', '~~.*.~.', '..~~..', '~..~.', '~..~'] },
  { id: 'KEF', name: 'Reykjavik', country: 'Islandia', mark: 'kosciol', markName: 'Hallgrímskirkja', tier: 1, k: 1.05,
    rule: 'Zorza', text: 'Co trzeci kafel rozbłyska podwójnie.', fx: { every: 3 },
    map: ['~~..', '~....', '......', '..*...^', '....^^', '~...^', '~~..'] },
  { id: 'LHR', name: 'Londyn', country: 'Wielka Brytania', mark: 'kolo', markName: 'London Eye', tier: 1, k: 0.85,
    rule: 'Mgła', text: 'We mgle trzymasz tylko dwa kafle zamiast trzech.', fx: { hand: -1 },
    map: ['....', '.....', '......', '~~.*..~', '..~~~.', '.....', '....'] },
  { id: 'IST', name: 'Stambuł', country: 'Turcja', mark: 'kopula', markName: 'Hagia Sophia', tier: 1, k: 1.25,
    rule: 'Dwa brzegi', text: 'Każdy zabytek w grupie dodaje 2 do mnożnika.', fx: { landmarkMult: 2 },
    map: ['..~.', '..~..', '..~...', '.*.~.*.', '...~..', '..~..', '~~..'] },
  { id: 'CAI', name: 'Kair', country: 'Egipt', mark: 'piramida', markName: 'Piramidy w Gizie', tier: 2, k: 1.15,
    rule: 'Pustynia', text: 'Parki nie mnożą. Za to każdy kafel świeci o 6 mocniej.', fx: { parkMult: 0, all: 6 },
    map: ['..~.', '..~..', '...~..', '...~...', '.*..~.', '....~', '..~~'] },
  { id: 'DXB', name: 'Dubaj', country: 'Emiraty', mark: 'iglica', markName: 'Burdż Chalifa', tier: 2, k: 0.95,
    rule: 'Same wieżowce', text: 'Biura świecą podwójnie, a domy wcale.', fx: { dbl: 'biuro', dead: 'dom' },
    map: ['~~..', '~~...', '~~....', '~~.*...', '~.....', '.....', '....'] },
  { id: 'JFK', name: 'Nowy Jork', country: 'USA', mark: 'empire', markName: 'Empire State Building', tier: 2, k: 1.05,
    rule: 'Miasto, które nie śpi', text: 'Masz o 3 kafle więcej, ale mało miejsca.', fx: { fuel: 3 },
    map: ['~..~', '.~..~', '.~...~', '..~.*.~', '..~..~', '..~.~', '..~~'] },
  { id: 'HND', name: 'Tokio', country: 'Japonia', mark: 'tokio', markName: 'Tokyo Tower', tier: 2, k: 0.9,
    rule: 'Neonowa noc', text: 'Neony świecą podwójnie.', fx: { dbl: 'neon' },
    map: ['....', '.....', '....*.', '.....~~', '...~~~', '...~~', '..~~'] },
  { id: 'GIG', name: 'Rio de Janeiro', country: 'Brazylia', mark: 'stadion', markName: 'Maracanã', tier: 3, k: 0.85,
    rule: 'Karnawał', text: 'Kafel na migoczącym polu rozbłyska potrójnie.', fx: { carnival: 3 },
    map: ['^..o', '..^..', 'o...~~', '..*.~~~', '.^..o~', '.....', '~~o.'] },
  { id: 'SIN', name: 'Singapur', country: 'Singapur', mark: 'marina', markName: 'Marina Bay Sands', tier: 3, k: 1,
    rule: 'Miasto ogrodów', text: 'Na mapie rosną już trzy parki.', fx: {},
    map: ['....', '.p...', '......', '...*.p.', '.p...~', '...~~', '~~~~'] },
  { id: 'SYD', name: 'Sydney', country: 'Australia', mark: 'opera', markName: 'Opera', tier: 3, k: 1.3,
    rule: 'Do góry nogami', text: 'Małe grupy, do 3 kafli, rozbłyskują potrójnie.', fx: { small: 3 },
    map: ['....', '.....', '..~~~~', '.~.*~~.', '..~...', '.....', '....'] },
];
export const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));

// Magnesy na lodówkę. `on` dostaje kontekst rozbłysku i dopisuje światło, mnożnik albo krotność.
export const MAGNETS = [
  { id: 'pierogi', name: 'Pierogi', from: 'Warszawa', cost: 4, rare: 0, text: 'Grupy domów: +12 światła.',
    on: c => c.color === 'dom' && c.light(12) },
  { id: 'espresso', name: 'Espresso', from: 'Rzym', cost: 4, rare: 0, text: 'Grupy biur: +12 światła.',
    on: c => c.color === 'biuro' && c.light(12) },
  { id: 'disco', name: 'Kula dyskotekowa', from: 'Ibiza', cost: 4, rare: 0, text: 'Grupy neonów: +12 światła.',
    on: c => c.color === 'neon' && c.light(12) },
  { id: 'latarnia', name: 'Latarnia morska', from: 'Hel', cost: 4, rare: 0, text: 'Za każde pole wody obok kładzionego kafla: +7 światła.',
    on: c => c.water && c.light(7 * c.water) },
  { id: 'snieg', name: 'Śnieżna kula', from: 'Zakopane', cost: 4, rare: 0, text: '+1 światła za każdy kafel na mapie.',
    on: c => c.light(c.onMap) },
  { id: 'maska', name: 'Maska wenecka', from: 'Wenecja', cost: 4, rare: 0, text: 'Nowa grupa z jednego kafla: +25 światła.',
    on: c => c.size === 1 && c.light(25) },
  { id: 'kaktus', name: 'Kaktus', from: 'Meksyk', cost: 5, rare: 0, text: 'Grupa, która nie dotyka parku: +3 do mnożnika.',
    on: c => c.parks === 0 && c.mult(3) },
  { id: 'bento', name: 'Bento', from: 'Osaka', cost: 5, rare: 0, text: 'Grupa z dokładnie 4 kafli: +7 do mnożnika.',
    on: c => c.size === 4 && c.mult(7) },
  { id: 'kompas', name: 'Kompas', from: 'Porto', cost: 5, rare: 0, text: 'Kafel dotyka dwóch innych kolorów: +3 do mnożnika.',
    on: c => c.others >= 2 && c.mult(3) },
  { id: 'papuga', name: 'Papuga', from: 'Kostaryka', cost: 5, rare: 0, text: 'Inny kolor niż poprzedni kafel: +2 do mnożnika.',
    on: c => c.last && c.last !== c.color && c.mult(2) },
  { id: 'rower', name: 'Rower', from: 'Amsterdam', cost: 4, rare: 0, text: 'Każdy park przy grupie daje też +7 światła.',
    on: c => c.parks && c.light(7 * c.parks) },
  { id: 'swinka', name: 'Świnka skarbonka', from: 'Zurych', cost: 4, rare: 0, text: 'Po lądowaniu +1 mila za każde 3 mile, które masz. Najwyżej 5.' },
  { id: 'bilet', name: 'Bilet na tramwaj', from: 'Lizbona', cost: 4, rare: 0, text: 'Masz o 2 wymiany więcej.' },
  { id: 'bonsai', name: 'Bonsai', from: 'Kioto', cost: 6, rare: 1, text: 'Każdy park przy grupie dodaje do mnożnika o 1 więcej.',
    on: c => c.parks && c.mult(c.parks) },
  { id: 'muszla', name: 'Muszla', from: 'Bali', cost: 6, rare: 1, text: 'Każde połączenie dwóch grup na stałe daje +1 do mnożnika.', grows: 'mult',
    on: (c, m) => m.n && c.mult(m.n) },
  { id: 'lampion', name: 'Lampion', from: 'Hoi An', cost: 5, rare: 1, text: 'Każdy postawiony park na stałe daje +3 światła.', grows: 'light',
    on: (c, m) => m.n && c.light(m.n) },
  { id: 'autobus', name: 'Piętrowy autobus', from: 'Londyn', cost: 6, rare: 1, text: 'Co czwarty kafel rozbłyska podwójnie.',
    on: c => c.turn % 4 === 0 && c.times(2) },
  { id: 'budzik', name: 'Budzik', from: 'Berno', cost: 6, rare: 1, text: 'Ostatnie 3 kafle lotu rozbłyskują podwójnie.',
    on: c => c.fuelAfter < 3 && c.times(2) },
  { id: 'brelok', name: 'Brelok lotniczy', from: 'Okęcie', cost: 5, rare: 1, text: 'Masz o 2 kafle więcej na każdy lot.' },
  { id: 'piramidka', name: 'Piramidka', from: 'Kair', cost: 5, rare: 1, text: 'Zabytek w grupie świeci o 15 mocniej.',
    on: c => c.landmarks && c.light(15 * c.landmarks) },
  { id: 'model', name: 'Model samolotu', from: 'Tuluza', cost: 6, rare: 1, text: '+1 do mnożnika za każdy ukończony lot.',
    on: c => c.leg && c.mult(c.leg) },
  { id: 'obwarzanek', name: 'Obwarzanek', from: 'Kraków', cost: 6, rare: 1, text: 'Kafel z co najmniej 4 zajętymi sąsiadami rozbłyska podwójnie.',
    on: c => c.busy >= 4 && c.times(2) },
  { id: 'kapelusz', name: 'Słomkowy kapelusz', from: 'Kuba', cost: 5, rare: 1, text: 'Każde wolne miejsce na magnes daje +3 do mnożnika.',
    on: c => c.freeSlots && c.mult(3 * c.freeSlots) },
  { id: 'plecak', name: 'Plecak', from: 'Nepal', cost: 7, rare: 2, text: 'Trzymasz o jeden kafel więcej.' },
  { id: 'gondola', name: 'Gondola', from: 'Wenecja', cost: 7, rare: 2, text: 'Grupy łączą się przez jedno pole wody.' },
  { id: 'wiezyczka', name: 'Wieża z kiosku', from: 'Paryż', cost: 8, rare: 2, text: 'Grupa z zabytkiem rozbłyska podwójnie.',
    on: c => c.landmarks && c.times(2) },
  { id: 'matrioszka', name: 'Matrioszka', from: 'Ryga', cost: 8, rare: 2, text: 'Grupa z co najmniej 6 kafli rozbłyska podwójnie.',
    on: c => c.size >= 6 && c.times(2) },
  { id: 'kameleon', name: 'Kameleon', from: 'Madagaskar', cost: 8, rare: 2, text: 'Biura i neony łączą się we wspólne grupy.' },
];
export const MAGNET = Object.fromEntries(MAGNETS.map(m => [m.id, m]));

export const UPGRADES = {
  zarowki: { cost: 3, name: k => `Żarówki: ${KIND[k].name.toLowerCase()}`, text: k => `Każdy kafel ${KIND[k].gen} na stałe świeci o 2 mocniej.` },
  parki: { cost: 3, name: () => 'Sadzonki', text: () => 'Dwa nowe parki w Twojej talii.' },
  wyburz: { cost: 3, name: k => `Rozbiórka: ${KIND[k].name.toLowerCase()}`, text: k => `Usuwa z talii 3 kafle ${KIND[k].gen}.` },
  dworzec: { cost: 4, name: () => 'Dworzec', text: () => 'Kafel w każdym kolorze naraz. Łączy wszystko.' },
  jasny: { cost: 3, name: k => `Jasne ${KIND[k].one}`, text: k => `Nowy kafel ${KIND[k].gen}, który świeci o 10 mocniej.` },
};

export const LEGS = 8;
export const SLOTS = 5;
export const BASE_LIGHT = 2;
export const LANDMARK_LIGHT = 5;
export const BASE_FUEL = 14;
