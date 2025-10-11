import { nodeToString } from "./editor.js";

export class Command {
  constructor() {
    this.operations = [];
  }

  add(operation) {
    this.operations.push(operation);
  }

  do() {
    this.operations.forEach((operation) => operation.do());
  }

  undo() {
    this.operations.toReversed().forEach((operation) => operation.undo());
  }

  append(parent, child) {
    this.add(new Append(parent, child));
  }

  insert(parent, child, sibling) {
    this.add(new Insert(parent, child, sibling));
  }

  remove(parent, child) {
    this.add(new Remove(parent, child));
  }

  replace(parent, newChild, oldChild) {
    this.add(new Replace(parent, newChild, oldChild));
  }

  toString(indent = "") {
    return this.operations.map((op) => op.toString("  ")).join("");
  }
}

export class Operation {
  constructor() {
  }

  log(tag, parent, child) {
    // console.log(`${tag} ${this.name()}\n  parent:\n${nodeToString(parent, '    ')}  child:\n${nodeToString(child, '    ')}`);
  }
}

export class Append extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
  }

  do() {
    super.log('DO', this.parent, this.child);
    this.parent.appendChild(this.child);
    super.log('DONE', this.parent, this.child);
  }

  undo() {
    super.log('UNDO', this.parent, this.child);
    this.parent.removeChild(this.child);
    super.log('UNDONE', this.parent, this.child);
  }

  name() {
    return `Append`
  }
}

export class Insert extends Operation {
  constructor(parent, child, sibling) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = sibling;
  }

  do() {
    super.log('DO', this.parent, this.child);
    this.parent.insertBefore(this.child, this.sibling);
    super.log('DONE', this.parent, this.child);
  }

  undo() {
    super.log('UNDO', this.parent, this.child);
    this.parent.removeChild(this.child);
    super.log('UNDONE', this.parent, this.child);
  }

  name() {
    return `Insert`
  }
}

export class Remove extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = null;
  }

  do() {
    super.log('DO', this.parent, this.child);
    this.sibling = this.child.nextSibling;
    this.parent.removeChild(this.child);
    super.log('DONE', this.parent, this.child);
  }

  undo() {
    super.log('UNDO', this.parent, this.child);
    this.parent.insertBefore(this.child, this.sibling);
    super.log('UNDONE', this.parent, this.child);
  }

  name() {
    return `Remove`
  }
}

export class Replace extends Operation {
  constructor(parent, newChild, oldChild) {
    super();
    this.parent = parent;
    this.newChild = newChild;
    this.oldChild = oldChild;
  }

  do() {
    super.log('DO', this.parent, this.newChild);
    this.parent.replaceChild(this.newChild, this.oldChild);
    super.log('DONE', this.parent, this.newChild);
  }

  undo() {
    super.log('UNDO', this.parent, this.newChild);
    this.parent.replaceChild(this.oldChild, this.newChild);
    super.log('UNDONE', this.parent, this.newChild);
  }

  name() {
    return `Replace`
  }
}
