import { AngleUnit } from '../types';

type TokenType = 'number' | 'operator' | 'function' | 'constant' | 'lparen' | 'rparen' | 'postfix';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
]);

const CONSTANTS: Record<string, number> = {
  'π': Math.PI,
  pi: Math.PI,
  e: Math.E,
};

function factorial(n: number): number {
  if (!Number.isFinite(n)) return NaN;
  if (n < 0) return NaN;
  if (n > 170) return Infinity;
  if (Math.floor(n) !== n) {
    // Lanczos approximation for Gamma(n + 1)
    return gamma(n + 1);
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

function gamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  }
  let x = p[0];
  const zm = z - 1;
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (zm + i);
  }
  const t = zm + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, zm + 0.5) * Math.exp(-t) * x;
}

export function normalizeExpression(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, '');
}

function tokenize(input: string): Token[] {
  const expr = normalizeExpression(input);
  const rawTokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Numbers (including scientific notation like 1.5e-4 or 2E+8)
    if (/\d/.test(ch) || (ch === '.' && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      let numStr = '';
      let hasDot = false;
      while (i < expr.length && (/\d/.test(expr[i]) || (expr[i] === '.' && !hasDot))) {
        if (expr[i] === '.') hasDot = true;
        numStr += expr[i];
        i++;
      }
      // Scientific notation exponent
      if (
        i < expr.length &&
        (expr[i] === 'e' || expr[i] === 'E') &&
        ((i + 1 < expr.length && /\d/.test(expr[i + 1])) ||
          (i + 2 < expr.length && (expr[i + 1] === '+' || expr[i + 1] === '-') && /\d/.test(expr[i + 2])))
      ) {
        numStr += expr[i++];
        if (expr[i] === '+' || expr[i] === '-') {
          numStr += expr[i++];
        }
        while (i < expr.length && /\d/.test(expr[i])) {
          numStr += expr[i++];
        }
      }
      rawTokens.push({ type: 'number', value: numStr });
      continue;
    }

    if (ch === 'π') {
      rawTokens.push({ type: 'constant', value: 'π' });
      i++;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let word = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        word += expr[i];
        i++;
      }
      const lower = word.toLowerCase();
      if (FUNCTIONS.has(lower)) {
        rawTokens.push({ type: 'function', value: lower });
      } else if (lower === 'pi' || lower === 'e') {
        rawTokens.push({ type: 'constant', value: lower });
      } else if (lower === 'mod') {
        rawTokens.push({ type: 'operator', value: 'mod' });
      } else {
        throw new Error(`Unknown token: ${word}`);
      }
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      rawTokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }

    if (ch === '!' || ch === '%') {
      rawTokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      rawTokens.push({ type: 'operator', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  // Insert implicit multiplication (e.g. 2(3), (2)(3), 3π, 2sin(30), π(2))
  const tokens: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];

    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'constant' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix';
      const currStartsValue =
        curr.type === 'number' ||
        curr.type === 'constant' ||
        curr.type === 'lparen' ||
        curr.type === 'function';

      if (prevEndsValue && currStartsValue) {
        tokens.push({ type: 'operator', value: '*' });
      }
    }

    // Handle unary plus / minus
    if (
      curr.type === 'operator' &&
      (curr.value === '-' || curr.value === '+') &&
      (!prev || prev.type === 'operator' || prev.type === 'lparen' || prev.type === 'function')
    ) {
      if (curr.value === '-') {
        tokens.push({ type: 'operator', value: 'u-' });
      }
      // Unary '+' is a no-op
      continue;
    }

    tokens.push(curr);
  }

  return tokens;
}

const PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  mod: 2,
  'u-': 3,
  '^': 4,
};

const RIGHT_ASSOC = new Set(['^', 'u-']);

