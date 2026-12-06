const {readFileSync} = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = readFileSync(new URL('../index.js', `file://${__filename}`), 'utf8');

function element() {
  return {
    children: [], events: {}, style: {}, classList: { add() {} },
    set innerHTML(value) { if (value === '') this.children.length = 0; },
    appendChild(node) { this.children.push(node); },
    addEventListener(event, handle) { this.events[event] = handle; },
    dispatch(event) { this.events[event]({ preventDefault() {}, key: 'Enter' }); },
  };
}

test('corrupt storage does not prevent adding and independently deleting tasks', () => {
  const controls = Object.fromEntries(['submit-btn','todo-input','todo-list'].map(id => [id, element()]));
  let stored = '{';
  vm.runInNewContext(source, {
    document: {
      addEventListener(event, handle) { assert.equal(event, 'DOMContentLoaded'); handle(); },
      getElementById: id => controls[id], createElement: element,
    },
    localStorage: { getItem: () => stored, setItem: (_key, value) => { stored = value; } },
    Date: { now: () => 1750000000000 },
  });
  controls['todo-input'].value = 'First';
  controls['submit-btn'].dispatch('click');
  controls['todo-input'].value = 'Second';
  controls['todo-input'].dispatch('keydown');
  assert.equal(new Set(JSON.parse(stored).map(todo => todo.id)).size, 2);
  controls['todo-list'].children[1].children[1].children[1].dispatch('click');
  assert.deepEqual(JSON.parse(stored).map(todo => todo.title), ['First']);
});
