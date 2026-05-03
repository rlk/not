// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Calculator {
  constructor(document) {
    this.document = document;
    this.symbols = new Map();
  }

  nextMatch(tokens, regex) {
    if (tokens[0] && tokens[0].match(regex)) {
      return tokens.shift();
    }
    return undefined;
  }

  callFunction(name, args) {
    const defs = {
      "sqrt": { len: 1, fun: (a) => Math.sqrt(a) },
      "cos": { len: 1, fun: (a) => Math.cos(a) },
      "sin": { len: 1, fun: (a) => Math.sin(a) },
      "hypot": { len: 2, fun: (a, b) => Math.hypot(a, b) },
    };
    const def = defs[name];

    if (def === undefined) {
      throw new Error(`Unknown function ${name}`);
    }
    if (def.len !== args.length) {
      throw new Error(`Function ${name} expects ${def.len} got ${args.length}`);
    }
    return def.fun(...args);
  }

  findSymbol(name) {
    const defs = {
      "pi": Math.PI,
      "e": Math.E,
    };

    const def = defs[name];
    if (def) {
      return def;
    }

    const val = this.symbols.get(name);
    if (val) {
      return val;
    }

    throw new Error(`Unknown identifier ${name}`);
  }

  evalNumber(tokens) {
    const x = parseFloat(tokens[0]);

    if (Number.isNaN(x)) {
      throw new Error(`Expected a number got ${tokens[0]}`);
    }
    tokens.shift();
    return x;
  }

  evalIdentifier(tokens) {
    return this.nextMatch(tokens, /[A-Za-z][A-Za-z0-9]*/);
  }

  evalValue(tokens) {
    if (this.nextMatch(tokens, /\(/)) {
      const x = this.evalExpression(tokens);

      if (this.nextMatch(tokens, /\)/)) {
        return x;
      }
      throw new Error(`Expected a ')' to close an expression`);
    }
    return this.evalNumber(tokens);
  }

  evalFunction(tokens) {
    const k = this.evalIdentifier(tokens);
    const a = [];
    if (k) {
      if (this.nextMatch(tokens, /\(/)) {
        while (tokens[0]) {
          if (this.nextMatch(tokens, /\)/)) {
            return this.callFunction(k, a);
          } else if (this.nextMatch(tokens, /,/)) {
            a.push(this.evalExpression(tokens));
          } else {
            a.push(this.evalExpression(tokens));
          }
        }
        throw new Error(`Expected a ')' to close a function call`);
      }
      return this.findSymbol(k);
    }
    return this.evalValue(tokens);
  }

  evalFactor(tokens) {
    if (this.nextMatch(tokens, /-/)) {
      return -this.evalFactor(tokens);
    }
    return this.evalFunction(tokens);
  }

  evalTerm(tokens) {
    const x = this.evalFactor(tokens);

    if (this.nextMatch(tokens, /\*/)) {
      return x * this.evalTerm(tokens);
    }
    if (this.nextMatch(tokens, /\//)) {
      return x / this.evalTerm(tokens);
    }
    return x;
  }

  evalExpression(tokens) {
    const x = this.evalTerm(tokens);

    if (this.nextMatch(tokens, /\+/)) {
      return x + this.evalExpression(tokens);
    }
    if (this.nextMatch(tokens, /\-/)) {
      return x - this.evalExpression(tokens);
    }
    return x;
  }

  evalAssignment(tokens) {
    if (tokens[1] === "=") {
      const k = this.evalIdentifier(tokens);

      if (this.nextMatch(tokens, /=/)) {
        const v = this.evalExpression(tokens);

        this.symbols.set(k, v);
        return v;
      }
    }
    return this.evalExpression(tokens);
  }

  eval(expression) {
    const regex = /\d+|[a-zA-Z]+|[()+\-*/=,]/g;
    const tokens = [...expression.matchAll(regex)].map((m) => m[0]);
    const value = this.evalAssignment(tokens);
    return value.toString();
  }

  refresh() {
    this.symbols.clear();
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

const symbolRex = /[A-Za-z]\w+/;
const numberRex = /\d+\.\d+|\d+/;

export class Interocitor {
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
    return this.bitail(tokens, /\|/, this.exclusion.bind(this));
  }

  exclusion(tokens) {
    return this.bitail(tokens, /\^/, this.conjunction.bind(this));
  }

  conjunction(tokens) {
    return this.bitail(tokens, /&/, this.equality.bind(this));
  }

  equality(tokens) {
    return this.bitail(tokens, /==|!=/, this.relation.bind(this));
  }

  relation(tokens) {
    return this.bitail(tokens, /<=|>=|<|>/, this.addition.bind(this));
  }

  addition(tokens) {
    return this.bitail(tokens, /\+|-/, this.multiplication.bind(this));
  }

  multiplication(tokens) {
    return this.bitail(tokens, /\*|\//, this.exponential.bind(this));
  }

  exponential(tokens) {
    return this.bitail(tokens, /\*\*/, this.primary.bind(this));
  }

  primary(tokens) {
    const next = tokens[0];

    switch (true) {
      case next === undefined:
        throw new Error("Unexpected end of expression");

      case next === "(":
        return this.grouping(tokens);

      case symbolRex.test(next):
        return this.variable(tokens.shift());

      case numberRex.test(next):
        return parseFloat(tokens.shift());

      default:
        throw new Error(`Unexpected token ${next}`);
    }
  }

  grouping(tokens) {
    if (this.next(tokens, /\(/)) {
      const x = this.expression(tokens);
      if (this.next(tokens, /\)/)) {
        return x;
      }
      throw new Error(`Unbalanced parentheses`);
    }
  }

  variable(token) {
    return 99;
  }

  bitail(tokens, regex, map) {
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
    }
  }

  unop(o, x) {
    switch (o) {
      case "-":
        return -x;
      case "!":
        return !x;
    }
  }

  next(tokens, regex) {
    if (tokens[0] && regex.test(tokens[0])) {
      return tokens.shift();
    }
    return undefined;
  }

  eval(expression) {
    const regex = /\d+\.\d+|\d+|\w+|==|!=|<=|>=|\*\*|[=?:|^&<>+\-*/(),]/g;
    const tokens = [...expression.matchAll(regex)].map((m) => m[0]);

    console.log(tokens);
    return this.expression(tokens).toString();
  }
}
