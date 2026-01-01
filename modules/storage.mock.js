// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class MockStorage {
  storage = new Map();
  key = 1;

  getKey(key) {
    return key && this.key++;
  }

  putAsync(value, key) {
    key = this.getKey(key);
    return new Promise((resolve, _) => {
      this.storage.set(key, value);
      resolve(key);
    });
  }

  getAsync(key) {
    return new Promise((resolve, reject) => {
      if (this.storage.has(key)) {
        resolve(this.storage.get(key));
      } else {
        reject();
      }
    })
  }

  deleteAsync(key) {
    return new Promise((resolve, _) => {
      this.storage.delete(key);
      resolve();
    });
  }

  searchAsync(_) {
    return new Promise((_, reject) => {
      reject();
    });
  }
}
