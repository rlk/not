
export class Command {
  constructor() {
    this.operations = [];
  }

  add(operation) {
    this.operations.push(operation);
  }

  do() {
    this.operations.forEach(operation => operation.do());
  }

  undo() {
    this.operations.toReversed().forEach(operation => operation.undo());
  }
}

export class Operation {
  constructor() {
  }
}

export class Append extends Operation {
  constructor(parent, child) {
    super();
    this.parent = parent;
    this.child = child;
  }

  do() {
    this.parent.appendChild(this.child);
  }

  undo() {
    this.parent.removeChild(this.parent.lastChild);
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
    this.parent.insertBefore(this.child, this.sibling);
  }

  undo() {
    this.parent.removeChild(this.child);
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
    this.sibling = this.child.nextSibling;
    this.parent.removeChild(this.child);
  }

  undo() {
    this.parent.insertBefore(this.child, this.sibling);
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
    this.parent.replaceChild(this.newChild, this.oldChild);
  }

  undo() {
    this.parent.replaceChild(this.oldChild, this.newChild);
  }
}
