import { expect } from "@std/expect";

export const exportForTesting = { collapse, isolate };

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeName} ${n.nodeValue ? `"${n.nodeValue}"` : ""}\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}

export function pointToString({ container, reference }) {
  return `container\n${str(container, "  ")}reference\n${str(reference, "  ")}`;
}

export function rangeToString([start, end]) {
  return `start:${str(start)}end:${str(end)}`;
}

export function str(o, i = "") {
  if (o) {
    if (Array.isArray(o)) {
      return rangeToString(o, i);
    }
    if (Object.hasOwn(o, "nodeType")) {
      return nodeToString(o, i);
    }
    if (Object.hasOwn(o, "container") && Object.hasOwn(o, "reference")) {
      return pointToString(o);
    }
  }
  return o;
}

export function withPointQueries(document) {
  document.queryElementPoint = function (container, reference) {
    return {
      container: typeof container == "string"
        ? document.querySelector(container)
        : container,
      reference: typeof reference == "string"
        ? document.querySelector(reference)
        : typeof reference == "number"
        ? document.querySelector(container).childNodes[reference]
        : reference,
    };
  };
  document.queryTextPoint = function (containerSelector, offset) {
    return {
      container: document.querySelector(containerSelector).firstChild,
      reference: offset,
    };
  };
  return document;
}

// Generates a sibling iteration starting at `first` and ending before `last`.
function* siblings(first, last) {
  let current = first;
  while (current && current !== last) {
    yield current;
    current = current.nextSibling;
  }
}

// Returns a list of the anscestors of `node`, highest first, including `node`.
function getAncestors(node) {
  return node ? getAncestors(node.parentNode).concat([node]) : [];
}

// Returns the lowest common ancestor of two nodes, or `undefined`.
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

// Returns the lowest common element ancestor of two nodes, or `undefined`.
function findCommonElementAncestor(aNode, bNode) {
  const ancestor = findCommonAncestor(aNode, bNode);
  if (ancestor?.nodeType === 3) {
    return ancestor.parentNode;
  } else {
    return ancestor;
  }
}

// Return the container of the lowest ancestor with `name`, or `undefined`.
function findNamedAncestorContainer(node, name) {
  if (node.nodeType === 1) {
    const closest = node.closest(name);
    return closest?.parentNode;
  } else {
    return findNamedAncestorContainer(node.parentNode, name);
  }
}

// Clones `node` and moves some of the children of `node` into the new instance.
function divideElement(command, document, node, childNodes) {
  const next = document.createElement(node.nodeName);
  command.insert(node.parentNode, next, node);
  childNodes.map((child) => {
    command.remove(node, child);
    command.append(next, child);
  });
  return next;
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

// Returns true if `node` should be collapsed with its next sibling.
function collapsable(node) {
  return node.nodeName === node.nextSibling?.nodeName && !(node.nodeName in {
    "BR": true,
    "HR": true,
    "IMG": true,
    "P": true,
  });
}

// Collapses all redundant nodes in the tree rooted at `node`.
function collapse(command, node) {
  while (collapsable(node)) {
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
  expect(start.container).toBe(end.container);
  expect(start.container.nodeType).toBe(1);
  expect(typeof start.reference).toBe("object");
  expect(typeof end.reference).toBe("object");

  const container = start.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = Array.from(siblings(container.firstChild, start.reference));
  const b = Array.from(siblings(start.reference, end.reference));
  const c = Array.from(siblings(end.reference, null));

  let _Node;
  let bNode;
  let cNode;

  if (a.length > 0) {
    _Node = divideElement(command, document, container, a);
  }
  if (b.length > 0) {
    bNode = divideElement(command, document, container, b);
  }
  if (c.length > 0) {
    cNode = divideElement(command, document, container, c);
  }
  command.remove(parent, container);

  return [
    { container: parent, reference: bNode || cNode || sibling },
    { container: parent, reference: cNode || sibling },
  ];
}

// Splits a single element node at the given point, replacing it with as many as
// two new element nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function bisectElementNode(document, command, { container, reference }) {
  expect(container.nodeType).toBe(1);
  expect(typeof reference).toBe("object");

  const parent = container.parentNode;

  if (reference === container.firstChild) {
    return { container: parent, reference: container };
  }
  if (reference === null) {
    return { container: parent, reference: container.nextSibling };
  }

  const a = Array.from(siblings(container.firstChild, reference));
  const b = Array.from(siblings(reference, null));

  let _Node;
  let bNode;

  if (a.length > 0) {
    _Node = divideElement(command, document, container, a);
  }
  if (b.length > 0) {
    bNode = divideElement(command, document, container, b);
  }
  command.remove(parent, container);

  return { container: parent, reference: bNode };
}

// Splits a single text node at both the start and end of a range within it,
// replacing it with as many as three new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectTextNode(document, command, [start, end]) {
  expect(start.container).toBe(end.container);
  expect(start.container.nodeType).toBe(3);
  expect(typeof start.reference).toBe("number");
  expect(typeof end.reference).toBe("number");

  const container = start.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = container.textContent.substring(0, start.reference);
  const b = container.textContent.substring(start.reference, end.reference);
  const c = container.textContent.substring(end.reference);

  let aNode;
  let bNode;
  let cNode;

  if (a.length > 0) {
    aNode = document.createTextNode(a);
    command.insert(parent, aNode, container);
  }
  if (b.length > 0) {
    bNode = document.createTextNode(b);
    command.insert(parent, bNode, container);
  }
  if (c.length > 0) {
    cNode = document.createTextNode(c);
    command.insert(parent, cNode, container);
  }
  command.remove(parent, container);

  return [
    { container: parent, reference: bNode || cNode || sibling },
    { container: parent, reference: cNode || sibling },
  ];
}

