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
  }

  /*
  // An edit includes
  // - An optional new left node
  // - An optional new right node
  // - The non-optional original node being replaced.
  //     - The original always exists and it always has a parent
  //     - Because it was part of the DOM when the call was made
  //         - And it's never the body.

  splitTextNode(node, index) {
    if (index == 0) {
      return { left: undefined, right: node, original: node };
    }
    if (index == node.textContent.length) {
      return { left: node, right: undefined, original: node };
    }
    return {
      left: this.document.createTextNode(
        node.textContent.substring(0, index),
      ),
      right: this.document.createTextNode(
        node.textContent.substring(index),
      ),
      original: node,
    };
  }

  splitElement(command, edit) {
    const node = edit.original.parentNode;
    const index = indexOf(edit.original);

    const leftNodes = Array.from(node.childNodes).slice(0, index);
    const rightNodes = Array.from(node.childNodes).slice(index + 1);

    let left;
    let right;

    if (edit.left || leftNodes.length > 0) {
      left = this.document.createElement(node.nodeName);

      leftNodes.map((child) => {
        command.remove(node, child);
        command.append(left, child);
      });
      if (edit.left) {
        if (edit.left.parentNode) { // HACK
          command.remove(edit.left.parentNode, edit.left);
        }
        command.append(left, edit.left);
      }
    }

    if (edit.right || rightNodes.length > 0) {
      right = this.document.createElement(node.nodeName);

      if (edit.right) {
        if (edit.right.parentNode) { // HACK
          command.remove(edit.right.parentNode, edit.right);
        }
        command.append(right, edit.right);
      }
      rightNodes.map((child) => {
        command.remove(node, child);
        command.append(right, child);
      });
    }

    if (edit.original !== edit.left && edit.original !== edit.right) { // HACK
      command.remove(node, edit.original);
    }

    return { left: left, right: right, original: node };
  }

  splitFinal(command, edit) {
    const parent = edit.original.parentNode;
    if (edit.left) {
      command.insert(parent, edit.left, edit.original);
    }
    if (edit.right) {
      command.insert(parent, edit.right, edit.original);
    }
    if (edit.left || edit.right) {
      command.remove(parent, edit.original);
    }
  }

  split(command, root, node, index) {
    let edit = { original: node };

    if (node.nodeType === 3) {
      edit = this.splitTextNode(node, index);
      console.log(editToString(edit));
      node = node.parentNode;
    }
    while (node !== root) {
      edit = this.splitElement(command, edit);
      console.log(editToString(edit));
      node = node.parentNode;
    }
    return this.splitFinal(command, edit);
  }

  surround(command, root, leftNode, leftIndex, rightNode, rightIndex) {
    const leftChild = this.split(command, root, leftNode, leftIndex);
    const rightChild = this.split(command, root, rightNode, rightIndex);

    const node = document.createElement("u");

    for (
      let child = leftChild; child != rightChild; child = child.nextSibling
    ) {
      command.remove(root, child);
      command.append(node, child);
    }
    command.insert(root, node, rightChild);
  }
  */
}
/*
export function logNode(l, n, i = "") {
  return `${i}${l}:\n${nodeToString(n, i + '  ')}`;
}

export function editToString(edit) {
  const { left, right, original } = edit;
  return 'EDIT\n' +
    (left ? logNode('left', left, '  ') : '') +
    (right ? logNode('right', right, '  ') : '') +
    (original ? logNode('original', original, '  ') : '') +
    (original.parentNode ? logNode('parent', original.parentNode, '  ') : '');
}
*/

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
/*
export function indexOf(node) {
  return Array.from(node.parentNode.childNodes).indexOf(node);
}
*/