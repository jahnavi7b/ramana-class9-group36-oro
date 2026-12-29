export type CalculatorMode = 'standard' | 'scientific' | 'converter' | 'finance';

export type AngleUnit = 'DEG' | 'RAD';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
  note?: string;
  mode: 'standard' | 'scientific';
}
