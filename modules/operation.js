// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { nodeToString } from "./document.js";

export class Operation {
  constructor() {}

  toString(label, operands) {
    const ops = Object.entries(operands).map(([k, v]) =>
      `  ${k}:\n${nodeToString(v, "    ")}`
    );
    return `${label}:\n${ops.join("")}`;
  }

  do(_label, func) {
    // console.log(this.toString(`DO ${_label}`));
    func();
  }

  undo(_label, func) {
    // console.log(this.toString(`UNDO ${_label}`));
    func();
  }
}

export class Append extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
  }

  toString(label) {
    return super.toString(`${label} Append`, {
      parent: this.parent,
      child: this.child,
    });
  }

  do() {
    super.do("Append", () => {
      this.parent.appendChild(this.child);
    });
  }

  undo() {
    super.undo("Append", () => {
      this.parent.removeChild(this.child);
    });
  }
}

export class Insert extends Operation {
  constructor(parent, child, sibling) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = sibling;
  }

  toString(label) {
    return super.toString(`${label} Insert`, {
      parent: this.parent,
      child: this.child,
      sibling: this.sibling,
    });
  }

  do() {
    super.do("Insert", () => {
      this.parent.insertBefore(this.child, this.sibling);
    });
  }

  undo() {
    super.undo("Insert", () => {
      this.parent.removeChild(this.child);
    });
  }
}

export class Remove extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = null;
  }

  toString(label) {
    return super.toString(`${label} Remove`, {
      parent: this.parent,
      child: this.child,
      sibling: this.sibling,
    });
  }

  do() {
    super.do("Remove", () => {
      this.sibling = this.child.nextSibling;
      this.parent.removeChild(this.child);
    });
  }

  undo() {
    super.undo("Remove", () => {
      this.parent.insertBefore(this.child, this.sibling);
    });
  }
}

export class Replace extends Operation {
  constructor(parent, newChild, oldChild) {
    super();
    this.parent = parent;
    this.newChild = newChild;
    this.oldChild = oldChild;
  }

  toString(label) {
    return super.toString(`${label} Replace`, {
      parent: this.parent,
      newChild: this.newChild,
      oldChild: this.oldChild,
    });
  }

  do() {
    super.do("Replace", () => {
      this.parent.replaceChild(this.newChild, this.oldChild);
    });
  }

  undo() {
    super.undo("Replace", () => {
      this.parent.replaceChild(this.oldChild, this.newChild);
    });
  }
}

export class Assign extends Operation {
  constructor(node, newValue, oldValue) {
    super();
    this.node = node;
    this.newValue = newValue;
    this.oldValue = oldValue === undefined ? node.nodeValue : oldValue;
  }

  toString(label) {
    return `${label} Assign:\n` +
      `  node:\n${nodeToString(this.node, "    ")}` +
      `  newValue: "${this.newValue}"\n` +
      `  oldValue: "${this.oldValue}"`;
  }

  do() {
    super.do("Assign", () => {
      this.node.nodeValue = this.newValue;
    });
  }

  undo() {
    super.undo("Assign", () => {
      this.node.nodeValue = this.oldValue;
    });
  }
}

export class Attribute extends Operation {
  constructor(node, name, newValue, oldValue) {
    super();
    this.node = node;
    this.name = name;
    this.newValue = newValue;
    this.oldValue = oldValue === undefined ? node.getAttribute(name) : oldValue;
  }

  toString(label) {
    return `${label} Attribute:\n` +
      `  node:\n${nodeToString(this.node, "    ")}` +
      `  name: "${this.name}"\n` +
      `  newValue: "${this.newValue}"\n` +
      `  oldValue: "${this.oldValue}"`;
  }

  do() {
    super.do("Attribute", () => {
      if (this.newValue) {
        this.node.setAttribute(this.name, this.newValue);
      } else {
        this.node.removeAttribute(this.name);
      }
    });
  }

  undo() {
    super.undo("Attribute", () => {
      if (this.oldValue) {
        this.node.setAttribute(this.name, this.oldValue);
      } else {
        this.node.removeAttribute(this.name);
      }
    });
  }
}