export function evaluateExpression(raw: string, angleUnit: AngleUnit = 'DEG'): number {
  const cleaned = raw.trim();
  if (!cleaned) {
    throw new Error('Empty expression');
  }

  const tokens = tokenize(cleaned);
  if (tokens.length === 0) {
    throw new Error('Empty expression');
  }

  // Balance any trailing open parentheses for live evaluation convenience
  let openCount = 0;
  for (const t of tokens) {
    if (t.type === 'lparen') openCount++;
    if (t.type === 'rparen') openCount--;
  }
  if (openCount < 0) {
    throw new Error('Mismatched parentheses');
  }
  for (let i = 0; i < openCount; i++) {
    tokens.push({ type: 'rparen', value: ')' });
  }

  // Shunting-yard to RPN
  const output: Token[] = [];
  const ops: Token[] = [];

  for (const token of tokens) {
    if (token.type === 'number' || token.type === 'constant') {
      output.push(token);
    } else if (token.type === 'function') {
      ops.push(token);
    } else if (token.type === 'postfix') {
      output.push(token);
    } else if (token.type === 'operator') {
      while (ops.length > 0) {
        const top = ops[ops.length - 1];
        if (top.type === 'function') {
          output.push(ops.pop()!);
        } else if (
          top.type === 'operator' &&
          (PRECEDENCE[top.value] > PRECEDENCE[token.value] ||
            (PRECEDENCE[top.value] === PRECEDENCE[token.value] && !RIGHT_ASSOC.has(token.value)))
        ) {
          output.push(ops.pop()!);
        } else {
          break;
        }
      }
      ops.push(token);
    } else if (token.type === 'lparen') {
      ops.push(token);
    } else if (token.type === 'rparen') {
      while (ops.length > 0 && ops[ops.length - 1].type !== 'lparen') {
        output.push(ops.pop()!);
      }
      if (ops.length === 0) {
        throw new Error('Mismatched parentheses');
      }
      ops.pop(); // discard '('
      if (ops.length > 0 && ops[ops.length - 1].type === 'function') {
        output.push(ops.pop()!);
      }
    }
  }

  while (ops.length > 0) {
    const top = ops.pop()!;
    if (top.type === 'lparen' || top.type === 'rparen') {
      throw new Error('Mismatched parentheses');
    }
    output.push(top);
  }

  // Evaluate RPN
  const stack: number[] = [];
  const toRad = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleUnit === 'DEG' ? (v * 180) / Math.PI : v);

  for (const token of output) {
    if (token.type === 'number') {
      stack.push(Number(token.value));
    } else if (token.type === 'constant') {
      stack.push(CONSTANTS[token.value]);
    } else if (token.type === 'postfix') {
      const a = stack.pop();
      if (a === undefined) throw new Error('Invalid syntax');
      if (token.value === '!') {
        const res = factorial(a);
        if (!Number.isFinite(res)) throw new Error('Domain error');
        stack.push(res);
      } else if (token.value === '%') {
        stack.push(a / 100);
      }
    } else if (token.type === 'function') {
      const a = stack.pop();
      if (a === undefined) throw new Error('Invalid syntax');
      let res = NaN;
      switch (token.value) {
        case 'sin':
          res = Math.sin(toRad(a));
          break;
        case 'cos':
          res = Math.cos(toRad(a));
          break;
        case 'tan': {
          const rad = toRad(a);
          if (Math.abs(Math.cos(rad)) < 1e-15) throw new Error('Undefined');
          res = Math.tan(rad);
          break;
        }
        case 'asin':
          res = fromRad(Math.asin(a));
          break;
        case 'acos':
          res = fromRad(Math.acos(a));
          break;
        case 'atan':
          res = fromRad(Math.atan(a));
          break;
        case 'sinh':
          res = Math.sinh(a);
          break;
        case 'cosh':
          res = Math.cosh(a);
          break;
        case 'tanh':
          res = Math.tanh(a);
          break;
        case 'log':
          if (a <= 0) throw new Error('Domain error');
          res = Math.log10(a);
          break;
        case 'ln':
          if (a <= 0) throw new Error('Domain error');
          res = Math.log(a);
          break;
        case 'sqrt':
          if (a < 0) throw new Error('Domain error');
          res = Math.sqrt(a);
          break;
        case 'cbrt':
          res = Math.cbrt(a);
          break;
        case 'abs':
          res = Math.abs(a);
          break;
        case 'exp':
          res = Math.exp(a);
          break;
      }
      if (!Number.isFinite(res)) throw new Error('Math error');
      stack.push(res);
    } else if (token.type === 'operator') {
      if (token.value === 'u-') {
        const a = stack.pop();
        if (a === undefined) throw new Error('Invalid syntax');
        stack.push(-a);
      } else {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error('Invalid syntax');
        let res = NaN;
        switch (token.value) {
          case '+':
            res = a + b;
            break;
          case '-':
            res = a - b;
            break;
          case '*':
            res = a * b;
            break;
          case '/':
            if (b === 0) throw new Error('Cannot divide by zero');
            res = a / b;
            break;
          case 'mod':
            if (b === 0) throw new Error('Cannot divide by zero');
            res = a % b;
            break;
          case '^':
            res = Math.pow(a, b);
            break;
        }
        if (!Number.isFinite(res)) throw new Error('Overflow');
        stack.push(res);
      }
    }
  }

  if (stack.length !== 1) {
    throw new Error('Invalid syntax');
  }

  const finalValue = stack[0];
  if (Math.abs(finalValue) < 1e-14) return 0;
  // Clean floating point noise (e.g. 0.1 + 0.2 -> 0.3, sin(30°) -> 0.5)
  return Number(finalValue.toPrecision(12));
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const precisionCleaned = Number(value.toPrecision(12));
  const str = String(precisionCleaned);
  if (str.includes('e')) return str;

  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function tryEvaluatePreview(expression: string, angleUnit: AngleUnit): string | null {
  const trimmed = expression.trim();
  if (!trimmed) return null;
  // Skip preview if it's just a plain standalone number
  if (/^-?\d*\.?\d+$/.test(trimmed)) return null;
  // Skip if ends with an operator
  if (/[+\-×÷*/^(]$/.test(trimmed)) return null;
  try {
    const val = evaluateExpression(trimmed, angleUnit);
    return formatNumber(val);
  } catch {
    return null;
  }
}

export function prettyFormatInput(expr: string): string {
  return expr.replace(/\*/g, '×').replace(/\//g, '÷');
}
