// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  firstBlockChild,
  nextBlockSibling,
  parentBlock,
  previousBlockSibling,
} from "./block.js";

// The grammar for the Calculator expression language:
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
//    inversion           = "!" inversion
//                        | negation
//
//    negation            = "-" negation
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

const symbolRegex = /[A-Za-z]\w*/;
const numberRegex = /\d+\.\d+|\d+/;

export class Calculator {
  constructor(document) {
    this.document = document;
    this.tokens = [];
    this.id = 0;

    // Persistent map from label string to output element ID.
    this.ids = new Map();

    // Persistent map from output element ID to calculated value.
    this.values = new Map();
  }

  has(label) {
    return this.ids.has(label);
  }

  get(label) {
    const id = this.ids.get(label);

    this.inputs?.add(id);

    return this.values.get(id);
  }

  set(label, value, id) {
    if (label != undefined) {
      this.ids.set(label, id);
    }
    if (value != undefined) {
      this.values.set(id, value);
    }
  }

  format() {
    const x = this.assignment();
    const f = this.consume(/[BEFPU]\d+/);

    if (f) {
      let m;
      if ((m = f.match(/B(\d+)/))) {
        return Math.trunc(x).toString(m[1]);
      }
      if ((m = f.match(/E(\d+)/))) {
        return x.toExponential(m[1]);
      }
      if ((m = f.match(/F(\d+)/))) {
        return x.toFixed(m[1]);
      }
      if ((m = f.match(/P(\d+)/))) {
        return x.toPrecision(m[1]);
      }
      if (f.match(/U2/)) {
        return (x >>> 0).toString(2).padStart(32, "0");
      }
      if (f.match(/U16/)) {
        return (x >>> 0).toString(16).padStart(8, "0").toUpperCase();
      }
    }
    return x.toString();
  }

  assignment() {
    if (this.tokens[1] === "=") {
      const l = this.identifier();
      const _ = this.consume(/=/);
      const v = this.expression();

      if (l != undefined && v != undefined) {
        this.label = l;
        this.value = v;
      } else {
        throw new Error("Invalid assignment");
      }
      return v;
    }
    return (this.value = this.expression());
  }

  identifier() {
    return this.consume(symbolRegex);
  }

  expression() {
    return this.ternary();
  }

  ternary() {
    const x = this.disjunction();
    if (this.consume(/\?/)) {
      const y = this.expression();
      if (this.consume(/:/)) {
        const z = this.expression();
        return x ? y : z;
      }
      throw new Error("Ternary has '?' but no ':'");
    }
    return x;
  }

  disjunction() {
    return this.tail(/\|/, this.exclusion.bind(this));
  }

  exclusion() {
    return this.tail(/\^/, this.conjunction.bind(this));
  }

  conjunction() {
    return this.tail(/&/, this.equality.bind(this));
  }

  equality() {
    return this.tail(/==|!=/, this.relation.bind(this));
  }

  relation() {
    return this.tail(/<=|>=|<|>/, this.addition.bind(this));
  }

  addition() {
    return this.tail(/\+|-/, this.multiplication.bind(this));
  }

