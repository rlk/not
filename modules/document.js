function splitElementNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.childNodes.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const left = document.createElement(node.nodeName);
  const right = document.createElement(node.nodeName);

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

function splitTextNode(document, command, { node, index }) {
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

export function split(document, command, base, point) {
  while (point.node != base) {
    switch (point.node.nodeType) {
      case 1:
        point = splitElementNode(document, command, point);
        break;
      case 3:
        point = splitTextNode(document, command, point);
        break;
    }
  }
  return point;
}

function surroundInElementNode(document, command, base, left, right) {
  left = split(document, command, base, left);
  right = split(document, command, base, right);

  const sibling = base.childNodes[right.index] ?? null;
  const children = Array.from(base.childNodes).slice(
    left.index,
    right.index,
  );

  const node = document.createElement("u");
  command.insert(base, node, sibling);

  children.map((child) => {
    command.remove(base, child);
    command.append(node, child);
  });
}

function surroundInTextNode(document, command, base, left, right) {
  const parent = base.parentNode;

  const a = base.textContent.substring(0, left.index);
  const b = base.textContent.substring(left.index, right.index);
  const c = base.textContent.substring(right.index);

  if (a !== "") {
    command.insert(parent, document.createTextNode(a), base);
  }
  if (b !== "") {
    const outer = document.createElement("u");
    const inner = document.createTextNode(b);
    command.insert(parent, outer, base);
    command.append(outer, inner);
  }
  if (c !== "") {
    command.insert(parent, document.createTextNode(c), base);
  }
  command.remove(parent, base);
}

export function surround(document, command, base, left, right) {
  switch (base.nodeType) {
    case 1:
      surroundInElementNode(document, command, base, left, right);
      break;
    case 3:
      surroundInTextNode(document, command, base, left, right);
      break;
  }
}

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
