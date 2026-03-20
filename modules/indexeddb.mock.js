// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class MockIDBIndex {
  static cursorRequest = {};
  static openCursor() {
    return this.cursorRequest;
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
    return MockIDBFactory.newTarget({ result: new MockIDBDatabase()});
  }
  static deleteDatabase() {}
}

export function event(result) {
  return { target: { result: result } };
}

export function cursorEvent(key, value) {
  const result = { primaryKey: key, value: value, continue: () => undefined };
  return { target: { result: result } };
}

export function errorEvent(message) {
  return { target: { error: { message: message } } };
}
