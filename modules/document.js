// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Range } from "./range.js";
import { Point } from "./point.js";

export const exportForTesting = { coalesce, separate };

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeName} ${n.nodeValue ? `"${n.nodeValue}"` : ""}\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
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

// Return the lowest ancestor with `name`, or `undefined`.
export function findNamedAncestor(node, name) {
  if (node.nodeType === 1) {
    return node.closest(name);
  } else {
    return node.parentNode.closest(name);
  }
}

function nextElement(element) {
  if (!element) {
    return null;
  }
  if (element.firstElementChild) {
    return element.firstElementChild;
  }
  for (
    let current = element;
    current && current.tagName !== "BODY";
    current = current.parentElement
  ) {
    if (current.nextElementSibling) {
      return current.nextElementSibling;
    }
  }
  return null;
}

function previousElement(element) {
  if (!element || !element.parentElement) {
    return null;
  }
  if (element.previousElementSibling) {
    let last = element.previousElementSibling;
    while (last.lastElementChild) {
      last = last.lastElementChild;
    }
    return last;
  }
  return element.parentElement;
}

export function nextMatch(element, matcher) {
  let current = nextElement(element);
  while (current && !matcher(current)) {
    current = nextElement(current);
  }
  return current;
}

export function previousMatch(element, matcher) {
  let current = previousElement(element);
  while (current && !matcher(current)) {
    current = previousElement(current);
  }
  return current;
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

// Returns true if `a` and `b` may be coalesced.
function similar(a, b) {
  return a?.nodeName === b?.nodeName && !(a?.nodeName in {
    "BR": true,
    "HR": true,
    "IMG": true,
    "LI": true,
    "P": true,
    "TABLE": true,
    "TBODY": true,
    "TD": true,
    "TR": true,
  });
}

// Coalesces any similar nodes, among `node`, its next siblings, and children.
function coalesce(command, node, range) {
  while (similar(node, node.nextSibling)) {
    const next = node.nextSibling;
    if (node.nodeType === 1) {
      if (range.start.container === next) {
        range = range.withStart(range.start.withContainer(node));
      }
      if (range.end.container === next) {
        range = range.withEnd(range.end.withContainer(node));
      }
      Array.from(next.childNodes).map((child) => {
        command.remove(next, child);
        command.append(node, child);
      });
    }
    if (node.nodeType === 3) {
      if (range.start.container === next) {
        range = range.withStart(
          Point.of(node, range.start.reference + node.nodeValue.length),
        );
      }
      if (range.end.container === next) {
        range = range.withEnd(
          Point.of(node, range.end.reference + node.nodeValue.length),
        );
      }
      command.assign(node, node.nodeValue + next.nodeValue);
    }
    command.remove(next.parentNode, next);
  }

  // Loop instead of map to allow sibling list changes during recursion.
  for (let child = node.firstChild; child; child = child.nextSibling) {
    range = coalesce(command, child, range);
  }
  return range;
}

// Splits a single element node at both the start and end of a range within it,
// replacing it with as many as three new element nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectElementNode(document, command, { start, end }) {
  const container = start.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = Array.from(siblings(container.firstChild, start.reference));
  const b = Array.from(siblings(start.reference, end.reference));
  const c = Array.from(siblings(end.reference, null));

  let _Node = null;
  let bNode = null;
  let cNode = null;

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

  return Range.from(
    Point.of(parent, bNode || cNode || sibling),
    Point.of(parent, cNode || sibling),
  );
}

// Splits a single text node at both the start and end of a range within it,
// replacing it with as many as three new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectTextNode(document, command, { start, end }) {
  const container = start.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = container.nodeValue.substring(0, start.reference);
  const b = container.nodeValue.substring(start.reference, end.reference);
  const c = container.nodeValue.substring(end.reference);

  let aNode = null;
  let bNode = null;
  let cNode = null;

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

  return Range.from(
    Point.of(parent, bNode || cNode || sibling),
    Point.of(parent, cNode || sibling),
  );
}

// Splits a single node at both the start and end of a range within it,
// replacing it with as many as three new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisect(document, command, range) {
  if (range.start.container.nodeType === 1) {
    return trisectElementNode(document, command, range);
  } else {
    return trisectTextNode(document, command, range);
  }
}

