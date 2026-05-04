// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// The LL(1) grammar for the Calculator expression language:
//
//    assignment          = identifier "=" expression
//                        | expression
//
//    expression          = ternary
//
//    ternary             = conjunction ternaryTail
//    ternaryTail         = "?" expression ":" expression
//                        | ε
//
//    conjunction         = intersection conjunctionTail
//    conjunctionTail     = "|" intersection conjunctionTail
//                        | ε
//
//    intersection        = equality intersectionTail
//    intersectionTail    = "&" equality intersectionTail
//                        | ε
//
//    equality            = relation equalityTail
//    equalityTail        = equalityOp relation equalityTail
//                        | ε
//
//    relation            = addition relationTail
//    relationTail        = relationOp addition relationTail
//                        | ε
//
//    addition            = multiplication additionTail
//    additionTail        = additionOp multiplication additionTail
//                        | ε
//
//    multiplication      = exponential multiplicationTail
//    multiplicationTail  = multiplicationOp exponential multiplicationTail
//                        | ε
//
//    exponential         = inversion exponentialTail
//    exponentialTail     = "**" exponential
//                        | ε
//
//    inversion           = inversionOp inversion
//                        | primary
//
//    primary             = identifier primaryTail
//                        | grouping
//                        | literal
//    primaryTail         = "(" argument_list ")"
//                        | "(" ")"
//                        | ε
//
//    grouping            = "(" expression ")"
//
//    argument_list       = expression argumentTail
//    argumentTail        = "," expression argumentTail
//                        | ε
//
//    equalityOp          = "==" | "!="
//    relationOp          = "<" | ">" | "<=" | ">="
//    additionOp          = "+" | "-"
//    multiplicationOp    = "*" | "/"
//    inversionOp         = "!" | "-"

const symbolRegex = /[A-Za-z]\w*/;
const numberRegex = /\d+\.\d+|\d+/;

export class Calculator {
  constructor(document) {
    this.document = document;
    this.variables = new Map();
  }

