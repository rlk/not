import { Append, Command, Insert, Remove, Replace } from "./operation.js";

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
    const strong = this.document.createElement("strong");
  }

  // If the index is at the start, returns the node's index.
  // If the index is at the end, returns the next sibling's index.
  // Otherwise, splits the node and returns right child's index.
  splitTextNode(command, node, index) {
    if (index == 0) {
      return Array.from(node.parentNode.childNodes).indexOf(node);
    }
    if (index == node.textContent.length) {
      return Array.from(node.parentNode.childNodes).indexOf(node.nextSibling);
    }

    const left = this.document.createTextNode(
      node.textContent.substring(0, index),
    );
    const right = this.document.createTextNode(
      node.textContent.substring(index),
    );

    command.add(new Insert(node.parentNode, left, node));
    command.add(new Insert(node.parentNode, right, node));
    command.add(new Remove(node.parentNode, node));

    return Array.from(node.parentNode.childNodes).indexOf(node);
  }

  splitElement(command, node, index) {
    return index;
  }

  // Assumes that node is a Text object.
  // Assumes that root is an Element object and an ancestor of node.
  split(command, root, node, index) {
    index = this.splitTextNode(command, node, index);

    while (node !== root) {
      index = this.splitElement(command, node, index);
      node = node.parentNode;
    }
  }
}

export function nodeToString(n, i = "") {
  return `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
    Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