// Splits a node tree at both the start and end of a range, iterating from the
// leaves of each end point of the range up to the base node, which is assumed
// to fully contain the range.
//
// The base is the highest node whose children are split, but which does not
// itself split. This may be a common ancestor of the end points, the parent
// of an element to be modified, or a combination of these.
//
// The resulting tree is semantically identical, but contains a separate
// subtree suitable for further editing (styling, duplication, deletion, etc).
//
// Returns the range covering the separated middle of the resulting tree.
// The base node is container of both end points of this range.
function separate(document, command, base, range) {
  while (range.start.container !== base || range.end.container !== base) {
    if (range.start.container === range.end.container) {
      range = trisect(document, command, range);
    } else {
      if (range.start.container !== base) {
        range = range.withStart(
          trisect(document, command, Range.of(range.start)).start,
        );
      }
      if (range.end.container !== base) {
        range = range.withEnd(
          trisect(document, command, Range.of(range.end)).end,
        );
      }
    }
  }
  return range;
}

// Modifies the document by separating the given range, capturing its boundary,
// applying a modifying action, reconstructing the boundary, and coalescing any
// similar nodes that have resulted.
//
// Return the range covering the modification.
function modify(document, command, range, base, action) {
  range = separate(document, command, base, range);

  const next = range.end.reference;
  const prev = range.start.reference
    ? range.start.reference.previousSibling
    : range.start.container.lastChild;

  action(range);

  const result = Range.from(
    Point.atLeaf(base, prev ? prev.nextSibling : base.firstChild),
    Point.atLeaf(base, next),
  );
  return coalesce(command, range.start.container, result);
}

// Replaces the contents of `range` with `nodes`.
// Assumes `range` and `nodes` are both flat Text nodes
function replaceTextNode(command, range, ...nodes) {
  const text = range.start.container.nodeValue;
  const cut = range.end.reference - range.start.reference;

  const a = text.substring(0, range.start.reference);
  const b = nodes.map((n) => n.nodeValue).join("");
  const c = text.substring(range.end.reference);

  command.assign(range.start.container, a + b + c, text);
  return Range.from(
    range.start,
    range.end.withReference(range.end.reference - cut + b.length),
  );
}

// Replaces the contents of `range` with `nodes`.
// Assumes `nodes` are not already part of the DOM.
function replaceElement(document, command, range, ...nodes) {
  return modify(
    document,
    command,
    range,
    findCommonElementAncestor(
      range.start.container,
      range.end.container,
    ),
    (range) => {
      const parent = range.start.container;
      const children = Array.from(range.siblings());

      nodes.forEach((node) => {
        command.insert(parent, node, range.end.reference);
      });
      children.map((child) => {
        command.remove(parent, child);
      });
    },
  );
}

// Replaces the contents of `range` with `nodes`.
// If `node` is empty then replace is effectively delete.
export function replace(document, command, range, ...nodes) {
  if (range.isInText() && nodes.every((n) => n.nodeType === 3)) {
    return replaceTextNode(command, range, ...nodes);
  } else {
    return replaceElement(document, command, range, ...nodes);
  }
}

// Separates the given range and wraps it in a `name` element.
// Removes any redundant `name` elements from within the range.
export function capture(document, command, range, name) {
  return modify(
    document,
    command,
    range,
    findCommonElementAncestor(
      range.start.container,
      range.end.container,
    ),
    (range) => {
      if (!range.isEmpty()) {
        const parent = range.start.container;
        const children = Array.from(range.siblings());
        const enclosure = document.createElement(name);

        command.insert(parent, enclosure, range.end.reference);
        children.map((child) => {
          command.remove(parent, child);
          command.append(enclosure, child);
        });
        children.map((child) => {
          purge(document, command, child, name);
        });
      }
    },
  );
}

// Separates the given range and purges it of all `name` elements.
//
// If either end point lives within a `name` element, then be sure that the
// separation base contains it. Otherwise, take each end point at face value.
export function release(document, command, range, name) {
  return modify(
    document,
    command,
    range,
    findCommonElementAncestor(
      findNamedAncestor(range.start.container, name)?.parentNode ||
        range.start.container,
      findNamedAncestor(range.end.container, name)?.parentNode ||
        range.end.container,
    ),
    (range) => {
      const children = Array.from(range.siblings());

      children.map((child) => {
        purge(document, command, child, name);
      });
    },
  );
}
