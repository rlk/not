export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
  }

  selectStart(node, index) {
    this.startNode = node;
    this.startIndex = index;
  }

  selectEnd(node, index) {
    this.endNode = node;
    this.endIndex = index;
  }

  strong() {
  }

  splitElementNode(command, { node, index }) {
    const parent = node.parentNode;
    const parentIndex = Array.from(parent.childNodes).indexOf(node);

    if (index == 0) {
      return { node: parent, index: parentIndex };
    }
    if (index == node.childNodes.length) {
      return { node: parent, index: parentIndex + 1 };
    }

    const left = this.document.createElement(node.nodeName);
    const right = this.document.createElement(node.nodeName);

    const leftNodes = Array.from(node.childNodes).slice(0, index);
    const rightNodes = Array.from(node.childNodes).slice(index);

    leftNodes.map((child) => {
      command.remove(node, child);
      command.append(left, child);
    });
    rightNodes.map((child) => {
      command.remove(node, child);
      command.append(right, child);
    });

    command.insert(parent, left, node);
    command.insert(parent, right, node);
    command.remove(parent, node);

    return { node: parent, index: parentIndex + 1 };
  }

  splitTextNode(command, { node, index }) {
    const parent = node.parentNode;
    const parentIndex = Array.from(parent.childNodes).indexOf(node);

    if (index == 0) {
      return { node: parent, index: parentIndex };
    }
    if (index == node.textContent.length) {
      return { node: parent, index: parentIndex + 1 };
    }

    const left = this.document.createTextNode(
      node.textContent.substring(0, index),
    );
    const right = this.document.createTextNode(
      node.textContent.substring(index),
    );

    command.insert(parent, left, node);
    command.insert(parent, right, node);
    command.remove(parent, node);

    return { node: parent, index: parentIndex + 1 };
  }

  split(command, base, point) {
    while (point.node != base) {
      switch (point.node.nodeType) {
        case 1:
          point = this.splitElementNode(command, point);
          break;
        case 3:
          point = this.splitTextNode(command, point);
          break;
      }
    }
    return point;
  }

  surroundInElementNode(command, base, leftPoint, rightPoint) {
    leftPoint = this.split(command, base, leftPoint);
    rightPoint = this.split(command, base, rightPoint);

    const sibling = base.childNodes[rightPoint.index] ?? null;
    const children = Array.from(base.childNodes).slice(
      leftPoint.index,
      rightPoint.index,
    );

    const node = document.createElement("u");
    command.insert(base, node, sibling);

    children.map((child) => {
      command.remove(base, child);
      command.append(node, child);
    });
  }

  surroundInTextNode(command, base, leftPoint, rightPoint) {
    const parent = base.parentNode;

    const a = base.textContent.substring(0, leftPoint.index);
    const b = base.textContent.substring(leftPoint.index, rightPoint.index);
    const c = base.textContent.substring(rightPoint.index);

    if (a !== "") {
      command.insert(parent, document.createTextNode(a), base);
    }
    if (b !== "") {
      const outer = document.createElement("u");
      const inner = document.createTextNode(b);
      command.insert(parent, outer, base);
      command.append(outer, inner)
    }
    if (c !== "") {
      command.insert(parent, document.createTextNode(c), base);
    }
    command.remove(parent, base);
  }

  surround(command, base, leftPoint, rightPoint) {
    switch (base.nodeType) {
      case 1:
        this.surroundInElementNode(command, base, leftPoint, rightPoint);
        break;
      case 3:
        this.surroundInTextNode(command, base, leftPoint, rightPoint);
        break;
    }
  }
}

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
