import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fr from '@/i18n/locales/fr';
import pl from '@/i18n/locales/pl';
import pt from '@/i18n/locales/pt';
import { localizeNumberText, toDisplayInput, toInputValue } from '@/i18n/numbers';
import { foldDiacritics, setFinderLocale } from '@/lib/finder-locale';
import { buildFinderLocale } from '@/lib/finder-locale-build';
import { parseConversionQuery } from '@/lib/conversion-query-parser';
import { buildFinderItems, filterFinderItems, normalizeFinderInput, orderFinderCategories, sortFinderItems } from '@/lib/finder-suggestions';

// The finder with a language chosen (finder-locale.ts): its words on top of English, the chosen
// language winning a clash, the decimal comma, its connectors and stop words (Polish, then French).
// English is checked again after the language is cleared, so nothing leaks into English pages.

const read = (query: string) => {
  const parsed = parseConversionQuery(query);
  if (!parsed.ok) return 'fail';
  if (parsed.kind === 'category') return `category ${parsed.category}`;
  if (parsed.kind !== 'unit') return parsed.kind;
  return `${parsed.value} ${parsed.fromUnit} -> ${parsed.toUnit} [${parsed.category}]`;
};

const firstRow = (query: string) => {
  const items = buildFinderItems();
  const normalized = normalizeFinderInput(query);
  const filtered = filterFinderItems(items, normalized);
  return sortFinderItems(filtered, orderFinderCategories(filtered), normalized)[0]?.value ?? null;
};

describe('the finder in Polish', () => {
  beforeEach(() => setFinderLocale(buildFinderLocale(pl)));
  afterEach(() => setFinderLocale(null));

  it.each([
    ['5 kg na funty', '5 kg -> lb [Mass]'],
    ['5 kilogramów na funty', '5 kg -> lb [Mass]'],
    ['5 kilogramow na funty', '5 kg -> lb [Mass]'],
    ['ile to 5 kg w funtach', '5 kg -> lb [Mass]'],
    ['5 kg do lb', '5 kg -> lb [Mass]'],
    ['z kg na lb', '1 kg -> lb [Mass]'],
    ['przelicz 10 cali na cm', '10 in -> cm [Length]'],
    ['100 kilometrów na godzinę na mile na godzinę', '100 km/h -> mph [Speed]'],
    ['7 litrów na 100 km na mpg', '7 L/100km -> MPG (US) [Fuel Economy]'],
    ['30 mil na galon na l/100 km', '30 MPG (US) -> L/100km [Fuel Economy]'],
    ['20 stopni celsjusza na fahrenheita', '20 °C -> °F [Temperature]'],
    ['150 KM na kW', '150 PS -> kW [Power]'],
    ['150 km na mile', '150 km -> mi [Length]'],
    ['100 złotych w euro', '100 PLN -> EUR [Currency]'],
    ['100 dolarów na złote', '100 USD -> PLN [Currency]'],
    ['3 dni na godziny', '3 d -> h [Time]'],
    ['5 kalorii na kJ', '5 kcal -> kJ [Energy]'],
    ['5 niutonometrów na funtostopy', '5 N·m -> lbf·ft [Torque]'],
    ['1 godz 32 min', '1.5333333333333334 h -> s [Time]'],
    ['długość', 'category Length'],
    ['waga', 'category Mass'],
    ['mikro na nano', '1 µ -> n [SI Prefixes]'],
    // English keeps working on a Polish page.
    ['5 kg to lb', '5 kg -> lb [Mass]'],
    ['5 kg in lb', '5 kg -> lb [Mass]'],
  ])('reads %s', (query, expected) => {
    expect(read(query)).toBe(expected);
  });

  it('reads a decimal comma and space-grouped thousands', () => {
    expect(read('1,5 kg na lb')).toBe('1.5 kg -> lb [Mass]');
    expect(read('1 000 kg na t')).toBe('1000 kg -> t [Mass]');
    expect(read('1 000 000 B na MB')).toBe('1000000 B -> MB [Data Storage]');
  });

  it('gives the chosen language a clash, and the English reading by context', () => {
    // "cal" is the Polish inch; the small calorie still comes with an energy unit on the other side.
    expect(read('5 cal na cm')).toBe('5 in -> cm [Length]');
    expect(read('5 cal na J')).toBe('5 cal -> J [Energy]');
    // A connector alone after a value is the unit it spells: "100 w" is watts, "5 na" nanoamperes.
    expect(read('100 w')).toBe('100 W -> hp [Power]');
    expect(read('5 na')).toBe('5 nA -> µA [Electric Current]');
  });

  it('puts the parsed pair first in the dropdown', () => {
    expect(firstRow('5 kilogramów na funty')).toBe('Mass:kg:lb');
    expect(firstRow('100 złotych w euro')).toBe('Currency:PLN:EUR');
    expect(firstRow('100 watów na konie mechaniczne')).toBe('Power:W:PS');
    expect(firstRow('10 psi na bary')).toBe('Pressure:psi:bar');
  });
});

