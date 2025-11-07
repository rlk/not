import { nodeToString } from "./document.js";

export class Command {
  constructor(range) {
    this.operations = [];
    this.beforeRange = range?.copy();
  }

  add(operation) {
    this.operations.push(operation);
    operation.do();
  }

  do() {
    this.operations.forEach((operation) => operation.do());
    return this.afterRange;
  }

  undo() {
    this.operations.toReversed().forEach((operation) => operation.undo());
    return this.beforeRange;
  }

  append(parent, child) {
    this.add(new Append(parent, child));
    return this;
  }

  insert(parent, child, sibling) {
    this.add(new Insert(parent, child, sibling));
    return this;
  }

  remove(parent, child) {
    this.add(new Remove(parent, child));
    return this;
  }

  replace(parent, newChild, oldChild) {
    this.add(new Replace(parent, newChild, oldChild));
    return this;
  }

  assign(node, newValue, oldValue) {
    this.add(new Assign(node, newValue, oldValue));
    return this;
  }

  withAfterRange(range) {
    this.afterRange = range?.copy();
    return this;
  }
}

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
    return super.toString(label, {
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
    return super.toString(label, {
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
    return super.toString(label, {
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
    return super.toString(label, {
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
    this.oldValue = oldValue || node.nodeValue;
  }

  toString(label) {
    return `${label}:\n` +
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