  format(tokens) {
    const x = this.assignment(tokens);
    const f = this.next(tokens, /#.*/);

    if (f) {
      let m;
      if ((m = f.match(/#f(\d+)/))) {
        return x.toFixed(m[1]);
      }
      if ((m = f.match(/#p(\d+)/))) {
        return x.toPrecision(m[1]);
      }
      if ((m = f.match(/#e(\d+)/))) {
        return x.toExponential(m[1]);
      }
    }
    return x.toString();
  }

  assignment(tokens) {
    if (tokens[1] === "=") {
      const k = this.identifier(tokens);
      const _ = this.next(tokens, /=/);
      const v = this.expression(tokens);

      if (k && v) {
        this.variables.set(k, v);
      } else {
        throw new Error("Invalid assignment");
      }
      return v;
    }
    return this.expression(tokens);
  }

  identifier(tokens) {
    return this.next(tokens, symbolRegex);
  }

  expression(tokens) {
    return this.ternary(tokens);
  }

  ternary(tokens) {
    const x = this.disjunction(tokens);
    if (this.next(tokens, /\?/)) {
      const y = this.expression(tokens);
      if (this.next(tokens, /:/)) {
        const z = this.expression(tokens);
        return x ? y : z;
      }
      throw new Error("Ternary has '?' but no ':'");
    }
    return x;
  }

  disjunction(tokens) {
    return this.tail(tokens, /\|/, this.exclusion.bind(this));
  }

  exclusion(tokens) {
    return this.tail(tokens, /\^/, this.conjunction.bind(this));
  }

  conjunction(tokens) {
    return this.tail(tokens, /&/, this.equality.bind(this));
  }

  equality(tokens) {
    return this.tail(tokens, /==|!=/, this.relation.bind(this));
  }

  relation(tokens) {
    return this.tail(tokens, /<=|>=|<|>/, this.addition.bind(this));
  }

  addition(tokens) {
    return this.tail(tokens, /\+|-/, this.multiplication.bind(this));
  }

  multiplication(tokens) {
    return this.tail(tokens, /\*|\//, this.exponential.bind(this));
  }

  exponential(tokens) {
    return this.tail(tokens, /\*\*/, this.inversion.bind(this));
  }

  arguments(tokens) {
    return this.tail(tokens, /,/, this.expression.bind(this));
  }

  inversion(tokens) {
    const o = this.next(tokens, /!|-/);
    return o ? this.unop(o, this.inversion(tokens)) : this.primary(tokens);
  }

  primary(tokens) {
    const next = tokens[0];

    switch (true) {
      case next === undefined:
        throw new Error("Unexpected end of expression");

      case next === "(":
        return this.parentheses(tokens, this.expression.bind(this));

      case symbolRegex.test(next):
        return this.symbol(tokens, tokens.shift());

      case numberRegex.test(next):
        return parseFloat(tokens.shift());

      default:
        throw new Error(`Unexpected token ${next}`);
    }
  }

  symbol(tokens, name) {
    const a = this.parentheses(tokens, this.arguments.bind(this));

    switch (true) {
      case a !== undefined:
        return this.func(name, a);

      case name === "pi":
        return Math.PI;

      case name === "e":
        return Math.E;

      case this.variables.has(name):
        return this.variables.get(name);

      default:
        throw new Error(`Unknown symbol ${name}`);
    }
  }

  parentheses(tokens, enclosed) {
    if (this.next(tokens, /\(/)) {
      const x = enclosed(tokens);
      if (this.next(tokens, /\)/)) {
        return x;
      }
      throw new Error(`Unbalanced parentheses`);
    }
    return undefined;
  }

  tail(tokens, regex, map) {
    let x = map(tokens);
    let o = this.next(tokens, regex);
    while (o) {
      x = this.biop(o, x, map(tokens));
      o = this.next(tokens, regex);
    }
    return x;
  }

  biop(o, x, y) {
    switch (o) {
      case "|":
        return x | y;
      case "^":
        return x ^ y;
      case "&":
        return x & y;
      case "==":
        return x == y ? 1 : 0;
      case "!=":
        return x != y ? 1 : 0;
      case "<=":
        return x <= y ? 1 : 0;
      case ">=":
        return x >= y ? 1 : 0;
      case "<":
        return x < y ? 1 : 0;
      case ">":
        return x > y ? 1 : 0;
      case "+":
        return x + y;
      case "-":
        return x - y;
      case "*":
        return x * y;
      case "/":
        return x / y;
      case "**":
        return x ** y;
      case ",":
        return [].concat(x, y);
    }
  }

  unop(o, x) {
    switch (o) {
      case "-":
        return -x;
      case "!":
        return x ? 0 : 1;
    }
  }

  func(n, a) {
    const g = a.length ?? 1;
    const eq = (w) => {
      if (!(g == w)) {
        throw new Error(`Function ${n} wants =${w} arguments but got ${g}`);
      }
    };
    const gt = (w) => {
      if (!(g > w)) {
        throw new Error(`Function ${n} wants >${w} arguments but got ${g}`);
      }
    };

    switch (n) {
      case "abs":
        return eq(1) ?? Math.abs(a);
      case "acos":
        return eq(1) ?? Math.acos(a);
      case "acosh":
        return eq(1) ?? Math.acosh(a);
      case "asin":
        return eq(1) ?? Math.asin(a);
      case "asinh":
        return eq(1) ?? Math.asinh(a);
      case "atan":
        return eq(1) ?? Math.atan(a);
      case "atan2":
        return eq(2) ?? Math.atan2(a[0], a[1]);
      case "atanh":
        return eq(1) ?? Math.atanh(a);
      case "cbrt":
        return eq(1) ?? Math.cbrt(a);
      case "ceil":
        return eq(1) ?? Math.ceil(a);
      case "clamp":
        return eq(3) ?? Math.min(Math.max(a[0], a[1]), a[2]);
      case "cos":
        return eq(1) ?? Math.cos(a);
      case "cosh":
        return eq(1) ?? Math.cosh(a);
      case "exp":
        return eq(1) ?? Math.exp(a);
      case "floor":
        return eq(1) ?? Math.floor(a);
      case "hypot":
        return eq(2) ?? Math.hypot(a[0], a[1]);
      case "log":
        return eq(1) ?? Math.log(a);
      case "log2":
        return eq(1) ?? Math.log2(a);
      case "log10":
        return eq(1) ?? Math.log10(a);
      case "max":
        return gt(1) ?? Math.max(...a);
      case "min":
        return gt(1) ?? Math.min(...a);
      case "pow":
        return eq(2) ?? Math.pow(a[0], a[1]);
      case "round":
        return eq(1) ?? Math.round(a);
      case "sign":
        return eq(1) ?? Math.sign(a);
      case "sin":
        return eq(1) ?? Math.sin(a);
      case "sinh":
        return eq(1) ?? Math.sinh(a);
      case "sqrt":
        return eq(1) ?? Math.sqrt(a);
      case "tan":
        return eq(1) ?? Math.tan(a);
      case "tanh":
        return eq(1) ?? Math.tanh(a);
      case "trunc":
        return eq(1) ?? Math.trunc(a);
      default:
        throw new Error(`Unknown function ${n}`);
    }
  }

  next(tokens, regex) {
    if (tokens[0] && regex.test(tokens[0])) {
      return tokens.shift();
    }
    return undefined;
  }

  eval(expression) {
    const regex =
      /\d+\.\d+|\d+|\w+|==|!=|<=|>=|\*\*|[=?:|^&<>+\-*/!(),]|#.\d+/g;
    const tokens = [...expression.matchAll(regex)].map((m) => m[0]);

    return this.format(tokens);
  }

  refresh() {
    this.variables.clear();
    this.document.querySelectorAll("output").forEach((output) => {
      if (output.dataset.expr) {
        try {
          output.textContent = this.eval(output.dataset.expr);
          output.title = "";
        } catch (e) {
          output.textContent = "?.?";
          output.title = e.toString();
        }
      }
    });
  }
}
