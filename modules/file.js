// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class File {
  constructor(document) {
    this.document = document;
  }

  read(accept = ".html") {
    return new Promise((resolve, reject) => {
      const input = this.document.createElement("input");
      input.type = "file";
      input.accept = accept;

      input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsText(file);
        }
      };

      input.click();
    });
  }

  write(content, name, type = "text/html") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const a = this.document.createElement("a");
    a.href = url;
    a.download = name;

    this.document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      this.document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);
  }

  // Returns a cross-platform valid HTML file name with date and time encoded
  // for consistency and readability. Lexicographical order is chronological.
  static name(when) {
    const dateOpt = {
      day: "2-digit",
      year: "numeric",
      month: "2-digit",
    };
    const timeOpt = {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZoneName: "short",
    };
    const dayOpt = {
      weekday: "short",
    };

    const date = when.toLocaleString("en-CA", dateOpt)
      .replaceAll("/", "-");
    const time = when.toLocaleString("en-US", timeOpt)
      .replaceAll(":", ".")
      .replaceAll(" ", "_");
    const day = when.toLocaleString("en-US", dayOpt);

    return `Notes_${date}_${day}_${time}.html`;
  }
}
