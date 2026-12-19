// Pure logic for Family Groceries: normalization, synonyms, dedupe.
// Works in the browser (window.GroceryLogic) and in Node (module.exports).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GroceryLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Hebrew/English/Russian synonyms -> canonical English key.
  var SYNONYMS = {
    'milk': 'milk', 'חלב': 'milk',
    'egg': 'eggs', 'eggs': 'eggs', 'ביצה': 'eggs', 'ביצים': 'eggs',
    'bread': 'bread', 'לחם': 'bread',
    'cheese': 'cheese', 'גבינה': 'cheese', 'גבינות': 'cheese',
    'yogurt': 'yogurt', 'yoghurt': 'yogurt', 'יוגורט': 'yogurt',
    'chicken': 'chicken', 'עוף': 'chicken',
    'rice': 'rice', 'אורז': 'rice',
    'pasta': 'pasta', 'פסטה': 'pasta',
    'tomato': 'tomatoes', 'tomatoes': 'tomatoes',
    'עגבנייה': 'tomatoes', 'עגבניה': 'tomatoes', 'עגבניות': 'tomatoes',
    'cucumber': 'cucumbers', 'cucumbers': 'cucumbers',
    'מלפפון': 'cucumbers', 'מלפפונים': 'cucumbers',
    'onion': 'onions', 'onions': 'onions', 'בצל': 'onions',
    'potato': 'potatoes', 'potatoes': 'potatoes',
    'תפוח אדמה': 'potatoes', 'תפוחי אדמה': 'potatoes',
    'apple': 'apples', 'apples': 'apples', 'תפוח': 'apples', 'תפוחים': 'apples',
    'banana': 'bananas', 'bananas': 'bananas', 'בננה': 'bananas', 'בננות': 'bananas',
    'coffee': 'coffee', 'קפה': 'coffee',
    'toilet paper': 'toilet paper', 'נייר טואלט': 'toilet paper',
    'dish soap': 'dish soap', 'סבון כלים': 'dish soap',
    'laundry detergent': 'laundry detergent', 'אבקת כביסה': 'laundry detergent',
    'butter': 'butter', 'חמאה': 'butter',
    'sugar': 'sugar', 'סוכר': 'sugar',
    'salt': 'salt', 'מלח': 'salt',
    'flour': 'flour', 'קמח': 'flour',
    'oil': 'oil', 'שמן': 'oil',
    'water': 'water', 'מים': 'water',
    'hummus': 'hummus', 'חומוס': 'hummus',
    'tahini': 'tahini', 'טחינה': 'tahini',
    'pita': 'pita', 'פיתה': 'pita', 'פיתות': 'pita',
    'meat': 'meat', 'בשר': 'meat',
    'fish': 'fish', 'דג': 'fish', 'דגים': 'fish',
    'carrot': 'carrots', 'carrots': 'carrots', 'גזר': 'carrots',
    'pepper': 'peppers', 'peppers': 'peppers', 'פלפל': 'peppers', 'פלפלים': 'peppers',
    'lemon': 'lemons', 'lemons': 'lemons', 'לימון': 'lemons', 'לימונים': 'lemons',
    'orange': 'oranges', 'oranges': 'oranges', 'תפוז': 'oranges', 'תפוזים': 'oranges',
    'garlic': 'garlic', 'שום': 'garlic',
    'honey': 'honey', 'דבש': 'honey',
    'chocolate': 'chocolate', 'שוקולד': 'chocolate',
    'shampoo': 'shampoo', 'שמפו': 'shampoo',
    'toothpaste': 'toothpaste', 'משחת שיניים': 'toothpaste',
    'paper towels': 'paper towels', 'מגבות נייר': 'paper towels',
    'trash bags': 'trash bags', 'שקיות זבל': 'trash bags',
    'молоко': 'milk', 'яйцо': 'eggs', 'яйца': 'eggs', 'хлеб': 'bread',
    'сыр': 'cheese', 'йогурт': 'yogurt', 'курица': 'chicken', 'рис': 'rice',
    'макароны': 'pasta', 'паста': 'pasta', 'помидор': 'tomatoes', 'помидоры': 'tomatoes',
    'огурец': 'cucumbers', 'огурцы': 'cucumbers', 'лук': 'onions',
    'картошка': 'potatoes', 'картофель': 'potatoes', 'яблоко': 'apples', 'яблоки': 'apples',
    'банан': 'bananas', 'бананы': 'bananas', 'кофе': 'coffee',
    'туалетная бумага': 'toilet paper', 'масло': 'butter', 'сахар': 'sugar',
    'соль': 'salt', 'мука': 'flour', 'вода': 'water', 'мясо': 'meat', 'рыба': 'fish',
    'морковь': 'carrots', 'перец': 'peppers', 'лимон': 'lemons', 'апельсин': 'oranges',
    'чеснок': 'garlic', 'мёд': 'honey', 'мед': 'honey', 'шоколад': 'chocolate',
    'шампунь': 'shampoo', 'зубная паста': 'toothpaste',
    'pumpkin': 'pumpkin', 'דלעת': 'pumpkin', 'тыква': 'pumpkin', 'sweet potato': 'sweet potato', 'בטטה': 'sweet potato', 'батат': 'sweet potato', 'mint': 'mint', 'נענע': 'mint', 'мята': 'mint', 'fruits': 'fruits', 'fruit': 'fruits', 'פירות': 'fruits', 'фрукты': 'fruits', 'ravioli': 'ravioli', 'רביולי': 'ravioli', 'равиоли': 'ravioli', 'red peppers': 'red peppers', 'פלפלים אדומים': 'red peppers', 'красный перец': 'red peppers', 'mushrooms': 'mushrooms', 'mushroom': 'mushrooms', 'פטריות': 'mushrooms', 'грибы': 'mushrooms', 'small raw honey': 'small raw honey', 'דבש לא מחומם קטן': 'small raw honey', 'asado': 'asado (hamburgers)', 'אסאדו': 'asado (hamburgers)', 'frozen mango': 'frozen mango', 'מנגו קפוא': 'frozen mango', 'cabbage': 'cabbage', 'כרוב': 'cabbage', 'капуста': 'cabbage', 'white potatoes': 'white potatoes', 'white potato': 'white potatoes', 'תפוח אדמה לבן': 'white potatoes', 'guava': 'guava', 'גויאבה': 'guava', 'гуава': 'guava', 'pomegranate': 'pomegranate', 'רימון': 'pomegranate', 'гранат': 'pomegranate', 'lettuce': 'lettuce', 'חסה': 'lettuce', 'салат': 'lettuce', 'laundry liquid': 'laundry liquid', 'נוזל כביסה': 'laundry liquid', 'נייר סופג': 'paper towels', 'бумажные полотенца': 'paper towels'
  };

  function normalizeName(name) {
    return String(name == null ? '' : name)
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"()\[\]{}\/\\|@#$%^&*_+=<>~`-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Canonical dedupe key for an item name.
  function itemKey(name) {
    var n = normalizeName(name);
    if (!n) return '';
    if (SYNONYMS[n]) return SYNONYMS[n];
    // Try stripping a trailing plural "s" for unknown English words.
    if (n.length > 3 && n.endsWith('s')) {
      var singular = n.slice(0, -1);
      if (SYNONYMS[singular]) return SYNONYMS[singular];
    }
    return n;
  }

  // items: array of {name, ...}. Returns existing item with same key or null.
  function findDuplicate(items, name) {
    var key = itemKey(name);
    if (!key) return null;
    for (var i = 0; i < items.length; i++) {
      if (itemKey(items[i].name) === key) return items[i];
    }
    return null;
  }

  function isDuplicate(items, name) {
    return findDuplicate(items, name) !== null;
  }

  var DEFAULT_BASELINE = [
    "Pumpkin", "Sweet potato", "Cucumbers", "Mint", "Toilet paper", "Paper towels", "Fruits", "Ravioli", "Red peppers", "Mushrooms", "Small raw honey", "Meat", "Asado (hamburgers)", "Frozen mango", "Milk", "Eggs", "Oranges", "Cabbage", "White potatoes", "Guava", "Pomegranate", "Tahini", "Tomatoes", "Lettuce", "Laundry liquid"
  ];

  return {
    SYNONYMS: SYNONYMS,
    normalizeName: normalizeName,
    itemKey: itemKey,
    findDuplicate: findDuplicate,
    isDuplicate: isDuplicate,
    DEFAULT_BASELINE: DEFAULT_BASELINE
  };
});
