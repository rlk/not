import { Command } from "./operation.js";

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
    if (index == 0) {
      command.remove(node.parentNode, node);
      return { left: undefined, right: node };
    }
    if (index == node.textContent.length) {
      command.remove(node.parentNode, node);
      return { left: node, right: undefined };
    }
    return {
      left: this.document.createTextNode(
        node.textContent.substring(0, index),
      ),
      right: this.document.createTextNode(
        node.textContent.substring(index),
      ),
    };
  }

  splitElement(command, node, index, pair) {
    const skip = pair ? 1 : 0;

    const leftNodes = Array.from(node.childNodes).slice(0, index);
    const rightNodes = Array.from(node.childNodes).slice(index + skip);

    let left;
    let right;

    if (pair?.left || leftNodes.length > 0) {
      left = this.document.createElement(node.nodeName);

      leftNodes.map((child) => {
        command.remove(node, child);
        command.append(left, child);
      });
      if (pair?.left) {
        command.append(left, pair.left);
      }
    }

    if (pair?.right || rightNodes.length > 0) {
      right = this.document.createElement(node.nodeName);

      if (pair?.right) {
        command.append(right, pair.right);
      }
      rightNodes.map((child) => {
        command.remove(node, child);
        command.append(right, child);
      });
    }

    return { left: left, right: right };
  }

  splitFinal(command, parent, child, pair) {
    let last = null;
    if (pair?.left) {
      command.insert(parent, pair.left, child);
      last = pair.left;
    }
    if (pair?.right) {
      command.insert(parent, pair.right, child);
      last = pair.right;
    }
    if (pair?.left || pair?.right) {
      command.remove(parent, child);
    }
    return last;
  }

  split(command, root, node, index) {
    let last;
    let pair;

    if (node.nodeType === 3) {
      pair = this.splitTextNode(command, node, index);
      index = indexOf(node);
      last = node;
      node = node.parentNode;
    }
    while (node !== root) {
      pair = this.splitElement(command, node, index, pair);
      index = indexOf(node);
      last = node;
      node = node.parentNode;
    }

    return this.splitFinal(command, node, last, pair);
  }

  surround(command, root, leftNode, leftIndex, rightNode, rightIndex) {
    const leftCommand = new Command();
    const leftChild = this.split(leftCommand, root, leftNode, leftIndex);

    leftCommand.do();
    console.log(`XXX leftCommand:\n${nodeToString(document.body)}`);

    const rightCommand = new Command();
    const rightChild = this.split(rightCommand, root, rightNode, rightIndex);

    rightCommand.do();
    console.log(`XXX rightCommand:\n${nodeToString(document.body)}`);

    command.add(leftCommand);
    command.add(rightCommand);

    const node = document.createElement('u');

    for (let child = leftChild; child != rightChild; child = child.nextSibling) {
      command.remove(root, child);
      command.append(node, child);
    }
    command.insert(root, node, rightChild);

    rightCommand.undo();
    leftCommand.undo();
  }
}

export function nodeToString(n, i = "") {
  return n
    ? `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``)
    : "";
}

export function indexOf(node) {
  return Array.from(node.parentNode.childNodes).indexOf(node);
}
