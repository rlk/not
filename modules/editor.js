import { Append, Insert, Remove } from "./operation.js";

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

  splitTextNode(command, node, index) {
    // if (index == 0) {
    //   return { left: undefined, right: node };
    // }
    // if (index == node.textContent.length) {
    //   return { left: node, right: undefined };
    // }

    const left = this.document.createTextNode(
      node.textContent.substring(0, index),
    );
    const right = this.document.createTextNode(
      node.textContent.substring(index),
    );

    command.add(new Insert(node.parentNode, left, node));
    command.add(new Insert(node.parentNode, right, node));
    command.add(new Remove(node.parentNode, node));

    return { left: left, right: right };
  }

  splitElement(command, node, index, pair) {
    // if (index == 0) {
    //   return { left: undefined, right: node };
    // }
    // if (index == node.textContent.length) {
    //   return { left: node, right: undefined };
    // }

    const left = this.document.createElement(node.nodeName);
    const right = this.document.createElement(node.nodeName);

    command.add(new Remove(node, pair.left));
    command.add(new Remove(node, pair.right));

    for (let i = 0; i < index; i++) {
      const child = node.childNodes[i];
      command.add(new Remove(node, child));
      command.add(new Append(left, child));
    }

    command.add(new Append(left, pair.left));
    command.add(new Append(right, pair.right));

    for (let i = index + 1; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      command.add(new Remove(node, child));
      command.add(new Append(right, child));
    }

    command.add(new Insert(node.parentNode, left, node));
    command.add(new Insert(node.parentNode, right, node));
    command.add(new Remove(node.parentNode, node));

    return { left: left, right: right };
  }

  split(command, root, node, index) {
    let pair = this.splitTextNode(command, node, index);
    index = Array.from(node.parentNode.childNodes).indexOf(node);
    node = node.parentNode;

    while (node !== root) {
      const next = this.splitElement(command, node, index, pair);
      index = Array.from(node.parentNode.childNodes).indexOf(node);
      node = node.parentNode;
      pair = next;
    }
  }
}

export function nodeToString(n, i = "") {
  return `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
    Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