// Splits a single text node at the given point, replacing it with as many as
// two new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function bisectTextNode(document, command, { container, reference }) {
  expect(container.nodeType).toBe(3);
  expect(typeof reference).toBe("number");

  const parent = container.parentNode;

  if (reference === 0) {
    return { container: parent, reference: container };
  }
  if (reference === container.textContent.length) {
    return { container: parent, reference: container.nextSibling };
  }

  const before = document.createTextNode(
    container.textContent.substring(0, reference),
  );
  const after = document.createTextNode(
    container.textContent.substring(reference),
  );

  command.insert(parent, before, container);
  command.insert(parent, after, container);
  command.remove(parent, container);

  return { container: parent, reference: after };
}

// Splits a single node at both the start and end of a range within it,
// replacing it with as many as three new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisect(document, command, range) {
  if (range[0].container.nodeType == 1) {
    return trisectElementNode(document, command, range);
  }
  if (range[0].container.nodeType == 3) {
    return trisectTextNode(document, command, range);
  }
  return range;
}

// Splits a single node at the given point, replacing it with as many as two
// new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function bisect(document, command, point) {
  if (point.container.nodeType === 1) {
    return bisectElementNode(document, command, point);
  }
  if (point.container.nodeType === 3) {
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
  while (start.container !== base || end.container !== base) {
    if (start.container === end.container) {
      [start, end] = trisect(document, command, [start, end]);
    } else {
      if (start.container !== base) {
        start = bisect(document, command, start);
      }
      if (end.container !== base) {
        end = bisect(document, command, end);
      }
    }
  }
  return [start, end];
}

// Isolates the given range and wraps it in a `name` element.
// Removes any redundant `name` elements from within the range.
export function capture(document, command, [start, end], name) {
  const base = findCommonElementAncestor(start.container, end.container);

  [start, end] = isolate(document, command, base, [start, end]);
  expect(start.container).toBe(end.container);

  if (start.reference !== end.reference) {
    const parent = start.container;
    const children = Array.from(siblings(start.reference, end.reference));
    const enclosure = document.createElement(name);

    command.insert(parent, enclosure, end.reference);
    children.map((child) => {
      command.remove(parent, child);
      command.append(enclosure, child);
    });
    children.map((child) => {
      purge(document, command, child, name);
    });
  }
  collapse(command, start.container);
}

// Isolates the given range and purges it of all `name` elements.
//
// If either end point lives within a `name` element, then be sure that the
// isolation base contains it. Otherwise, take each end point at face value.
export function release(document, command, [start, end], name) {
  const base = findCommonElementAncestor(
    findNamedAncestorContainer(start.container, name) || start.container,
    findNamedAncestorContainer(end.container, name) || end.container,
  );

  [start, end] = isolate(document, command, base, [start, end]);
  expect(start.container).toBe(end.container);

  if (start.reference !== end.reference) {
    const children = Array.from(siblings(start.reference, end.reference));

    children.map((child) => {
      purge(document, command, child, name);
    });
  }
  collapse(command, start.container);
}
