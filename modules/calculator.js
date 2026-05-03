// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Calculator {
  constructor(document) {
    this.document = document;
  }

  // expression = term | term + expression | term - expression
  // term       = factor | factor * term | factor / term
  // factor     = - factor | function
  // function   = identifier ( expression ) | primary
  // primary    = ( expression ) | number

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
    if (args.length !== def.len) {
      throw new Error(`Function ${name} expected ${def.len} got ${args.length}`,
      );
    }
    return def.fun(...args);
  }

  getValue(name) {
    const defs = {
      "pi": Math.PI,
      "e": Math.E,
    };
    const def = defs[name];

    if (def === undefined) {
      throw new Error(`Unknown identifier ${name}`);
    }
    return def;
  }

  evalNumber(tokens) {
    const x = parseFloat(tokens[0]);

    if (Number.isNaN(x)) {
      throw new Error(`Expected number got ${tokens[0]}`);
    }
    tokens.shift();
    return x;
  }

  evalIdentifier(tokens) {
    return this.nextMatch(tokens, /[A-Za-z][A-Za-z0-9]*/);
  }

  evalPrimary(tokens) {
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
    const s = this.evalIdentifier(tokens);
    const a = [];
    if (s) {
      if (this.nextMatch(tokens, /\(/)) {
        while (tokens[0]) {
          if (this.nextMatch(tokens, /\)/)) {
            return this.callFunction(s, a);
          } else if (this.nextMatch(tokens, /,/)) {
            a.push(this.evalExpression(tokens));
          } else {
            a.push(this.evalExpression(tokens));
          }
        }
        throw new Error(`Expected a ')' to close a function call`);
      }
      return this.getValue(s);
    }
    return this.evalPrimary(tokens);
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
    if (this.nextMatch(tokens, /-/)) {
      return x - this.evalExpression(tokens);
    }
    return x;
  }

  eval(expression) {
    const regex = /\d+|[a-zA-Z]+|[()+\-*/=,]/g;
    const tokens = [...expression.matchAll(regex)].map((m) => m[0]);
    const value = this.evalExpression(tokens);
    return value.toString();
  }

  refresh() {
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
