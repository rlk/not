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

    // TODO: can we skip this, just return left and right, and build directly
    // without having to remove again?
    command.insert(node.parentNode, left, node);
    command.insert(node.parentNode, right, node);
    command.remove(node.parentNode, node);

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

    Array.from(node.childNodes).slice(0, index).map((child) => {
      command.remove(node, child);
      command.append(left, child);
    });

    command.remove(node, pair.left);
    command.append(left, pair.left);

    command.remove(node, pair.right);
    command.append(right, pair.right);

    Array.from(node.childNodes).slice(index + 1).map((child) => {
      command.remove(node, child);
      command.append(right, child);
    });

    command.insert(node.parentNode, left, node);
    command.insert(node.parentNode, right, node);
    command.remove(node.parentNode, node);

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
