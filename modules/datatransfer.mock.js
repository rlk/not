// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// https://developer.mozilla.org/en-US/docs/Web/API/DataTransfer
export class MockDataTransfer {
  constructor(html) {
    this.data = new Map();
    this.data.set("text/html", html);
  }
  getData(type) {
    return this.data.get(type);
  }
  setData(type, data) {
    this.data.set(type, data);
  }
  clearData() {
    this.data.clear();
  }
}
