const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../i18n.js'), 'utf8');

function setup(preference, confirmation = true) {
  const nodes = [
    { nodeValue: '  Learning paths  ', parentElement: { closest: () => null } },
    { nodeValue: 'Learning paths', parentElement: { closest: () => ({}) } }
  ];
  const attributes = { 'aria-label': 'Navigation', title: 'Toggle menu' };
  const element = {
    hasAttribute: name => Object.hasOwn(attributes, name),
    getAttribute: name => attributes[name],
    setAttribute: (name, value) => { attributes[name] = value; }
  };
  let saved = preference;
  let reloaded = false;
  const selector = { value: preference || 'en' };
  const document = {
    documentElement: { lang: 'en' },
    createTreeWalker: () => {
      let index = 0;
      return { nextNode() { this.currentNode = nodes[index++]; return !!this.currentNode; } };
    },
    querySelectorAll: () => [element],
    addEventListener: () => {},
    getElementById: () => selector
  };
  const context = {
    document, window: {}, NodeFilter: { SHOW_TEXT: 4 }, console,
    localStorage: { getItem: () => saved, setItem: (key, value) => { saved = value; } },
    location: { reload: () => { reloaded = true; } },
    queueMicrotask: () => {}, alert: () => {}, confirm: () => confirmation
  };
  vm.runInNewContext(source, context);
  return { document, nodes, attributes, selector, i18n: context.window.SiteI18n, saved: () => saved, reloaded: () => reloaded };
}

test('Ukrainian translates text and accessibility labels without touching code', () => {
  const result = setup('uk');
  result.i18n.translatePage();
  assert.equal(result.document.documentElement.lang, 'uk');
  assert.equal(result.nodes[0].nodeValue, '  Навчальні маршрути  ');
  assert.equal(result.nodes[1].nodeValue, 'Learning paths');
  assert.equal(result.attributes['aria-label'], 'Навігація');
  assert.equal(result.attributes.title, 'Відкрити меню');
  assert.equal(result.i18n.t('Play', 'Відтворити'), 'Відтворити');
});

test('English remains unchanged and switching persists the preference', () => {
  const result = setup(null);
  result.i18n.translatePage();
  assert.equal(result.document.documentElement.lang, 'en');
  assert.equal(result.nodes[0].nodeValue, '  Learning paths  ');
  assert.equal(result.i18n.t('Play', 'Відтворити'), 'Play');
  result.i18n.setLanguage('uk');
  assert.equal(result.saved(), 'uk');
  assert.equal(result.reloaded(), true);
});

test('cancelling a language change preserves the current page and preference', () => {
  const result = setup('uk', false);
  result.selector.value = 'en';
  result.i18n.setLanguage('en');
  assert.equal(result.selector.value, 'uk');
  assert.equal(result.saved(), 'uk');
  assert.equal(result.reloaded(), false);
});
