// Anløpene fra sør til nord, med breddegrad og lengdegrad.
const RAW = [
  ['Bergen',60.39,5.32],['Florø',61.60,5.03],['Måløy',61.94,5.11],['Torvik',62.33,5.73],['Ålesund',62.47,6.15],
  ['Molde',62.74,7.16],['Kristiansund',63.11,7.73],['Trondheim',63.43,10.40],['Rørvik',64.86,11.24],
  ['Brønnøysund',65.47,12.21],['Sandnessjøen',66.02,12.63],['Nesna',66.20,13.02],['Ørnes',66.87,13.70],
  ['Bodø',67.28,14.38],['Stamsund',68.13,13.85],['Svolvær',68.23,14.57],['Stokmarknes',68.56,14.91],
  ['Sortland',68.70,15.42],['Risøyhamn',68.97,15.64],['Harstad',68.80,16.54],['Finnsnes',69.23,17.98],
  ['Tromsø',69.65,18.96],['Skjervøy',70.03,20.97],['Øksfjord',70.24,22.35],['Hammerfest',70.66,23.68],
  ['Havøysund',71.00,24.66],['Honningsvåg',70.98,25.97],['Kjøllefjord',70.95,27.35],['Mehamn',71.04,27.85],
  ['Berlevåg',70.86,29.09],['Båtsfjord',70.63,29.72],['Vardø',70.37,31.11],['Vadsø',70.07,29.75],['Kirkenes',69.73,30.05]
];

export const TOTAL = 1250; // nautiske mil Bergen–Kirkenes i spillet (avrundet)

