import { nodeToString } from "./document.js";

export class Operation {
  constructor(document) {
  this.document = document;
  }

  log(label) {
    console.log(
      `${label}:\n` +
        Object.entries(this.loggables()).map(([key, value]) =>
          `  ${key}:\n${nodeToString(value, "    ")}`
        ).join(""),
    );
  }

  do(label, func) {
    // this.log("DO " + label);
    func();
    if (this.document) {
      // console.log(nodeToString(this.document.documentElement));
    }
  }

  undo(label, func) {
    // this.log("UNDO " + label);
    func();
    if (this.document) {
      // console.log(nodeToString(this.document.documentElement));
    }
  }
}

export class Command extends Operation {
  constructor() {
    super();
    this.operations = [];
  }

  loggables() {
    return {};
  }

  add(operation) {
    this.operations.push(operation);
    operation.do();
  }

  do() {
    super.do("Command", () => {
      this.operations.forEach((operation) => operation.do());
    });
  }

  undo() {
    super.undo("Command", () => {
      this.operations.toReversed().forEach((operation) => operation.undo());
    });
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
}

export class Append extends Operation {
  constructor(parent, child) {
    super(parent.ownerDocument);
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
    super(parent.ownerDocument);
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
    super(parent.ownerDocument);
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
    super(parent.ownerDocument);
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
  constructor(node, value) {
    super(node.ownerDocument);
    this.node = node;
    this.newValue = value;
    this.oldValue = node.nodeValue;
  }

  loggables() {
    return {
      node: this.node
    };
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
