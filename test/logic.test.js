// Run: node test/logic.test.js
const assert = require('assert');
const { normalizeName, itemKey, findDuplicate, isDuplicate, DEFAULT_BASELINE } =
  require('../js/logic.js');

let passed = 0;
function check(label, fn) {
  fn();
  passed++;
  console.log('ok -', label);
}

check('normalize trims, lowercases, collapses spaces', () => {
  assert.strictEqual(normalizeName('  Whole   Milk '), 'whole milk');
});

check('normalize strips punctuation', () => {
  assert.strictEqual(normalizeName('Milk!'), 'milk');
  assert.strictEqual(normalizeName('"eggs",'), 'eggs');
});

check('same item, different case/spacing = same key', () => {
  assert.strictEqual(itemKey('Milk'), itemKey('  milk '));
  assert.strictEqual(itemKey('TOILET   PAPER'), itemKey('toilet paper'));
});

check('singular/plural merge', () => {
  assert.strictEqual(itemKey('egg'), itemKey('Eggs'));
  assert.strictEqual(itemKey('tomato'), itemKey('tomatoes'));
  assert.strictEqual(itemKey('banana'), itemKey('Bananas'));
});

check('Hebrew/English synonyms merge', () => {
  assert.strictEqual(itemKey('חלב'), itemKey('Milk'));
  assert.strictEqual(itemKey('ביצים'), itemKey('eggs'));
  assert.strictEqual(itemKey('לחם'), itemKey('bread'));
  assert.strictEqual(itemKey('עגבניות'), itemKey('Tomatoes'));
  assert.strictEqual(itemKey('תפוחי אדמה'), itemKey('potatoes'));
  assert.strictEqual(itemKey('נייר טואלט'), itemKey('Toilet paper'));
  assert.strictEqual(itemKey('קפה'), itemKey('coffee'));
});

check('different items stay different', () => {
  assert.notStrictEqual(itemKey('milk'), itemKey('cheese'));
  assert.notStrictEqual(itemKey('תפוח'), itemKey('תפוח אדמה')); // apple vs potato
});

check('findDuplicate finds across languages', () => {
  const items = [{ name: 'Milk' }, { name: 'לחם' }, { name: 'Birthday candles' }];
  assert.strictEqual(findDuplicate(items, 'חלב').name, 'Milk');
  assert.strictEqual(findDuplicate(items, 'Bread').name, 'לחם');
  assert.strictEqual(findDuplicate(items, 'birthday  candles!').name, 'Birthday candles');
  assert.strictEqual(findDuplicate(items, 'Honey'), null);
  assert.strictEqual(isDuplicate(items, 'MILK'), true);
  assert.strictEqual(isDuplicate(items, 'Honey'), false);
});

check('empty names have empty key and no duplicate', () => {
  assert.strictEqual(itemKey('   '), '');
  assert.strictEqual(findDuplicate([{ name: 'Milk' }], ''), null);
});

check('default baseline has no internal duplicates', () => {
  const keys = DEFAULT_BASELINE.map(itemKey);
  assert.strictEqual(new Set(keys).size, keys.length);
  assert.ok(DEFAULT_BASELINE.length >= 15);
});

console.log(`\nAll ${passed} tests passed.`);

// Russian merges with English/Hebrew
const assert2 = require('assert');
assert2.strictEqual(itemKey('Молоко'), 'milk');
assert2.ok(findDuplicate([{name:'Milk'}], 'молоко'));
assert2.ok(findDuplicate([{name:'Хлеб'}], 'לחם'));
console.log('ok - Russian synonyms merge');
