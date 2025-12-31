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
  static key = 1;
  objects = new Map();
  get(key) {
    return { result: this.objects.get(key) };
  }
  put(value, key) {
    key = key ?? MockIDBObjectStore.key++;
    this.objects.set(key, value);
    return { result: key };
  }
  delete(key) {
    this.objects.delete(key);
    return { result: undefined };
  }
  index() {
    return MockIDBIndex;
  }
  createIndex() {}
}

export class MockIDBTransaction {
  constructor(name, type, currentObjectStore) {
    this.name = name;
    this.type = type;
    this.currentObjectStore = currentObjectStore;
  }
  objectStore() {
    return this.currentObjectStore;
  }
}

export class MockIDBDatabase {
  objectStores = new Map();
  transactions = [];
  createObjectStore(name) {
    return this.objectStores.set(name, new MockIDBObjectStore()).get(name);
  }
  transaction(name, type) {
    const tr = new MockIDBTransaction(name, type, this.objectStores.get(name));
    this.transactions.push(tr);
    return tr;
  }
  close() {}
}

export class MockIDBFactory {
  static openDBRequest = {};
  static open() {
    return this.openDBRequest;
  }
  static deleteDatabase() {}
}

export function dbEvent(db) {
  return { target: { result: db } };
}

export function cursorEvent(key, value) {
  const result = { primaryKey: key, value: value, continue: () => undefined };
  return { target: { result: result } };
}

export function errorEvent(message) {
  return { target: { error: { message: message } } };
}
