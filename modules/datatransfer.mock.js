// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// https://developer.mozilla.org/en-US/docs/Web/API/DataTransfer
export class MockDataTransfer {
  constructor() {
    this.data = new Map();
  }
  static withPlain(plain) {
    const dataTransfer = new MockDataTransfer();
    dataTransfer.setData("text/plain", plain);
    return dataTransfer;
  }
  static withHTML(html) {
    const dataTransfer = new MockDataTransfer();
    dataTransfer.setData("text/html", html);
    return dataTransfer;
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
