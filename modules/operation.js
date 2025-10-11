import { nodeToString } from "./editor.js";

export class Operation {
  constructor() {
  }

  log(tag) {
    const strings = Object.entries(this.loggables()).map(([key, value]) =>
      `  ${key}:\n${nodeToString(value, "    ")}`
    );
    console.log(`${tag}\n${strings.join("")}`);
  }
}

export class Command extends Operation{
  constructor() {
    super();
    this.operations = [];
  }

  loggables() {
    return {};
  }

  add(operation) {
    this.operations.push(operation);
  }

  do() {
    super.log("DO Command");
    this.operations.forEach((operation) => operation.do());
    super.log("DONE Command");
  }

  undo() {
    super.log("UNDO Command");
    this.operations.toReversed().forEach((operation) => operation.undo());
    super.log("UNDONE Command");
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
}

export class Append extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
  }

  loggables() {
    return {
      parent: this.parent,
      child: this.child,
    };
  }

  do() {
    super.log("DO Append");
    this.parent.appendChild(this.child);
    super.log("DONE Append");
  }

  undo() {
    super.log("UNDO Append");
    this.parent.removeChild(this.child);
    super.log("UNDONE Append");
  }
}

export class Insert extends Operation {
  constructor(parent, child, sibling) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = sibling;
  }

  loggables() {
    return {
      parent: this.parent,
      child: this.child,
      sibling: this.sibling,
    };
  }

  do() {
    super.log("DO Insert");
    this.parent.insertBefore(this.child, this.sibling);
    super.log("DONE Insert");
  }

  undo() {
    super.log("UNDO Insert");
    this.parent.removeChild(this.child);
    super.log("UNDONE Insert");
  }
}

export class Remove extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
    this.sibling = null;
  }

  loggables() {
    return {
      parent: this.parent,
      child: this.child,
      sibling: this.sibling,
    };
  }

  do() {
    super.log("DO Remove");
    this.sibling = this.child.nextSibling;
    this.parent.removeChild(this.child);
    super.log("DONE Remove");
  }

  undo() {
    super.log("UNDO Remove");
    this.parent.insertBefore(this.child, this.sibling);
    super.log("UNDONE Remove");
  }
}

export class Replace extends Operation {
  constructor(parent, newChild, oldChild) {
    super();
    this.parent = parent;
    this.newChild = newChild;
    this.oldChild = oldChild;
  }

  loggables() {
    return {
      parent: this.parent,
      newChild: this.newChild,
      oldChild: this.oldChild,
    };
  }

  do() {
    super.log("DO Replace");
    this.parent.replaceChild(this.newChild, this.oldChild);
    super.log("DONE Replace");
  }

  undo() {
    super.log("UNDO Replace");
    this.parent.replaceChild(this.oldChild, this.newChild);
    super.log("UNDONE Replace");
  }
}