// Avstanden mellom havnene er luftlinje, skalert så hele ruta blir TOTAL.
const rad = d => d * Math.PI / 180;
const dist = (a, b) => {
  const h = Math.sin(rad(b[1] - a[1]) / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(rad(b[2] - a[2]) / 2) ** 2;
  return 2 * 3440 * Math.asin(Math.sqrt(h));
};
let sum = 0;
const cum = RAW.map((p, i) => (sum += i ? dist(RAW[i - 1], p) : 0));
export const PORTS = RAW.map(([name, lat, lon], i) => ({ name, lat, lon, nm: Math.round(cum[i] / sum * TOTAL) }));
export const portAt = nm => PORTS.filter(p => p.nm <= nm).length - 1;

export const TIERS = [
  null,
  { nm: 25,  name: 'Rett utenfor kaia', text: 'Det første mange tenker på.' },
  { nm: 75,  name: 'God fart',          text: 'Et svar mange kommer på.' },
  { nm: 150, name: 'Godt navigert',     text: 'Kjent for mange, men få kommer på det i farta.' },
  { nm: 210, name: 'Langt til havs',    text: 'Her må du grave dypt.' },
  { nm: 250, name: 'Gullfangst',        text: 'Du traff det skjulte gullsvaret.' }
];

// Spørsmål til Dagens seilas: [spørsmål, gullsvar]. Alle andre svar vurderes av AI.
export const BANK = [
  ['Nevn en fisk som lever i havet langs norskekysten', 'Havmus'],
  ['Nevn en sjøfugl', 'Stormsvale'],
  ['Nevn et norsk fyr', 'Slettnes fyr'],
  ['Nevn en norsk øy nord for polarsirkelen', 'Rolvsøya'],
  ['Nevn en kommune i Finnmark', 'Nesseby'],
  ['Nevn noe du finner i et naust', 'Øsekar'],
  ['Nevn en rett med fisk', 'Persetorsk'],
  ['Nevn en havn der kystruten Bergen–Kirkenes legger til', 'Risøyhamn'],
  ['Nevn en del av et skip', 'Kjølsvin'],
  ['Nevn en norsk fjord', 'Syltefjorden'],
  ['Nevn en båttype', 'Fembøring'],
  ['Nevn noe du kan finne i fjæra', 'Albueskjell'],
  ['Nevn et dyr i havet som ikke er en fisk', 'Slangestjerne'],
  ['Nevn en hval som kan ses i norske farvann', 'Nebbhval'],
  ['Nevn en knute eller et stikk', 'Trompetstikk'],
  ['Nevn et ord for vind eller vindstyrke', 'Flau vind'],
  ['Nevn et fjell i Nordland', 'Suliskongen'],
  ['Nevn et sted i Lofoten', 'Nusfjord'],
  ['Nevn noe du har på deg på sjøen', 'Sydvest'],
  ['Nevn en bro langs norskekysten', 'Tjeldsundbrua'],
  ['Nevn en kjent person fra Nord-Norge', 'Elias Blix'],
  ['Nevn et skalldyr', 'Trollhummer'],
  ['Nevn noe du finner på broen på et skip', 'Gyrokompass'],
  ['Nevn noe som kan henge til tørk i et fiskevær', 'Torskehoder'],
  ['Nevn et redskap til å fange fisk med', 'Lyster'],
  ['Nevn et ord for bølger eller sjøgang', 'Brottsjø'],
  ['Nevn et kjent norsk skip', 'Maud'],
  ['Nevn en by i Møre og Romsdal', 'Fosnavåg'],
  ['Nevn en nasjonalpark i Nord-Norge', 'Seiland'],
  ['Nevn en norsk sang om havet eller kysten', 'Å eg veit meg eit land'],
  ['Nevn en forfatter som har skrevet om kysten', 'Jonas Lie'],
  ['Nevn noe turister gjør langs kysten i nord', 'Kongekrabbesafari'],
  ['Nevn et værfenomen du kan oppleve på kysten', 'Frostrøyk'],
  ['Nevn et hav, et fiskefelt eller en bank utenfor Norge', 'Sveinsgrunnen'],
  ['Nevn noe du kan kjøpe på et fisketorg', 'Breiflabb'],
  ['Nevn det samiske navnet på et sted i Norge', 'Čáhcesuolu (Vadsø)'],
  ['Nevn et sted i nord som ble preget av andre verdenskrig', 'Bjørnevatn'],
  ['Nevn noe man kan fordrive tiden med om bord', 'Shuffleboard'],
  ['Nevn et yrke på sjøen', 'Donkeymann'],
  ['Nevn en vare som er fraktet med båt langs kysten', 'Tran'],
  ['Nevn et pattedyr du kan se fra skipsdekket', 'Nise'],
  ['Nevn noe du finner på dekket av et skip', 'Klyss'],
  ['Nevn et sted på Helgelandskysten', 'Selvær'],
  ['Nevn en by eller et tettsted i Troms', 'Hamnvik'],
  ['Nevn en plante som vokser ved sjøen', 'Østersurt'],
  ['Nevn en tang- eller tareart', 'Grisetang'],
  ['Nevn noe godt å spise fra Nord-Norge', 'Møsbrømlefse'],
  ['Nevn et sted i Bergen', 'Skuteviken'],
  ['Nevn noe å se i Trondheim', 'Ringve'],
  ['Nevn noe du forbinder med Ålesund', 'Jugendstilsenteret'],
  ['Nevn noe du forbinder med Tromsø', 'Ølhallen'],
  ['Nevn noe du forbinder med Finnmark', 'Pomorhandelen'],
  ['Nevn noe du forbinder med Vardø', 'Globus-radaren'],
  ['Nevn noe du forbinder med Vadsø', 'Luftskipsmasta'],
  ['Nevn noe du forbinder med Kirkenes', 'Andersgrotta'],
  ['Nevn et vesen fra folketro eller sagn om havet', 'Marmæle'],
  ['Nevn noe du finner i et fiskevær', 'Egnebu'],
  ['Nevn en lyd du kan høre på kysten', 'Tåkelur'],
  ['Nevn noe som flyter', 'Pimpstein'],
  ['Nevn noe som kan gå galt på en båttur', 'Motorhavari'],
  ['Nevn en øygruppe i Norge', 'Fleinvær'],
  ['Nevn noe du tar med som niste på båttur', 'Tørrfisk'],
  ['Nevn en naturattraksjon på kysten nord for Trondheim', 'Finnkirka'],
  ['Nevn noe som er laget av fisk', 'Fiskelim'],
  ['Nevn et land som har kjøpt norsk fisk', 'Brasil'],
  ['Nevn noe man kan navigere med', 'Jakobsstav'],
  ['Nevn et godt navn på en fiskebåt', 'Havsula'],
  ['Nevn noe du gjør når det er meldt storm', 'Dobler fortøyningene'],
  ['Nevn en unnskyldning for ikke å bli med på sjøen', 'Jeg har ikke sjøbein'],
  ['Nevn et ord for dårlig vær', 'Ruskevær'],
  ['Nevn noe blått på kysten', 'Blåtimen'],
  ['Nevn noe rødt på kysten', 'Babord lanterne'],
  ['Nevn noe en måke gjerne stjeler', 'Softis'],
  ['Nevn noe som ligger på havbunnen', 'Manganknoller'],
  ['Nevn noe man kan se fra dekk om natta', 'Morild']
];

// Samme fem spørsmål for alle på samme dato. Hele banken brukes før noe gjentas.
export function daily(date) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const rounds = Math.floor(BANK.length / 5), round = Math.floor(day / rounds);
  let s = Math.imul(round, 2654435761) >>> 0;
  const rnd = () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
  const ix = BANK.map((_, i) => i);
  for (let i = ix.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ix[i], ix[j]] = [ix[j], ix[i]]; }
  const at = day % rounds * 5;
  return ix.slice(at, at + 5).map(i => ({ q: BANK[i][0], gold: BANK[i][1] }));
}
