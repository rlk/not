import { JSDOM } from 'jsdom'
import { Editor } from './editor.js'

test('stuff', () => {
  const dom = new JSDOM(`<html><body>alpha bravo charlie</body></html>`);
  const { window } = dom;
  const { document } = window;

  const range = document.createRange();
  range.setStart(document.body.firstChild, 6);
  range.setEnd(document.body.firstChild, 11);

  window.getSelection().addRange(range);

  const editor = new Editor(document);
  editor.strong(window.getSelection());

  expect(document.body.innerHTML).toEqual("alpha <strong>bravo</strong> charlie");
});
