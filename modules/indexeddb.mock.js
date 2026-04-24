// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// IDBMockFactory mocks the IndexedDB API. That API is event-based, so to
// support unit testing of IndexedDB clients, IDBMockFactory holds a queue
// of EventTargets instantiated by IndexedDB operations. Tests may look to
// IDBMockFactory.targets to find requests and invoke callbacks on them.

export class MockIDBIndex {
  static openCursor() {
    return MockIDBFactory.newTarget({});
  }
}

export class MockIDBKeyRange {
  static only() {}
}

export class MockIDBObjectStore {
  objects = new Map();
  key = 1;
  getKey(inKey) {
    return inKey ? inKey : this.key++;
  }
  getAllKeys() {
    return MockIDBFactory.newTarget({ result: Array.from(this.objects.keys()) });
  }
  get(key) {
    const value = this.objects.get(key);
    return MockIDBFactory.newTarget({ result: value });
  }
  put(value, key) {
    key = this.getKey(key);
    this.objects.set(key, value);
    return MockIDBFactory.newTarget({ result: key });
  }
  delete(key) {
    this.objects.delete(key);
    return MockIDBFactory.newTarget({ result: undefined });
  }
  index() {
    return MockIDBIndex;
  }
  createIndex() {}
}

export class MockIDBTransaction {
  constructor(name, type, objectStores) {
    this.name = name;
    this.type = type;
    this.objectStores = objectStores;
  }
  objectStore(name) {
    return this.objectStores.get(name);
  }
}

export class MockIDBDatabase {
  objectStores = new Map();
  createObjectStore(name) {
    return this.objectStores.set(name, new MockIDBObjectStore()).get(name);
  }
  transaction(name, type) {
    return MockIDBFactory.newTarget(
      new MockIDBTransaction(name, type, this.objectStores),
    );
  }
  close() {}
}

export class MockIDBFactory {
  static targets = [];
  static newTarget(target) {
    this.targets.push(target);
    return target;
  }
  static open() {
    return MockIDBFactory.newTarget({ result: new MockIDBDatabase() });
  }
  static deleteDatabase() {
    return MockIDBFactory.newTarget({ });
  }
}

export function targetEvent(target) {
  return { target: target };
}

export function errorEvent(message) {
  return { target: { error: { message: message } } };
}

export function cursorEvent(key, value) {
  return {
    target: { result: { primaryKey: key, value: value, continue: () => null } },
  };
}