describe('the finder in French', () => {
  beforeEach(() => setFinderLocale(buildFinderLocale(fr)));
  afterEach(() => setFinderLocale(null));

  it.each([
    ['5 kg en lb', '5 kg -> lb [Mass]'],
    ['5 kilogrammes en livres', '5 kg -> lb [Mass]'],
    ['convertir 10 pouces en cm', '10 in -> cm [Length]'],
    ['de kg en lb', '1 kg -> lb [Mass]'],
    ['5 kg à g', '5 kg -> g [Mass]'],
    ['100 kilomètres par heure en miles par heure', '100 km/h -> mph [Speed]'],
    ['7 litres aux 100 km en mpg', '7 L/100km -> MPG (US) [Fuel Economy]'],
    ['30 miles par gallon en l/100 km', '30 MPG (US) -> L/100km [Fuel Economy]'],
    ['20 degrés celsius en fahrenheit', '20 °C -> °F [Temperature]'],
    ['150 chevaux en kW', '150 PS -> kW [Power]'],
    ['100 livres sterling en euros', '100 GBP -> EUR [Currency]'],
    ['100 dollars américains en euros', '100 USD -> EUR [Currency]'],
    ['3 jours en heures', '3 d -> h [Time]'],
    ['5 calories en kJ', '5 kcal -> kJ [Energy]'],
    ['5 petites calories en J', '5 cal -> J [Energy]'],
    ['5 newtons-mètres en livres-force pieds', '5 N·m -> lbf·ft [Torque]'],
    ['5 nœuds en km/h', '5 kn -> km/h [Speed]'],
    ['5 noeuds en km/h', '5 kn -> km/h [Speed]'],
    ['combien vaut 1 litre en gallons', '1 L -> gal [Volume]'],
    ['5 pieds 3 pouces', '5.25 ft -> m [Length]'],
    ['longueur', 'category Length'],
    ['masse volumique', 'category Density'],
    // English keeps working on a French page.
    ['5 kg to lb', '5 kg -> lb [Mass]'],
  ])('reads %s', (query, expected) => {
    expect(read(query)).toBe(expected);
  });

  it('reads the French horsepower symbol ch, a decimal comma and space-grouped thousands', () => {
    expect(read('150 ch en kW')).toBe('150 PS -> kW [Power]');
    expect(read('1,5 kg en lb')).toBe('1.5 kg -> lb [Mass]');
    expect(read('1 000 kg en t')).toBe('1000 kg -> t [Mass]');
  });

  it('puts the parsed pair first in the dropdown', () => {
    expect(firstRow('5 kilogrammes en livres')).toBe('Mass:kg:lb');
    expect(firstRow('100 livres sterling en euros')).toBe('Currency:GBP:EUR');
    expect(firstRow('100 watts en chevaux')).toBe('Power:W:PS');
  });
});

