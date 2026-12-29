export type UnitCategory = 'length' | 'mass' | 'temperature' | 'volume' | 'data' | 'speed';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (value: number) => number;
  fromBase: (value: number) => number;
}

export interface CategoryDefinition {
  id: UnitCategory;
  label: string;
  baseSymbol: string;
  units: UnitDefinition[];
  commonPairs: Array<[string, string]>;
}

const linear = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (v: number) => v / factor,
});

export const UNIT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'length',
    label: 'Length',
    baseSymbol: 'm',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', ...linear(0.01) },
      { id: 'm', label: 'Meter', symbol: 'm', ...linear(1) },
      { id: 'km', label: 'Kilometer', symbol: 'km', ...linear(1000) },
      { id: 'in', label: 'Inch', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', label: 'Foot', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', label: 'Yard', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', label: 'Mile', symbol: 'mi', ...linear(1609.344) },
      { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', ...linear(1852) },
    ],
    commonPairs: [
      ['km', 'mi'],
      ['m', 'ft'],
      ['cm', 'in'],
      ['mi', 'km'],
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    baseSymbol: 'kg',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', ...linear(0.000001) },
      { id: 'g', label: 'Gram', symbol: 'g', ...linear(0.001) },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', ...linear(1) },
      { id: 't', label: 'Metric Ton', symbol: 't', ...linear(1000) },
      { id: 'oz', label: 'Ounce', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', label: 'Pound', symbol: 'lb', ...linear(0.45359237) },
      { id: 'st', label: 'Stone', symbol: 'st', ...linear(6.35029318) },
    ],
    commonPairs: [
      ['kg', 'lb'],
      ['g', 'oz'],
      ['lb', 'kg'],
      ['t', 'lb'],
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    baseSymbol: '°C',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (v) => v,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
    ],
    commonPairs: [
      ['c', 'f'],
      ['f', 'c'],
      ['c', 'k'],
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    baseSymbol: 'L',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', ...linear(0.001) },
      { id: 'l', label: 'Liter', symbol: 'L', ...linear(1) },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', ...linear(1000) },
      { id: 'tsp', label: 'Teaspoon (US)', symbol: 'tsp', ...linear(0.00492892159375) },
      { id: 'tbsp', label: 'Tablespoon (US)', symbol: 'tbsp', ...linear(0.01478676478125) },
      { id: 'floz', label: 'Fluid Ounce (US)', symbol: 'fl oz', ...linear(0.0295735295625) },
      { id: 'cup', label: 'Cup (US)', symbol: 'cup', ...linear(0.2365882365) },
      { id: 'pt', label: 'Pint (US)', symbol: 'pt', ...linear(0.473176473) },
      { id: 'gal', label: 'Gallon (US)', symbol: 'gal', ...linear(3.785411784) },
    ],
    commonPairs: [
      ['l', 'gal'],
      ['ml', 'floz'],
      ['cup', 'ml'],
      ['gal', 'l'],
    ],
  },
  {
    id: 'data',
    label: 'Data',
    baseSymbol: 'B',
    units: [
      { id: 'b', label: 'Byte', symbol: 'B', ...linear(1) },
      { id: 'kb', label: 'Kilobyte (1000)', symbol: 'KB', ...linear(1e3) },
      { id: 'mb', label: 'Megabyte (1000)', symbol: 'MB', ...linear(1e6) },
      { id: 'gb', label: 'Gigabyte (1000)', symbol: 'GB', ...linear(1e9) },
      { id: 'tb', label: 'Terabyte (1000)', symbol: 'TB', ...linear(1e12) },
      { id: 'kib', label: 'Kibibyte (1024)', symbol: 'KiB', ...linear(1024) },
      { id: 'mib', label: 'Mebibyte (1024)', symbol: 'MiB', ...linear(1024 ** 2) },
      { id: 'gib', label: 'Gibibyte (1024)', symbol: 'GiB', ...linear(1024 ** 3) },
      { id: 'tib', label: 'Tebibyte (1024)', symbol: 'TiB', ...linear(1024 ** 4) },
    ],
    commonPairs: [
      ['gb', 'mb'],
      ['gb', 'gib'],
      ['tb', 'gb'],
      ['mb', 'kb'],
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    baseSymbol: 'm/s',
    units: [
      { id: 'mps', label: 'Meters / Second', symbol: 'm/s', ...linear(1) },
      { id: 'kph', label: 'Kilometers / Hour', symbol: 'km/h', ...linear(1 / 3.6) },
      { id: 'mph', label: 'Miles / Hour', symbol: 'mph', ...linear(0.44704) },
      { id: 'kn', label: 'Knot', symbol: 'kn', ...linear(0.514444) },
      { id: 'fps', label: 'Feet / Second', symbol: 'ft/s', ...linear(0.3048) },
    ],
    commonPairs: [
      ['kph', 'mph'],
      ['mph', 'kph'],
      ['mps', 'kph'],
      ['kn', 'kph'],
    ],
  },
];

export function convertUnit(
  value: number,
  fromUnit: UnitDefinition,
  toUnit: UnitDefinition
): number {
  const base = fromUnit.toBase(value);
  return toUnit.fromBase(base);
}

export function formatConvertedValue(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 1e-12) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e10 || (abs > 0 && abs < 1e-5)) {
    return value.toExponential(5).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(value.toPrecision(8));
  const [intPart, decPart] = String(rounded).split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}
