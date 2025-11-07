import { nodeToString } from "./document.js";
import { Range } from "./range.js";

export class Command {
  constructor(range) {
    this.operations = [];
    this.beforeRange = Range.copyOf(range);
  }

  log(label) {
    super.log(label, {});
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
    this.afterRange = Range.copyOf(range);
    return this;
  }
}

export class Operation {
  constructor() {}

  log(label, operands) {
    const ops = Object.entries(operands).map(([k, v]) =>
      `  ${k}:\n${nodeToString(v, "    ")}`
    );
    console.log(`${label}:\n${ops.join("")}`);
  }

  do(label, func) {
    // this.log(`DO ${label}`);
    func();
  }

  undo(label, func) {
    // this.log(`UNDO ${label}`);
    func();
  }
}

export class Append extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
  }

  log(label) {
    super.log(label, {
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

  log(label) {
    super.log(label, {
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

  log(label) {
    super.log(label, {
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

  log(label) {
    super.log(label, {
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

  log(label) {
    console.log(
      `${label}:\n` +
        `  node:\n${nodeToString(this.node, "    ")}` +
        `  old: "${this.oldValue}"\n` +
        `  new: "${this.newValue}"`,
    );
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