describe('the finder in Portuguese', () => {
  beforeEach(() => setFinderLocale(buildFinderLocale(pt)));
  afterEach(() => setFinderLocale(null));

  it.each([
    ['5 kg para lb', '5 kg -> lb [Mass]'],
    ['5 kg em lb', '5 kg -> lb [Mass]'],
    ['5 quilos para libras', '5 kg -> lb [Mass]'],
    ['converter 10 polegadas para cm', '10 in -> cm [Length]'],
    ['quanto é 5 pés em metros', '5 ft -> m [Length]'],
    ['de kg para lb', '1 kg -> lb [Mass]'],
    ['30 milhas por galão para km/l', '30 MPG (US) -> km/L [Fuel Economy]'],
    ['5 graus Celsius para Fahrenheit', '5 °C -> °F [Temperature]'],
    ['100 cv para kW', '100 PS -> kW [Power]'],
    ['5 calorias para kJ', '5 kcal -> kJ [Energy]'],
    ['1 aceleração da gravidade para m/s²', '1 g₀ -> m/s² [Acceleration]'],
    ['5 libras esterlinas para reais', '5 GBP -> BRL [Currency]'],
    ['2 xícaras para ml', '2 cup -> mL [Volume]'],
    ['3 anos para dias', '3 a -> d [Time]'],
    ['5 pés 7 polegadas', '5.583333333333333 ft -> m [Length]'],
    ['comprimento', 'category Length'],
    ['5 kg to lb', '5 kg -> lb [Mass]'],
  ])('reads %s', (query, expected) => {
    expect(read(query)).toBe(expected);
  });

  it('reads a decimal comma and space-grouped thousands', () => {
    expect(read('1,5 m para pés')).toBe('1.5 m -> ft [Length]');
    expect(read('1 234,5 g para kg')).toBe('1234.5 g -> kg [Mass]');
  });
});

describe('the finder after the language is cleared', () => {
  it('reads English as before', () => {
    setFinderLocale(buildFinderLocale(pl));
    setFinderLocale(null);
    expect(read('1 cal to J')).toBe('1 cal -> J [Energy]');
    expect(read('5 kg na funty')).toBe('fail');
  });
});

describe('numbers in Polish', () => {
  it('rewrites English-formatted numbers, grouping from 5 digits', () => {
    expect(localizeNumberText('1,234.5 m', 'pl')).toBe('1234,5 m');
    expect(localizeNumberText('12,345.6 m', 'pl')).toBe('12 345,6 m');
    expect(localizeNumberText('≈ 0.4536 kg', 'pl')).toBe('≈ 0,4536 kg');
    expect(localizeNumberText('1.23E+5', 'pl')).toBe('1,23E+5');
    expect(localizeNumberText('12,345.6 m', 'en')).toBe('12,345.6 m');
  });

  it('shows a comma in number fields and stores a dot', () => {
    expect(toDisplayInput('1.5', 'pl')).toBe('1,5');
    expect(toInputValue('1,5', 'pl')).toBe('1.5');
  });
});

describe('numbers in French', () => {
  it('groups from 4 digits with a narrow no-break space', () => {
    expect(localizeNumberText('1,234.5 m', 'fr')).toBe('1\u202f234,5 m');
    expect(localizeNumberText('12,345.6 m', 'fr')).toBe('12\u202f345,6 m');
    expect(localizeNumberText('≈ 0.4536 kg', 'fr')).toBe('≈ 0,4536 kg');
    expect(toDisplayInput('1.5', 'fr')).toBe('1,5');
    expect(toInputValue('1,5', 'fr')).toBe('1.5');
  });
});

describe('foldDiacritics', () => {
  it('drops accents of any language, and the ł', () => {
    expect(foldDiacritics('funtów')).toBe('funtow');
    expect(foldDiacritics('złoty')).toBe('zloty');
    expect(foldDiacritics('mètre')).toBe('metre');
    expect(foldDiacritics('año')).toBe('ano');
  });
});
