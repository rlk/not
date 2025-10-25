import { expect } from "@std/expect";

export const exportForTesting = { collapse, findCommonAncestor };

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeName} ${n.nodeValue ? `"${n.nodeValue}"` : ""}\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}

export function pointToString({ node, index }) {
  return `[${index}]\n${nodeToString(node, "  ")}`;
}

export function rangeToString([start, end]) {
  return `start${pointToString(start)}end${pointToString(end)}`;
}

// Returns a list containing the anscestors of `node`, highest first.
function getAncestors(node) {
  return node ? getAncestors(node.parentNode).concat([node]) : [];
}

// Returns the lowest common ancestor of `aNode` and `bNode`, or `undefined`.
function findCommonAncestor(aNode, bNode) {
  const a = getAncestors(aNode);
  const b = getAncestors(bNode);
  let ancestor;
  while (a.length > 0 && b.length > 0 && a[0] === b[0]) {
    ancestor = a.shift();
    ancestor = b.shift();
  }
  return ancestor;
}

// Returns the lowest common element ancestor of `aNode` and `bNode`.
function findCommonElementAncestor(aNode, bNode) {
  const ancestor = findCommonAncestor(aNode, bNode);
  if (ancestor?.nodeType === 3) {
    return ancestor.parentNode;
  } else {
    return ancestor;
  }
}

function findNamedElementAncestor(node, name) {
  if (node.nodeType === 1) {
    return node.closest(name);
  } else {
    return node.parentNode.closest(name);
  }
}

// Divides `node` into two and moves some of it children into the new instance.
function divide(command, document, node, childNodes) {
  const next = document.createElement(node.nodeName);
  command.insert(node.parentNode, next, node);
  childNodes.map((child) => {
    command.remove(node, child);
    command.append(next, child);
  });
}

// Eliminates all `name` nodes in the tree rooted at `node` by replacing
// each node with its children. `name` is a nodeName like 'B' or '#text'.
function purge(document, command, node, name) {
  Array.from(node.childNodes).map((child) => {
    purge(document, command, child, name);
  });
  if (node.nodeName === name) {
    const parent = node.parentNode;
    const sibling = node.nextSibling;
    Array.from(node.childNodes).map((child) => {
      command.remove(node, child);
      command.insert(parent, child, sibling);
    });
    command.remove(parent, node);
  }
}

// Collapses all redundant nodes in the tree rooted at `node`.
function collapse(command, node) {
  while (node.nodeName === node.nextSibling?.nodeName) {
    const next = node.nextSibling;
    if (node.nodeType === 1) {
      Array.from(next.childNodes).map((child) => {
        command.remove(next, child);
        command.append(node, child);
      });
    }
    if (node.nodeType === 3) {
      command.assign(node, node.nodeValue + next.nodeValue);
    }
    command.remove(next.parentNode, next);
  }

  // Loop instead of map to allow sibling list changes during recursion.
  for (let child = node.firstChild; child; child = child.nextSibling) {
    collapse(command, child);
  }
}

// Splits a single element node at both the start and end of a range within it,
// replacing it with as many as three new element nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectElementNode(document, command, [start, end]) {
  expect(start.node).toBe(end.node);
  expect(start.node.nodeType).toBe(1);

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

  const aSkip = a.length > 0 ? 1 : 0;
  const bSkip = b.length > 0 ? 1 : 0;

  return [
    { node: parent, index: parentIndex + aSkip },
    { node: parent, index: parentIndex + aSkip + bSkip },
  ];
}

// Splits a single text node at both the start and end of a range within it,
// replacing it with as many as three new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectTextNode(document, command, [start, end]) {
  expect(start.node).toBe(end.node);
  expect(start.node.nodeType).toBe(3);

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

  const aSkip = a.length > 0 ? 1 : 0;
  const bSkip = b.length > 0 ? 1 : 0;

  return [
    { node: parent, index: parentIndex + aSkip },
    { node: parent, index: parentIndex + aSkip + bSkip },
  ];
}

// Splits a single element node at the given point, replacing it with as many as
// two new element nodes.
//
// Returns the range containing the resulting nodes relative their parent.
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

// Splits a single text node at the given point, replacing it with as many as
// two new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function bisectTextNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.textContent.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const before = document.createTextNode(
    node.textContent.substring(0, index),
  );
  const after = document.createTextNode(
    node.textContent.substring(index),
  );

  command.insert(parent, before, node);
  command.insert(parent, after, node);
  command.remove(parent, node);

  return { node: parent, index: parentIndex + 1 };
}

// Splits a single node at both the start and end of a range within it,
// replacing it with as many as three new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisect(document, command, range) {
  if (range[0].node.nodeType == 1) {
    return trisectElementNode(document, command, range);
  }
  if (range[0].node.nodeType == 3) {
    return trisectTextNode(document, command, range);
  }
  return range;
}

// Splits a single node at the given point, replacing it with as many as two
// new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function bisect(document, command, point) {
  if (point.node.nodeType === 1) {
    return bisectElementNode(document, command, point);
  }
  if (point.node.nodeType === 3) {
    return bisectTextNode(document, command, point);
  }
  return point;
}

// Splits a node tree at both the start and end of a range, iterating from the
// leaves of each end point of the range up to the base node, which is assumed
// to fully contain the range.
//
// The base is the highest node whose children are split, but which does not
// itself split. This may be a common ancestor of the end points, the parent
// of an element to be modified, or a combination of these.
//
// The resulting tree is semantically identical, but contains an isolated
// subtree suitable for further editing (styling, duplication, deletion, etc).
//
// Returns the range containing the isolated middle of the resulting tree.
// Both end points of this range are at the base node.
function isolate(document, command, base, [start, end]) {
  while (start.node !== base || end.node !== base) {
    if (start.node === end.node) {
      [start, end] = trisect(document, command, [start, end]);
    } else {
      if (start.node !== base) {
        start = bisect(document, command, start);
      }
      if (end.node !== base) {
        end = bisect(document, command, end);
      }
    }
  }
  return [start, end];
}

// Isolates the given range and wraps it in a `name` element.
// Removes any redundant `name` elements from within the range.
export function enclose(document, command, [start, end], name) {
  const base = findCommonElementAncestor(start.node, end.node);

  [start, end] = isolate(document, command, base, [start, end]);
  expect(start.node).toBe(end.node);

  if (start.index < end.index) {
    const sibling = end.node.childNodes[end.index] ?? null;
    const children = Array.from(start.node.childNodes).slice(
      start.index,
      end.index,
    );

    const node = start.node;
    const next = document.createElement(name);

    command.insert(node, next, sibling);
    children.map((child) => {
      command.remove(node, child);
      command.append(next, child);
    });
  }
  collapse(command, start.node);
}

// Isolates the given range and purges it of all `name` elements.
//
// If either end point lives within a `name` element, then be sure that the
// isolation base contains it. Otherwise, take each end point at face value.
export function release(document, command, [start, end], name) {
  const base = findCommonElementAncestor(
    findNamedElementAncestor(start.node, name)?.parentNode || start.node,
    findNamedElementAncestor(end.node, name)?.parentNode || end.node,
  );

  [start, end] = isolate(document, command, base, [start, end]);
  expect(start.node).toBe(end.node);

  if (start.index < end.index) {
    const children = Array.from(start.node.childNodes).slice(
      start.index,
      end.index,
    );
    children.map((child) => {
      purge(document, command, child, name);
    });
  }
  collapse(command, start.node);
}
