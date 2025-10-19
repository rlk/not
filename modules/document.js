import { expect } from "@std/expect";

// Return a compact string representation of the given DOM node tree.
export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}

export function pointToString(point) {
  return `[${point.index}]\n${nodeToString(point.node, "  ")}`;
}

export function rangeToString(range) {
  return `start${pointToString(range.start)}end${pointToString(range.end)}`;
}

// Divide the given node and move some of it children into the new instance.
function divide(command, document, node, childNodes) {
  const next = document.createElement(node.nodeName);
  command.insert(node.parentNode, next, node);
  childNodes.map((child) => {
    command.remove(node, child);
    command.append(next, child);
  });
}

function trisectElementNode(document, command, { start, end }) {
  const node = start.node;
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  const a = Array.from(node.childNodes).slice(0, start.index);
  const b = Array.from(node.childNodes).slice(start.index, end.index);
  const c = Array.from(node.childNodes).slice(end.index);

  if (a.length > 0) {
    divide(command, document, node, a);
  }
  if (b.length > 0) {
    divide(command, document, node, b);
  }
  if (c.length > 0) {
    divide(command, document, node, c);
  }
  command.remove(parent, node);

  const startIndex = parentIndex + (a.length > 0 ? 1 : 0);
  const endIndex = startIndex + (b.length > 0 ? 1 : 0);

  return {
    start: { node: parent, index: startIndex },
    end: { node: parent, index: endIndex },
  };
}

function trisectTextNode(document, command, { start, end }) {
  const node = start.node;
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  const a = node.textContent.substring(0, start.index);
  const b = node.textContent.substring(start.index, end.index);
  const c = node.textContent.substring(end.index);

  if (a.length > 0) {
    command.insert(parent, document.createTextNode(a), node);
  }
  if (b.length > 0) {
    command.insert(parent, document.createTextNode(b), node);
  }
  if (c.length > 0) {
    command.insert(parent, document.createTextNode(c), node);
  }
  command.remove(parent, node);

  const startIndex = parentIndex + (a.length > 0 ? 1 : 0);
  const endIndex = startIndex + (b.length > 0 ? 1 : 0);

  return {
    start: { node: parent, index: startIndex },
    end: { node: parent, index: endIndex },
  };
}

function bisectElementNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.childNodes.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const before = document.createElement(node.nodeName);
  const after = document.createElement(node.nodeName);

  const beforeNodes = Array.from(node.childNodes).slice(0, index);
  const afterNodes = Array.from(node.childNodes).slice(index);

  beforeNodes.map((child) => {
    command.remove(node, child);
    command.append(before, child);
  });
  afterNodes.map((child) => {
    command.remove(node, child);
    command.append(after, child);
  });

  command.insert(parent, before, node);
  command.insert(parent, after, node);
  command.remove(parent, node);

  return { node: parent, index: parentIndex + 1 };
}

function bisectTextNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.textContent.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const left = document.createTextNode(
    node.textContent.substring(0, index),
  );
  const right = document.createTextNode(
    node.textContent.substring(index),
  );

  command.insert(parent, left, node);
  command.insert(parent, right, node);
  command.remove(parent, node);

  return { node: parent, index: parentIndex + 1 };
}

function trisect(document, command, range) {
  if (range.start.node.nodeType == 1) {
    return trisectElementNode(document, command, range);
  }
  if (range.start.node.nodeType == 3) {
    return trisectTextNode(document, command, range);
  }
  return range;
}

function bisect(document, command, point) {
  if (point.node.nodeType === 1) {
    return bisectElementNode(document, command, point);
  }
  if (point.node.nodeType === 3) {
    return bisectTextNode(document, command, point);
  }
  return point;
}

function isolate(document, command, base, range) {
  while (range.start.node !== base || range.end.node !== base) {
    if (range.start.node === range.end.node) {
      range = trisect(document, command, range);
    } else {
      if (range.start.node !== base) {
        range.start = bisect(document, command, range.start);
      }
      if (range.end.node !== base) {
        range.end = bisect(document, command, range.end);
      }
    }
  }
  return range;
}

function purge(document, command, node, name) {
  Array.from(node.childNodes).map((child) => {
    purge(document, command, child, name);
  });
  if (node.nodeType === 1 && node.nodeName === name) {
    const parent = node.parentNode;
    const sibling = node.nextSibling;
    Array.from(node.childNodes).map((child) => {
      command.remove(node, child);
      command.insert(parent, child, sibling);
    });
    command.remove(parent, node);
  }
}

// Refactor this once `release` is ironed out.
export function enclose(document, command, base, { start, end }, name) {
  const range = isolate(document, command, base, { start, end });
  expect(range.start.node).toBe(range.end.node);

  const node = range.start.node;
  const sibling = node.childNodes[range.end.index] ?? null;
  const children = Array.from(node.childNodes).slice(
    range.start.index,
    range.end.index,
  );
  const next = document.createElement(name);

  command.insert(node, next, sibling);
  children.map((child) => {
    command.remove(node, child);
    command.append(next, child);
  });
}

export function release(document, command, base, range, name) {
  range = isolate(document, command, base, range);
  expect(range.start.node).toBe(range.end.node);

  const children = Array.from(range.start.node.childNodes).slice(
    range.start.index,
    range.end.index,
  );

  children.map((child) => {
    purge(document, command, child, name);
  });
}
