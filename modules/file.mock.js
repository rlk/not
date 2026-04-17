// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class MockFile {
  filesystem = new Map();
  filename = "";
  time = 0;

  constructor(_) {
  }

  timePasses(time) {
    this.time = time;
  }

  userSelects(filename) {
    this.filename = filename;
  }

  read(_) {
    return new Promise((resolve, reject) => {
      if (this.filesystem.has(this.filename)) {
        resolve(this.filesystem.get(this.filename));
      } else {
        reject(new Error(`${this.filename} not found`));
      }
    });
  }

  write(content, name) {
    this.filesystem.set(name, content);
  }

  name(_) {
    return `${this.time}`;
  }
}