  multiplication() {
    return this.tail(/\*|\//, this.exponential.bind(this));
  }

  exponential() {
    return this.tail(/\*\*/, this.inversion.bind(this));
  }

  inversion() {
    return this.consume(/!/) ? (this.inversion() ? 0 : 1) : this.negation();
  }

  negation() {
    return this.consume(/-/) ? (-this.negation()) : this.primary();
  }

  arguments() {
    const next = this.tokens[0];

    if (next === ")") {
      return [];
    } else {
      return this.tail(/,/, this.expression.bind(this));
    }
  }

  primary() {
    const next = this.tokens[0];

    switch (true) {
      case next === undefined:
        throw new Error("Unexpected end of expression");

      case next === "(":
        return this.parentheses(this.expression.bind(this));

      case symbolRegex.test(next):
        return this.symbol(this.consume(/^/));

      case numberRegex.test(next):
        return parseFloat(this.consume(/^/));

      default:
        throw new Error(`Unexpected token ${next}`);
    }
  }

  symbol(name) {
    const a = this.parentheses(this.arguments.bind(this));

    switch (true) {
      case a !== undefined:
        return this.func(name, a);

      case name === "pi":
        return Math.PI;

      case name === "e":
        return Math.E;

      case this.has(name):
        return this.get(name);

      default:
        throw new Error(`Unknown symbol ${name}`);
    }
  }

  parentheses(enclosed) {
    if (this.consume(/\(/)) {
      const x = enclosed();
      if (this.consume(/\)/)) {
        return x;
      }
      throw new Error(`Unbalanced parentheses`);
    }
    return undefined;
  }

  op(o, x, y) {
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
      case "avg":
        return gt(0) ?? Math.sumPrecise(a) / a.length;
      case "cbrt":
        return eq(1) ?? Math.cbrt(a);
      case "ceil":
        return eq(1) ?? Math.ceil(a);
      case "cell":
        return gt(0) ?? this.cell(a);
      case "clamp":
        return eq(3) ?? Math.min(Math.max(a[0], a[1]), a[2]);
      case "col":
        return eq(0) ?? this.col();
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
      case "row":
        return eq(0) ?? this.row();
      case "sign":
        return eq(1) ?? Math.sign(a);
      case "sin":
        return eq(1) ?? Math.sin(a);
      case "sinh":
        return eq(1) ?? Math.sinh(a);
      case "sqrt":
        return eq(1) ?? Math.sqrt(a);
      case "sum":
        return gt(0) ?? Math.sumPrecise(a);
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

  cell(a) {
    let dc = a.length ? a[0] : a;
    let dr = a.length ? a[1] : 0;

    if (dr > 0 || dr == 0 && dc >= 0) {
      throw new Error(`Cell reference forward`);
    }

    let e = this.output.closest("LI");
    let p = parentBlock(e);

    for (; p && dr > 0; dr--, p = nextBlockSibling(p));
    for (; p && dr < 0; dr++, p = previousBlockSibling(p));

    if (p === null) {
      throw new Error(`Cell reference out of bounds`);
    }

    let c = firstBlockChild(p);
    while ((e = previousBlockSibling(e))) {
      c = nextBlockSibling(c);
    }

    for (; c && dc > 0; dc--, c = nextBlockSibling(c));
    for (; c && dc < 0; dc++, c = previousBlockSibling(c));

    if (c === null) {
      throw new Error(`Cell reference out of bounds`);
    }

    let o = c.querySelector("OUTPUT");
    if (o === null) {
      throw new Error(`Cell reference has no output`);
    }
    this.inputs.add(o.id);
    return this.values.get(o.id);
  }

  row() {
    let e = this.output.closest("LI");
    const a = [];

    while ((e = previousBlockSibling(e))) {
      const o = e.querySelector("OUTPUT");
      if (o) {
        this.inputs.add(o.id);
        a.push(this.values.get(o.id));
      }
    }
    return a;
  }

  col() {
    return 0;
  }

  tail(regex, map) {
    let x = map();
    let o = this.consume(regex);
    while (o) {
      x = this.op(o, x, map());
      o = this.consume(regex);
    }
    return x;
  }

  consume(regex) {
    if (this.tokens[0] && regex.test(this.tokens[0])) {
      return this.tokens.shift();
    }
    return undefined;
  }

  eval(expression) {
    const regex = /\d+\.\d+|\d+|\w+|==|!=|<=|>=|\*\*|[=?:|^&<>+\-*/!(),]/g;

    this.tokens = [...expression.matchAll(regex)].map((m) => m[0]);

    return this.format();
  }

  newId() {
    return "_" + (this.id++).toString(36).toUpperCase();
  }

  anyIdIsIn(ids, set) {
    return ids.values().some((id) => set.has(this.document.getElementById(id)));
  }

  updateOutput(output) {
    this.output = output;
    this.inputs = output.htmlFor;
    this.inputs.value = "";

    this.label = undefined;
    this.value = undefined;

    try {
      output.textContent = this.eval(output.dataset.expr);
      output.title = "";
    } catch (e) {
      output.textContent = "?.?";
      output.title = e.toString();
    }

    this.set(this.label, this.value, output.id);
  }

  update(stale = new Set(), fresh = new Set()) {
    this.document.querySelectorAll("main output").forEach((output) => {
      if (!output.id) {
        output.id = this.newId();
        stale.add(output);
      }
      if (stale.has(output)) {
        this.updateOutput(output);
        fresh.add(output);
      } else if (output.htmlFor && this.anyIdIsIn(output.htmlFor, fresh)) {
        this.updateOutput(output);
        fresh.add(output);
      }
    });
  }
}
