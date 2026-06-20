// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

function isFunctionKeyDown(event) {
  return event.type === "keydown" && event.key.match(/F\d+/);
}

class Tool {
  constructor(document, storage, data, selection, id) {
    this.document = document;
    this.storage = storage;
    this.data = data;
    this.selection = selection;
    this.range = undefined;
    this.pop = undefined;

    this.inputElement = document.getElementById(id);
    this.inputElement.focus ??= () => {};
    this.inputElement.blur ??= () => {};
  }

  enter(range, pop) {
    this.range = range;
    this.pop = pop;
    this.selection.deactivate();
    this.inputElement.focus();
  }

  leave(range) {
    this.inputElement.blur();
    this.pop?.(range);
  }
}

class Search extends Tool {
  constructor(document, storage, data, selection) {
    super(document, storage, data, selection, "search");

    this.formElement = document.getElementById("search-form");
    this.createElement = document.getElementById("create");
    this.resultsElement = document.getElementById("results");
  }

  handlesEvent(event) {
    if (isFunctionKeyDown(event)) {
      return false;
    } else {
      return event.target?.closest?.("search");
    }
  }

  async handleEvent(event) {
    switch (event.type) {
      case "click":
        await this.click(event);
        break;
      case "input":
        await this.input(event);
        break;
      case "keydown":
        await this.keydown(event);
        break;
      case "submit":
        await this.submit(event);
        break;
    }
  }

  async click(event) {
    if (
      this.createElement.firstElementChild === event.target &&
      this.createElement.firstElementChild.textContent.length > 0
    ) {
      await this.data.create(
        this.createElement.firstElementChild.textContent,
      );
    }
    if (parseInt(event.target.id)) {
      await this.data.load(parseInt(event.target.id));
    }
  }

  input(event) {
    const value = event.target.value.trim();
    this.createElement.firstElementChild.textContent = value;
    this.showCreate();
  }

  async keydown(event) {
    if (event.metaKey && event.key === "Enter") {
      if (this.createElement.firstElementChild.textContent.length > 0) {
        await this.data.create(
          this.createElement.firstElementChild.textContent,
        );
      }
    }

    if (event.metaKey && event.key === "s") {
      event.preventDefault();
      this.leave();
      this.selection.activate();
    }
  }

  async select(index) {
    const target = this.resultsElement.children[index];
    if (target) {
      await this.data.load(parseInt(target.id));
    }
  }

  async submit(event) {
    event?.preventDefault();

    const input = this.inputElement.value?.trim();
    let results = [];

    if (input && input.length > 0) {
      try {
        results = await this.data.search(input);
      } catch (_) {
        results = [];
      }
    } else {
      this.hideCreate();
    }

    await this.#showResults(results);
    return results;
  }

  // Creates a search result list item that can load its keyed data.
  async #createResult(key) {
    const item = this.document.createElement("li");
    const text = this.document.createElement("span");
    const space = this.document.createElement("span");
    const date = this.document.createElement("span");

    item.id = key;
    item.append(text);
    item.append(space);
    item.append(date);
    item.addEventListener("click", this);

    text.className = "blurb";
    space.className = "space";
    date.className = "date";

    text.append("⋯");
    date.append("⋯");

    await this.storage.getMeta(key).then((meta) => {
      text.textContent = meta.blurb;
      date.textContent = meta.date.toLocaleString();
    });

    return item;
  }

  // Creates a list of search results.
  async #showResults(results) {
    while (this.resultsElement.hasChildNodes()) {
      this.resultsElement.removeChild(this.resultsElement.lastChild);
    }
    for (const result of results.slice(0, 9)) {
      const item = await this.#createResult(result);
      this.resultsElement.append(item);
    }
  }

  showCreate() {
    this.createElement.hidden =
      this.createElement.firstElementChild.textContent.length === 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  enter(range, pop) {
    this.showCreate();
    super.enter(range, pop);
  }

  leave() {
    this.hideCreate();
    super.leave();
  }
}

class Attribute extends Tool {
  constructor(document, storage, data, selection, editor, calculator) {
    super(document, storage, data, selection, "attribute");

    this.selection = selection;
    this.editor = editor;
    this.calculator = calculator;

    this.formElement = document.getElementById("attribute-form");
    this.footerElement = document.querySelector("footer");

    this.element = undefined;
    this.range = undefined;
  }

  handlesEvent(event) {
    return event.target?.closest?.("footer");
  }

  handleEvent(event) {
    switch (event.type) {
      case "input":
        this.input(event);
        break;
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      case "focusout":
        this.focusout(event);
        break;
    }
  }

  input(_) {
    this.inputElement.classList.add("dirty");
  }

  keydown(event) {
    if (event.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }

    if (event.metaKey && event.key === "e") {
      event.preventDefault();
      this.leave(this.range);
      this.selection.activate();
    }
  }

  submit(event) {
    event?.preventDefault();

    const value = this.inputElement.value;

    if (this.element) {
      if (this.element.tagName === "A") {
        this.editor.attribute(this.range, this.element, "href", value);
      }
      if (this.element.tagName === "OUTPUT") {
        this.editor.attribute(this.range, this.element, "data-expr", value);

        this.calculator.update(new Set([this.element]));

        if (this.range.isInText()) {
          this.range = this.range.transpose(this.element.firstChild);
        }
      }
    }
    this.inputElement.classList.remove("dirty");
    this.leave(this.range);
  }

  focusout() {
    this.inputElement.classList.remove("dirty");
  }

  showEditor(range) {
    const element = range.at.toElement();

    this.footerElement.hidden = false;
    this.inputElement.value = //
      element.getAttribute("href") ?? element.getAttribute("data-expr");

    if (element.htmlFor) {
      element.htmlFor.values().forEach((id) => {
        this.document.getElementById(id)?.classList.add("referenced");
      });
    }
  }

  hideEditor() {
    this.footerElement.hidden = true;

    this.document.querySelectorAll(".referenced").forEach((element) => {
      element.classList.remove("referenced");
    });
  }

  enter(range, pop) {
    const element = range.at.toElement();

    this.inputElement.value = //
      element.getAttribute("href") ?? element.getAttribute("data-expr");

    this.element = element;
    this.range = range;

    super.enter(range, pop);
  }
}

export class Tools {
  constructor(document, storage, data, selection, editor, calculator) {
    this.document = document;
    this.storage = storage;
    this.data = data;
    this.selection = selection;
    this.editor = editor;
    this.calculator = calculator;

    this.search = new Search(document, storage, data, selection);
    this.attribute = new Attribute(
      document,
      storage,
      data,
      selection,
      editor,
      calculator,
    );

    this.data.refresh = () => {
      this.search.submit();
      this.search.leave();
      this.attribute.leave();
      selection.refresh();
      editor.refresh();
    };
  }
}
