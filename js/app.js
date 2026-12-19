(function () {
  'use strict';
  var Logic = window.GroceryLogic;
  var store = window.GroceryStore;
  var state = { baseline: Logic.DEFAULT_BASELINE.map(function(n,i){return {id:'preview'+i,name:n};}), week: [] };
  var editingBaseline = false;
  var knownBaseline = null; var glowing = {}; var pendingFly = null;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    badge: $('mode-badge'), footerMode: $('footer-mode'),
    authBar: $('auth-bar'), authStatus: $('auth-status'), authButton: $('auth-button'),
    weekList: $('week-list'), doneList: $('done-list'),
    weekEmpty: $('week-empty'), doneHeading: $('done-heading'),
    baselineList: $('baseline-list'),
    addForm: $('add-form'), addInput: $('add-input'), toast: $('toast'),
    baselineAddForm: $('baseline-add-form'), baselineAddInput: $('baseline-add-input'),
    editBaseline: $('edit-baseline'), resetWeek: $('reset-week')
  };


  // ── Languages: English / Russian / Hebrew ────────────────────────────────
  var STR = {
    en: { title:'🛒 Groceries', signIn:'Sign in', signOut:'Sign out',
      signInPrompt:'First tap Sign in 👇 Choose your Gmail. No new account, no phone needed.', signedInAs:'',
      thisWeek:'🛒 List', newWeek:'New week', addPlaceholder:'Add…',
      add:'↑', weekEmpty:'Empty — tap below 👇',
      done:'✓', baseline:'👇 Tap to add', edit:'✏️',
      baselineHint:"Tap a checkbox to put it on this week's list. Tap again to take it off.",
      baselinePlaceholder:'New baseline item…', addToBaseline:'↑',
      footer:'Free & open source', demo:'Demo', live:'Live',
      demoFooter:'Demo mode — saved on this phone only.',
      liveFooter:'Live — synced with the family.',
      alreadyList:'Already on the list: ', alreadyBaseline:'Already in the baseline: ',
      weekEmptyToast:'This week is already empty.',
      confirmReset:"Start a new week? This clears this week's list for everyone. The baseline stays.",
      newWeekStarted:'New week started.', signInFailed:'Sign-in failed — try again.', you:'You' },
    ru: { title:'🛒 Покупки', signIn:'Войти', signOut:'Выйти',
      signInPrompt:'Сначала нажмите «Войти» 👇 Выберите свою почту Gmail. Новый аккаунт и телефон не нужны.', signedInAs:'',
      thisWeek:'🛒 Список', newWeek:'Новая неделя', addPlaceholder:'Добавить…',
      add:'↑', weekEmpty:'Пусто — нажмите ниже 👇',
      done:'✓', baseline:'👇 Нажмите', edit:'✏️',
      baselineHint:'Нажмите на квадратик, чтобы добавить продукт в список на эту неделю. Нажмите ещё раз, чтобы убрать.',
      baselinePlaceholder:'Новый обычный продукт…', addToBaseline:'↑',
      footer:'Бесплатно и открыто', demo:'Демо', live:'Онлайн',
      demoFooter:'Демо — сохраняется только на этом телефоне.',
      liveFooter:'Онлайн — общий список всей семьи.',
      alreadyList:'Уже есть в списке: ', alreadyBaseline:'Уже есть в обычных: ',
      weekEmptyToast:'Список на эту неделю уже пуст.',
      confirmReset:'Начать новую неделю? Список на эту неделю очистится у всех. Обычные продукты останутся.',
      newWeekStarted:'Новая неделя началась.', signInFailed:'Не удалось войти — попробуйте ещё раз.', you:'Вы' },
    he: { title:'🛒 קניות', signIn:'התחברות', signOut:'התנתקות',
      signInPrompt:'קודם לחצו «התחברות» 👇 בחרו את המייל שלכם. לא צריך חשבון חדש ולא טלפון.', signedInAs:'',
      thisWeek:'🛒 רשימה', newWeek:'שבוע חדש', addPlaceholder:'להוסיף…',
      add:'↑', weekEmpty:'ריק — לחצו למטה 👇',
      done:'✓', baseline:'👇 לחצו להוספה', edit:'✏️',
      baselineHint:'לחצו על התיבה כדי להוסיף לרשימת השבוע. לחצו שוב כדי להסיר.',
      baselinePlaceholder:'פריט קבוע חדש…', addToBaseline:'↑',
      footer:'חינם וקוד פתוח', demo:'דמו', live:'חי',
      demoFooter:'מצב דמו — נשמר רק בטלפון הזה.',
      liveFooter:'חי — מסונכרן עם המשפחה.',
      alreadyList:'כבר ברשימה: ', alreadyBaseline:'כבר ברשימה הקבועה: ',
      weekEmptyToast:'רשימת השבוע כבר ריקה.',
      confirmReset:'להתחיל שבוע חדש? רשימת השבוע תימחק לכולם. הרשימה הקבועה נשארת.',
      newWeekStarted:'שבוע חדש התחיל.', signInFailed:'ההתחברות נכשלה — נסו שוב.', you:'אתה' }
  };
  // Display names for the seeded baseline, per language (stored name stays English).
  var ITEM_NAMES = {
    'pumpkin':{ru:'Тыква',he:'דלעת'},
    'sweet potato':{ru:'Батат',he:'בטטה'},
    'cucumbers':{ru:'Огурцы',he:'מלפפונים'},
    'mint':{ru:'Мята',he:'נענע'},
    'toilet paper':{ru:'Туалетная бумага',he:'נייר טואלט'},
    'paper towels':{ru:'Бумажные полотенца',he:'נייר סופג'},
    'fruits':{ru:'Фрукты',he:'פירות'},
    'ravioli':{ru:'Равиоли',he:'רביולי'},
    'red peppers':{ru:'Красный перец',he:'פלפלים אדומים'},
    'mushrooms':{ru:'Грибы',he:'פטריות'},
    'small raw honey':{ru:'Мёд маленький',he:'דבש לא מחומם קטן'},
    'meat':{ru:'Мясо',he:'בשר'},
    'asado (hamburgers)':{ru:'Асадо (гамбургеры)',he:'אסאדו (המבורגרים)'},
    'asado hamburgers':{ru:'Асадо (гамбургеры)',he:'אסאדו (המבורגרים)'},
    'asado':{ru:'Асадо',he:'אסאדו'},
    'frozen mango':{ru:'Замороженное манго',he:'מנגו קפוא'},
    'milk':{ru:'Молоко',he:'חלב'},
    'eggs':{ru:'Яйца',he:'ביצים'},
    'oranges':{ru:'Апельсины',he:'תפוזים'},
    'cabbage':{ru:'Капуста',he:'כרוב'},
    'white potatoes':{ru:'Белый картофель',he:'תפוח אדמה לבן'},
    'guava':{ru:'Гуава',he:'גויאבה'},
    'pomegranate':{ru:'Гранат',he:'רימון'},
    'tahini':{ru:'Тахини',he:'טחינה'},
    'tomatoes':{ru:'Помидоры',he:'עגבניות'},
    'lettuce':{ru:'Салат',he:'חסה'},
    'laundry liquid':{ru:'Гель для стирки',he:'נוזל כביסה'}
  };
  var langParam = new URLSearchParams(location.search).get('lang');
  var lang = (langParam === 'ru' || langParam === 'he') ? langParam : localStorage.getItem('fg-lang');
  if (langParam === 'ru' || langParam === 'he') localStorage.setItem('fg-lang', langParam);
  if (lang !== 'ru' && lang !== 'he')
    lang = (navigator.language || '').slice(0,2) === 'ru' ? 'ru' : 'he';
  function t(k) { return (STR[lang] && STR[lang][k]) || STR.en[k] || k; }

  var ICONS = { pumpkin:'🎃','sweet potato':'🍠',cucumbers:'🥒',mint:'🌿','toilet paper':'🧻',
    'paper towels':'🧻',fruits:'🍎',ravioli:'🥟','red peppers':'🫑',mushrooms:'🍄',
    'small raw honey':'🍯',meat:'🥩','asado (hamburgers)':'🍔','frozen mango':'🥭',milk:'🥛',
    eggs:'🥚',oranges:'🍊',cabbage:'🥬','white potatoes':'🥔',guava:'🍈',pomegranate:'🍎',
    tahini:'🥣',tomatoes:'🍅',lettuce:'🥬','laundry liquid':'🧴' };
  var KEYWORD_ICONS = [
    [["אגס","груш"],"🍐"],
    [["שזיף","слив"],"🍑"],
    [["משמש","абрикос"],"🍑"],
    [["דובדבן","вишн"],"🍒"],
    [["פטל","малин"],"🍓"],
    [["אוכמניות","черник"],"🫐"],
    [["מלון","дын"],"🍈"],
    [["קיווי","киви"],"🥝"],
    [["ליצ׳י","личи"],"🍒"],
    [["פסיפלורה","маракуй"],"🍈"],
    [["קלמנטינה","мандарин"],"🍊"],
    [["אשכולית","грейпфрут"],"🍊"],
    [["פומלה","помело"],"🍊"],
    [["אבטיח","арбуз"],"🍉"],
    [["חציל","баклажан"],"🍆"],
    [["קישוא","кабачок"],"🥒"],
    [["דלורית","тыкв"],"🎃"],
    [["סלק","свёкл"],"🍠"],
    [["צנון","редис"],"🥕"],
    [["קולורבי","кольраби"],"🥬"],
    [["כרובית","цветная капуста"],"🥦"],
    [["ברוקולי","брокколи"],"🥦"],
    [["אפונה","горох"],"🫛"],
    [["שעועית","фасоль"],"🫘"],
    [["עדשים","чечевиц"],"🫘"],
    [["חומוס גרגרים","нут"],"🫘"],
    [["תירס","кукуруз"],"🌽"],
    [["פטרוזיליה","петрушк"],"🌿"],
    [["כוסברה","кинз"],"🌿"],
    [["שמיר","укроп"],"🌿"],
    [["בזיליקום","базилик"],"🌿"],
    [["רוזמרין","розмарин"],"🌿"],
    [["טימין","тимьян"],"🌿"],
    [["אורגנו","орегано"],"🌿"],
    [["עלי דפנה","лавровый"],"🍃"],
    [["בצל ירוק","зелёный лук"],"🧅"],
    [["כרישה","порей"],"🧅"],
    [["סלרי","сельдерей"],"🥬"],
    [["תרד","шпинат"],"🥬"],
    [["מנגולד","мангольд"],"🥬"],
    [["רוקט","рукол"],"🥬"],
    [["נבטים","ростк"],"🌱"],
    [["ג׳ינג׳ר","имбир"],"🫚"],
    [["כורכום","куркум"],"🧂"],
    [["קינמון","кориц"],"🧂"],
    [["וניל","ваниль"],"🍦"],
    [["קקאו","какао"],"🍫"],
    [["אסאדו","асадо"],"🥩"],
    [["אנטריקוט","антрекот"],"🥩"],
    [["פילה","филе"],"🥩"],
    [["צלעות","рёбр"],"🍖"],
    [["כנפיים","крылышк"],"🍗"],
    [["שוקיים","голен"],"🍗"],
    [["חזה עוף","куриное филе"],"🍗"],
    [["הודו","индейк"],"🦃"],
    [["כבש","баранин"],"🍖"],
    [["עגל","телятин"],"🥩"],
    [["טחון","фарш"],"🥩"],
    [["קציצות","котлет"],"🧆"],
    [["דניס","денис"],"🐟"],
    [["לברק","лаврак"],"🐟"],
    [["אמנון","тилапи"],"🐟"],
    [["קרפיון","карп"],"🐟"],
    [["הרינג","селёдк"],"🐟"],
    [["מקרל","скумбри"],"🐟"],
    [["קלמרי","кальмар"],"🦑"],
    [["תמנון","осьминог"],"🐙"],
    [["מולים","мидии"],"🦪"],
    [["סרטן","краб"],"🦀"],
    [["לובסטר","лобстер"],"🦞"],
    [["לחמניות","булочк"],"🥐"],
    [["קרואסון","круассан"],"🥐"],
    [["בורקס","бурекас"],"🥐"],
    [["מלאווח","малавах"],"🫓"],
    [["ג׳חנון","жахнун"],"🥐"],
    [["חלה","хала"],"🍞"],
    [["בגט","багет"],"🥖"],
    [["טוסט","тост"],"🍞"],
    [["פריכיות","хлебц"],"🍘"],
    [["מצות","маца"],"🫓"],
    [["טורטייה","тортиль"],"🌯"],
    [["לאפה","лафа"],"🫓"],
    [["אטריות","лапш"],"🍜"],
    [["נודלס","нудл"],"🍜"],
    [["קוסקוס","кускус"],"🍚"],
    [["בורגול","булгур"],"🍚"],
    [["קינואה","киноа"],"🍚"],
    [["כוסמת","гречк"],"🍚"],
    [["סולת","манк"],"🍚"],
    [["פתיתים","птитим"],"🍚"],
    [["ניוקי","ньокки"],"🥔"],
    [["כיסונים","пельмен"],"🥟"],
    [["קרפלך","креплах"],"🥟"],
    [["בלינצ׳ס","блинчик"],"🥞"],
    [["לביבות","оладь"],"🥞"],
    [["חביתה","омлет"],"🍳"],
    [["שקשוקה","шакшук"],"🍳"],
    [["סוכריות","конфет"],"🍬"],
    [["מסטיק","жвачк"],"🍬"],
    [["מרשמלו","маршмеллоу"],"🍬"],
    [["חלווה","халв"],"🍬"],
    [["ריבה","варень"],"🍓"],
    [["ממרח","спред"],"🍫"],
    [["נוטלה","нутелл"],"🍫"],
    [["חמאת בוטנים","арахисовая паста"],"🥜"],
    [["שקדים","миндал"],"🌰"],
    [["אגוזי מלך","грецкий орех"],"🌰"],
    [["קשיו","кешью"],"🌰"],
    [["פיסטוק","фисташк"],"🌰"],
    [["גרעינים","семечк"],"🌻"],
    [["צימוקים","изюм"],"🍇"],
    [["תמרים","финик"],"🌴"],
    [["קוקוס","кокос"],"🥥"],
    [["מיץ תפוזים","апельсиновый сок"],"🧃"],
    [["לימונדה","лимонад"],"🍋"],
    [["סודה","содов"],"🥤"],
    [["אייס קפה","айс кофе"],"🧋"],
    [["נס קפה","растворимый кофе"],"☕"],
    [["קפסולות","капсул"],"☕"],
    [["שוקו","шоколадное молоко"],"🧋"],
    [["וודקה","водк"],"🍸"],
    [["וויסקי","виски"],"🥃"],
    [["ערק","арак"],"🍸"],
    [["שמפניה","шампанск"],"🍾"],
    [["גבינה צהובה","жёлтый сыр"],"🧀"],
    [["מוצרלה","моцарелл"],"🧀"],
    [["פרמזן","пармезан"],"🧀"],
    [["בולגרית","болгарский сыр"],"🧀"],
    [["פטה","фета"],"🧀"],
    [["ריקוטה","рикотт"],"🧀"],
    [["מסקרפונה","маскарпоне"],"🧀"],
    [["גבינת שמנת","сливочный сыр"],"🧀"],
    [["אשל","эшель"],"🍶"],
    [["גיל","гиль"],"🍶"],
    [["רוויון","кефир"],"🍶"],
    [["שמנת חמוצה","сметан"],"🍶"],
    [["מרגרינה","маргарин"],"🧈"],
    [["מיונז","майонез"],"🥚"],
    [["חומוס","хумус"],"🥣"],
    [["מטבוחה","матбух"],"🍅"],
    [["סחוג","схуг"],"🌶️"],
    [["עמבה","амба"],"🥭"],
    [["זעתר","заатар"],"🌿"],
    [["סומאק","сумах"],"🧂"],
    [["שומשום","кунжут"],"🌾"],
    [["פרג","мак"],"🌾"],
    [["קמח תופח","мука"],"🌾"],
    [["שמרים","дрожж"],"🍞"],
    [["אבקת אפייה","разрыхлитель"],"🧂"],
    [["סודה לשתייה","пищевая сода"],"🧂"],
    [["חומץ","уксус"],"🍶"],
    [["רוטב סויה","соевый соус"],"🍶"],
    [["טריאקי","терияки"],"🍶"],
    [["צ׳ילי מתוק","сладкий чили"],"🌶️"],
    [["שמן זית","оливковое масло"],"🫒"],
    [["שמן קנולה","рапсовое масло"],"🫒"],
    [["שמן קוקוס","кокосовое масло"],"🥥"],
    [["נייר אפייה","пергамент"],"🧻"],
    [["ניילון נצמד","плёнк"],"🧻"],
    [["אלומיניום","фольг"],"🧻"],
    [["שקיות אשפה","мусорные пакеты"],"🗑️"],
    [["אקונומיקה","отбеливатель"],"🧴"],
    [["נוזל כלים","средство для посуды"],"🧴"],
    [["מרכך כביסה","кондиционер для белья"],"🧴"],
    [["אבקת כביסה","стиральный порошок"],"🧴"],
    [["מטליות","салфетк"],"🧻"],
    [["מגבונים","влажные салфетк"],"🧻"],
    [["חיתולים","подгузник"],"👶"],
    [["טישו","платочк"],"🤧"],
    [["צמר גפן","ват"],"🧻"],
    [["פלסטר","пластыр"],"🩹"],
    [["קרם","крем"],"🧴"],
    [["דאודורנט","дезодорант"],"🧴"],
    [["בושם","духи"],"🧴"],
    [["סכין גילוח","бритв"],"🪒"],
    [["אוכל לכלב","корм для собак"],"🐶"],
    [["אוכל לחתול","корм для кошек"],"🐱"],
    [["חול לחתול","наполнитель"],"🐱"],
    [["פרחים","цвет"],"💐"],
    [["נרות שבת","свеч"],"🕯️"],
    [["גפרורים","спичк"],"🔥"],
    [["מצית","зажигалк"],"🔥"],
    [['שווארמה','shawarma','шаурм'],'🌯'],[['פלאפל','falafel','фалафель'],'🧆'],
    [['חומוס','hummus'],'🥣'],[['שניצל','schnitzel','шницель'],'🍗'],[['קבב','kebab','кебаб'],'🍢'],
    [['נקניק','sausage','колбас','сосиск'],'🌭'],[['טונה','tuna','тунец'],'🐟'],[['סלמון','salmon','лосось'],'🍣'],
    [['שרימפס','shrimp','кревет'],'🍤'],[['מרק','soup','суп'],'🍲'],[['סלט','salad','салат'],'🥗'],
    [['צ׳יפס',"צ'יפס",'fries','картошка фри'],'🍟'],[['פופקורן','popcorn','попкорн'],'🍿'],
    [['במבה','bamba'],'🥜'],[['ביסלי','bisli'],'🍿'],[['חטיף','snack','снек'],'🍿'],
    [['קרקר','cracker','крекер'],'🍘'],[['וופל','waffle','вафл'],'🧇'],[['פנקייק','pancake','блин'],'🥞'],
    [['קורנפלקס','cereal','хлопья'],'🥣'],[['גרנולה','granola','гранола'],'🥣'],[['שיבולת','oats','овсян'],'🌾'],
    [['קטשופ','ketchup','кетчуп'],'🍅'],[['מיונז','mayo','майонез'],'🥚'],[['חרדל','mustard','горчиц'],'🌭'],
    [['רוטב','sauce','соус'],'🍶'],[['תבלין','spice','специ'],'🧂'],[['פפריקה','paprika','паприк'],'🌶️'],
    [['חריף','hot pepper','чили'],'🌶️'],[['חמוצים','pickles','солень'],'🥒'],[['זיתים','olives','оливки'],'🫒'],
    [['שמנת','cream','сливки'],'🍶'],[['קוטג','cottage','творог'],'🧀'],[['לבן','leben'],'🍶'],
    [['מילקי','milky'],'🍮'],[['מעדן','pudding','пудинг'],'🍮'],[['דני','dani'],'🍮'],
    [['שוקו','chocolate milk','шоколадное молоко'],'🧋'],[['שוקולד','chocolate','шоколад'],'🍫'],
    [['קפה','coffee','кофе'],'☕'],[['תה','tea','чай'],'🍵'],[['מיץ','juice','сок'],'🧃'],
    [['קולה','cola','кола'],'🥤'],[['בירה','beer','пиво'],'🍺'],[['יין','wine','вино'],'🍷'],
    [['מים','water','вода'],'💧'],[['חלב','milk','молоко'],'🥛'],[['גבינה','cheese','сыр'],'🧀'],
    [['יוגורט','yogurt','йогурт'],'🍶'],[['חמאה','butter','масло'],'🧈'],[['ביצ','egg','яйц'],'🥚'],
    [['לחם','bread','хлеб'],'🍞'],[['פיתה','pita','пита'],'🫓'],[['עוג','cake','торт','пирог'],'🎂'],
    [['עוגיות','cookie','печень'],'🍪'],[['גלידה','ice cream','морожен'],'🍦'],[['סוכר','sugar','сахар'],'🍬'],
    [['מלח','salt','соль'],'🧂'],[['אורז','rice','рис'],'🍚'],[['פסטה','pasta','макарон'],'🍝'],
    [['קמח','flour','мука'],'🌾'],[['שמן','oil','масло растительное'],'🫒'],[['דבש','honey','мёд','мед'],'🍯'],
    [['עוף','chicken','куриц'],'🍗'],[['בשר','meat','мясо'],'🥩'],[['דג','fish','рыб'],'🐟'],
    [['המבורגר','burger','бургер'],'🍔'],[['פיצה','pizza','пицц'],'🍕'],[['סושי','sushi','суши'],'🍣'],
    [['תפוח אדמה','potato','картоф'],'🥔'],[['בטטה','sweet potato','батат'],'🍠'],[['עגבני','tomato','помидор'],'🍅'],
    [['מלפפון','cucumber','огурец','огурц'],'🥒'],[['גזר','carrot','морков'],'🥕'],[['בצל','onion','лук'],'🧅'],
    [['שום','garlic','чеснок'],'🧄'],[['פלפל','pepper','перец'],'🫑'],[['חסה','lettuce','салат'],'🥬'],
    [['כרוב','cabbage','капуст'],'🥬'],[['פטריות','mushroom','гриб'],'🍄'],[['תירס','corn','кукуруз'],'🌽'],
    [['אבוקדו','avocado','авокадо'],'🥑'],[['לימון','lemon','лимон'],'🍋'],[['תפוז','קלמנטינ','מנדרינ','פומל','אשכולי','orange','апельсин'],'🍊'],
    [['בננה','banana','банан'],'🍌'],[['תפוח','apple','яблок'],'🍎'],[['ענבים','grape','виноград'],'🍇'],
    [['אבטיח','watermelon','арбуз'],'🍉'],[['תות','strawberr','клубник'],'🍓'],[['מנגו','mango','манго'],'🥭'],
    [['אננס','pineapple','ананас'],'🍍'],[['אפרסק','peach','персик'],'🍑'],[['רימון','pomegranate','гранат'],'🍎'],
    [['נייר טואלט','toilet paper','туалетная'],'🧻'],[['נייר','paper','бумаг'],'🧻'],[['סבון','soap','мыло'],'🧼'],
    [['שמפו','shampoo','шампунь'],'🧴'],[['כביסה','laundry','стирк'],'🧴'],[['משחת שיניים','toothpaste','зубная'],'🪥'],
    [['מברשת','brush','щётк','щетк'],'🪥'],[['שקיות','bags','пакет'],'🛍️'],[['נרות','candle','свеч'],'🕯️'],
    [['סוללות','batter','батарей'],'🔋'],[['אגוז','nut','орех'],'🥜'],[['זית','olive','олив'],'🫒'],
    [['חומוס','hummus','хумус'],'🥣'],[['טחינה','tahini','тахини'],'🥣'],[['רביולי','ravioli','равиоли'],'🥟'],
    [['דלעת','pumpkin','тыкв'],'🎃'],[['נענע','mint','мят'],'🌿'],[['גויאבה','guava','гуав'],'🍈'],
    [['פירות','fruit','фрукт'],'🍎'],[['ירקות','vegetable','овощ'],'🥦'],[['ברוקולי','broccoli','брокколи'],'🥦']
  ];
  function iconFor(name){
    var key = Logic.itemKey(name);
    if (ICONS[key]) return ICONS[key];
    var low = String(name).toLowerCase();
    for (var i=0;i<KEYWORD_ICONS.length;i++){
      var words = KEYWORD_ICONS[i][0];
      for (var j=0;j<words.length;j++) if (low.indexOf(words[j]) >= 0) return KEYWORD_ICONS[i][1];
    }
    return '🛒';
  }
  function displayName(name) {
    var key = Logic.itemKey(name);
    return (ITEM_NAMES[key] && ITEM_NAMES[key][lang]) || name;
  }
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.title = t('title');
    $('app-title').textContent = t('title');
    document.title = lang==='ru' ? 'Покупки' : 'קניות';
    var mf = document.getElementById('app-manifest');
    if (mf) mf.href = lang==='ru' ? 'manifest-ru.webmanifest' : 'manifest.webmanifest';
    $('week-heading').textContent = t('thisWeek');
    els.resetWeek.textContent = '🔄 ' + t('newWeek');
    els.resetWeek.hidden = !canReset();
    els.addInput.placeholder = t('addPlaceholder');
    $('add-button').textContent = t('add');
    els.weekEmpty.textContent = t('weekEmpty');
    els.doneHeading.textContent = t('done');
    $('baseline-heading').textContent = t('baseline');
    els.editBaseline.textContent = editingBaseline ? t('done') : t('edit');
    $('baseline-hint').textContent = t('baselineHint');
    $('footer-text').textContent = lang==='ru' ? 'Создано Адамом 🛒' : 'נוצר על ידי אדם 🛒';
    els.baselineAddInput.placeholder = t('baselinePlaceholder');
    $('baseline-add-button').textContent = t('addToBaseline');
    els.badge.textContent = store.mode === 'demo' ? t('demo') : t('live');
    if (store.mode !== 'demo') {
      els.authStatus.textContent = store.user ? (store.user.displayName || '').split(' ')[0] : t('signInPrompt');
      els.authButton.textContent = store.user ? t('signOut') : t('signIn');
    }
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.lang === lang);
    });
    render(state);
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      lang = b.dataset.lang;
      localStorage.setItem('fg-lang', lang);
      applyLang();
    });
  });

  var RESET_ALLOWED = ['owner@example.com','member2@example.com','member1@example.com'];
  function canSeeList(){ return canReset(); }
  function canEdit(){ return store.mode==='demo' || !!store.user; }
  function canExpenses(){ var allowed=['owner@example.com','member1@example.com','member2@example.com'];
    return store.user && allowed.indexOf((store.user.email||'').toLowerCase())>=0; }
  function canReset(){ return store.mode==='demo' || (store.user && RESET_ALLOWED.indexOf((store.user.email||'').toLowerCase())>=0); }
  function myName() {
    return (store.user && store.user.displayName) || t('you');
  }
  function toast(msg) {
    els.toast.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { els.toast.textContent = ''; }, 2600);
  }
  function flashItem(id) {
    var li = document.querySelector('[data-week-id="' + id + '"]');
    if (!li) return;
    li.classList.remove('flash');
    void li.offsetWidth; // restart animation
    li.classList.add('flash');
    li.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Add to this week unless a duplicate (any language/casing) already exists.
  function addToWeek(name) {
    if (store.mode !== 'demo' && !store.user) { toast(t('signIn') + ' 👆'); window.scrollTo({top:0,behavior:'smooth'}); return false; }
    var clean = String(name || '').trim().replace(/\s+/g, ' ');
    if (!clean) return false;
    var dup = Logic.findDuplicate(state.week, clean);
    if (dup) {
      toast(t('alreadyList') + displayName(dup.name));
      flashItem(dup.id);
      return false;
    }
    var item = { id: store.uid(), name: clean, qty: 1, done: false,
      addedBy: myName(), ts: Date.now() };
    state.week.push(item);
    render(state);
    var res = store.addWeekItem(item);
    if (res && res.catch) res.catch(function(){
      state.week = state.week.filter(function(i){ return i.id !== item.id; });
      render(state); toast('❌');
    });
    return true;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderWeekItem(item) {
    var li = el('li', item.done ? 'bought' : '');
    li.dataset.weekId = item.id;

    var check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!item.done;
    check.setAttribute('aria-label', 'Bought: ' + item.name);
    check.addEventListener('change', function () {
      store.updateWeekItem(item.id, { done: check.checked });
    });
    li.appendChild(check);

    li.appendChild(el('span', 'week-emoji', iconFor(item.name)));
    var name = el('span', 'item-name', displayName(item.name));
    name.dir = 'auto';
    li.appendChild(name);

    if (item.note) li.appendChild(el('span', 'item-note', item.note));
    if (item.addedBy && item.addedBy !== myName()) {
      li.appendChild(el('span', 'added-by', item.addedBy.split(' ')[0]));
    }

    var qty = el('span', 'qty');
    var minus = el('button', '', '−');
    minus.type = 'button'; minus.setAttribute('aria-label', 'One less');
    minus.addEventListener('click', function () {
      if (item.qty > 1) store.updateWeekItem(item.id, { qty: item.qty - 1 });
    });
    var plus = el('button', '', '+');
    plus.type = 'button'; plus.setAttribute('aria-label', 'One more');
    plus.addEventListener('click', function () {
      store.updateWeekItem(item.id, { qty: Math.min(99, (item.qty || 1) + 1) });
    });
    qty.appendChild(minus);
    qty.appendChild(el('span', 'qty-value', '×' + (item.qty || 1)));
    qty.appendChild(plus);
    li.appendChild(qty);

    var remove = el('button', 'remove-btn', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + item.name);
    remove.addEventListener('click', function () { store.removeWeekItem(item.id); });
    li.appendChild(remove);
    return li;
  }


  var EXTRA_CATS = [
    ['קלמנטינ','מנדרינ','פומל','אשכולי','לימון','ליים','אבטיח','מלון','ענב','תות','אוכמנ','פטל','דובדבנ','אפרסק','נקטרינ','שזיף','משמש','אגס','תפוח','בננ','אננס','קיווי','אבוקדו','רימון','תאנה','חרוב','גויאב','פסיפלור','ליצ','קוקוס','ערמונ','שקד','אגוז','בוטנ','גרעינ','זית','מלפפונ','עגבני','פלפל','גזר','בצל','שום','תפוח אדמה','בטטה','קישוא','חציל','כרוב','כרובית','ברוקולי','חסה','תרד','פטרוזיל','כוסבר','נענע','בזיליק','שמיר','סלרי','צנונ','סלק','דלעת','תירס','אפונה','שעועית ירוקה','פטריות','פטריה','ארטישוק','אספרגוס','במיה','לוף','קולורבי','שומר','גינגר','ג׳ינג׳ר','כורכום טרי','חזרת','עלי','נבט','мандарин','лимон','арбуз','дыня','виноград','клубник','черник','малин','черешн','персик','слив','абрикос','груш','яблок','банан','ананас','киви','авокадо','гранат','инжир','огурец','огурц','помидор','перец','морков','лук','чеснок','картоф','батат','кабачок','баклажан','капуст','брокколи','салат','шпинат','петрушк','кинз','мят','базилик','укроп','сельдерей','редис','свекл','тыкв','кукуруз','горох','гриб','оливк','маслин'],
    ['חלב','גבינ','יוגורט','לבן','שמנת','חמאה','ביצ','קוטג','מוצרל','פרמזנ','בולגרית','צפתית','חלומי','ריקוט','מסקרפונ','שוקו','מעדן','אשל','גיל','קפיר','молок','сыр','йогурт','сметан','масло сливочн','яйц','творог','кефир','ряженк','сливк'],
    ['בשר','עוף','הודו','דג','סלמון','טונה','בקר','כבש','טלה','חזיר','נקניק','קבב','שניצל','סטייק','אנטריקוט','צלעות','כנפי','שוקי','חזה','פרגית','קציצ','המבורגר','אסאדו','שווארמה','סרדינ','מקרל','בקלה','אמנון','לברק','דניס','שרימפס','קלמרי','мясо','куриц','индейк','рыб','лосос','тунец','говядин','свинин','колбас','сосиск','фарш','стейк','крыл','креветк'],
    ['קפוא','גלידה','ארטיק','שלגון','בצק עלים','מלאווח','גחנון','בורקס','פיצה קפואה','заморож','мороженое','пельмен','вареник'],
    ['לחם','פיתה','חלה','לחמני','קרואסונ','עוגה','עוגי','ביסקוויט','קרקר','אורז','פסטה','ספגטי','נודלס','קמח','סוכר','מלח','שמן זית','שמן קנולה','חומץ','רוטב','קטשופ','מיונז','חרדל','טחינה','חומוס','דבש','ריבה','שוקולד','קפה','תה','קקאו','שיבולת','קוואקר','גרנולה','דגני','קורנפלקס','שימור','קופסת','עדש','חומוס יבש','שעועית','קינואה','בורגול','קוסקוס','פתיתים','אטריות','תבלין','פפריקה','כמון','קינמון','אבקת','שמרים','וניל','אגוז מוסקט','חטיף','במבה','ביסלי','ציפס','פופקורן','וופל','סוכרי','מסטיק','מיץ','קולה','סודה','מים','בירה','יין','וודקה','ויסקי','хлеб','булк','батон','рис','макарон','мук','сахар','соль','масло подсолн','масло оливк','уксус','соус','кетчуп','майонез','горчиц','мёд','мед','варень','шоколад','кофе','чай','овсянк','гречк','чечевиц','фасол','специ','печень','конфет','сок','кола','пиво','вино','вода'],
    ['נייר','מגבת','סבון','שמפו','מרכך','משחת שיניים','מברשת','אקונומיקה','חומר ניקוי','אבקת כביסה','נוזל כביסה','מרכך כביסה','שקיות','אלומיניום','ניילון נצמד','נר','סולל','מצית','גפרור','טיטול','מגבונ','קרם','דאודורנט','גילוח','טמפונ','תחבושת','אוכל לחתול','אוכל לכלב','חול לחתול','бумаг','полотенц','мыло','шампун','зубн','отбеливател','стиральн','пакет','фольг','свеч','батарейк','памперс','салфетк','крем','дезодорант','корм']
  ];
  var _catOf = catOf; var _catCache = {};
  catOf = function(name){
    if (_catCache[name] !== undefined) return _catCache[name];
    var result = (function(name){
    var n = String(name||'').toLowerCase();
    for (var c = 5; c >= 0; c--) {
      var words = EXTRA_CATS[c];
      for (var i = 0; i < words.length; i++) if (n.indexOf(words[i]) >= 0) return c;
    }
    return _catOf(name);
    })(name);
    _catCache[name] = result;
    return result;
  };

  function renderBaselineItem(item) {
    var li = el('li', 'chip');
    var inWeek = Logic.findDuplicate(state.week, item.name);
    if (inWeek) li.classList.add('selected');
    li.addEventListener('click', function (e) { if (!editingBaseline && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') check.click(); });
    var check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!inWeek;
    check.setAttribute('aria-label', 'Add ' + item.name + ' to this week');
    check.addEventListener('change', function () {
      if (check.checked) { if (!addToWeek(item.name)) check.checked = false; }
      else if (inWeek) store.removeWeekItem(inWeek.id);
    });
    li.appendChild(check);

    li.appendChild(el('span', 'tile-emoji', iconFor(item.name)));
    var name = el('span', 'item-name', displayName(item.name));
    name.dir = 'auto';
    li.appendChild(name);

    if (inWeek && !editingBaseline) {
      var qty = el('span', 'qty');
      var minus = el('button', '', '−'); minus.type = 'button';
      var val = el('span', 'qty-value', '×' + (inWeek.qty || 1));
      var plus = el('button', '', '+'); plus.type = 'button';
      minus.addEventListener('click', function (e) { e.stopPropagation();
        var q = (inWeek.qty || 1) - 1;
        if (q < 1) store.removeWeekItem(inWeek.id); else store.updateWeekItem(inWeek.id, { qty: q });
      });
      plus.addEventListener('click', function (e) { e.stopPropagation();
        store.updateWeekItem(inWeek.id, { qty: Math.min(99, (inWeek.qty || 1) + 1) });
      });
      qty.appendChild(minus); qty.appendChild(val); qty.appendChild(plus);
      li.appendChild(qty);
      var note = document.createElement('input');
      note.type = 'text'; note.className = 'note-input'; note.dir = 'auto'; note.maxLength = 60;
      note.placeholder = lang==='ru' ? 'граммы / заметка…' : 'גרם / הערה…';
      note.value = inWeek.note || ''; note.dataset.weekId = inWeek.id;
      note.addEventListener('click', function(e){ e.stopPropagation(); });
      note.addEventListener('change', function(){
        store.updateWeekItem(inWeek.id, { note: note.value.trim() });
        if (note.value.trim()) toast('✓');
      });
      li.appendChild(note);
    }

    if (editingBaseline) {
      var remove = el('button', 'remove-btn', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + item.name + ' from baseline');
      remove.addEventListener('click', function () { store.removeBaselineItem(item.id); });
      li.appendChild(remove);
    }
    return li;
  }


  var CATS = [
    {id:'veg', label:{he:'🥦 ירקות ופירות',ru:'🥦 Овощи и фрукты'}, words:['pumpkin','sweet potato','cucumber','mint','red pepper','mushroom','orange','cabbage','potato','guava','pomegranate','tomato','lettuce','fruit','דלעת','בטטה','מלפפון','נענע','פלפל','פטריות','תפוז','קלמנטינ','מנדרינ','פומל','אשכולי','כרוב','תפוח אדמה','גויאבה','רימון','עגבני','חסה','פירות','тыкв','батат','огурец','огурц','мят','перец','гриб','апельсин','капуст','картоф','гуав','гранат','помидор','салат','фрукт','овощ','ירק','גזר','בצל','שום','חציל','קישוא','סלק','ברוקולי','כרובית','אפונה','תירס','אבוקדו','לימון','בננה','תפוח','ענבים','אבטיח','תות','אננס','אפרסק','אגס','שזיף','דובדבן','מלון','קיווי','морков','лук','чеснок','баклажан','кабачок','свёкл','брокколи','горох','кукуруз','авокадо','лимон','банан','яблок','виноград','арбуз','клубник','ананас','персик','груш','слив','вишн','дын','киви']},
    {id:'dairy', label:{he:'🥛 חלב וביצים',ru:'🥛 Молочное и яйца'}, words:['milk','egg','cheese','yogurt','butter','חלב','ביצ','גבינה','יוגורט','חמאה','שמנת','קוטג','молоко','яйц','сыр','йогурт','сливк','творог','сметан','שוקו']},
    {id:'meat', label:{he:'🥩 בשר ודגים',ru:'🥩 Мясо и рыба'}, words:['meat','asado','chicken','fish','בשר','אסאדו','עוף','דג','הודו','כבש','שניצל','קבב','נקניק','טונה','סלמון','мясо','асадо','куриц','рыб','индейк','баранин','шницель','кебаб','колбас','тунец','лосось']},
    {id:'frozen', label:{he:'🧊 קפואים',ru:'🧊 Заморозка'}, words:['frozen','ravioli','מנגו קפוא','רביולי','גלידה','заморожен','равиоли','морожен','пельмен','כיסונים']},
    {id:'pantry', label:{he:'🥫 מזווה',ru:'🥫 Бакалея'}, words:['honey','tahini','rice','pasta','flour','sugar','salt','oil','coffee','tea','דבש','טחינה','אורז','פסטה','קמח','סוכר','מלח','שמן','קפה','תה','שוקולד','חומוס','мёд','мед','тахини','рис','макарон','мука','сахар','соль','кофе','чай','шоколад','хумус','לחם','פיתה','חלה','בגט','хлеб','пита','багет']},
    {id:'home', label:{he:'🧻 בית וניקיון',ru:'🧻 Дом и уборка'}, words:['toilet paper','paper towel','laundry','נייר','כביסה','סבון','שמפו','אקונומיקה','туалетная','бумажные','стирк','мыло','шампунь','отбеливатель']}
  ];
  var CAT_CHECK_ORDER = [5,2,3,1,0,4]; // home first: "toilet" contains "oil"
  function catOf(name){
    var low=String(name).toLowerCase();
    for(var k=0;k<CAT_CHECK_ORDER.length;k++){ var i=CAT_CHECK_ORDER[k];
      for(var j=0;j<CATS[i].words.length;j++)
        if(low.indexOf(CATS[i].words[j])>=0) return i;
    }
    return CATS.length;
  }
  function catLabel(i){ return i<CATS.length ? (CATS[i].label[lang]||CATS[i].label.he) : (lang==='ru'?'🛒 Другое':'🛒 אחר'); }
  var tileQuery='';
  var _renderQueued = false, _pendingState = null;
  function render(next) {
    _pendingState = next;
    if (_renderQueued) return;
    _renderQueued = true;
    requestAnimationFrame(function(){ _renderQueued = false; renderNow(_pendingState); });
  }
  function renderNow(next) {
    var ae = document.activeElement;
    var keepNote = ae && ae.classList && ae.classList.contains('note-input')
      ? { id: ae.dataset.weekId, value: ae.value, start: ae.selectionStart } : null;
    state = next || {};
    state.week = state.week || []; state.baseline = state.baseline || []; state.expenses = state.expenses || [];
    var open = state.week.filter(function (i) { return !i.done; });
    var done = state.week.filter(function (i) { return i.done; });
    open.sort(function(a,b){ return catOf(a.name)-catOf(b.name); });
    var weekNodes=[], lastCat=-1;
    open.forEach(function(item){ var c=catOf(item.name);
      if(c!==lastCat){ lastCat=c; weekNodes.push(el('li','cat-head',catLabel(c))); }
      weekNodes.push(renderWeekItem(item)); });
    els.weekList.replaceChildren.apply(els.weekList, weekNodes);
    els.doneList.replaceChildren.apply(els.doneList, done.map(renderWeekItem));
    $('week-section').hidden = !canSeeList();
    els.weekEmpty.hidden = state.week.length > 0;
    els.doneHeading.hidden = done.length === 0;
    var tiles = state.baseline.slice().sort(function(a,b){ return catOf(a.name)-catOf(b.name); });
    var nodes=[], lc=-1;
    tiles.forEach(function(item){ var c=catOf(item.name);
      if(c!==lc){ lc=c; nodes.push(el('li','cat-head',catLabel(c))); }
      var node = renderBaselineItem(item); node.dataset.cat = c;
      if (glowing[item.id]) node.classList.add('new-item');
      nodes.push(node); });
    var ids = {}; state.baseline.forEach(function(i){ ids[i.id]=true; });
    var fresh = knownBaseline ? state.baseline.filter(function(i){ return !knownBaseline[i.id] && i.ts && (Date.now()-i.ts) < 20000; }) : [];
    if (fresh.length && fresh.length <= 3) fresh.forEach(function(i){
      if (!glowing[i.id]) {
        glowing[i.id] = true;
        setTimeout(function(){ delete glowing[i.id]; render(state); }, 6500);
        setTimeout(function(){ var n=els.baselineList.querySelector('.new-item'); if(n) n.scrollIntoView && n.scrollIntoView({behavior:'smooth',block:'center'}); }, 80);
        setTimeout(function(){ render(state); }, 30);
      }
    });
    knownBaseline = ids;
    els.baselineList.replaceChildren.apply(els.baselineList, nodes);
    if (pendingFly) {
      var flyNode = els.baselineList.querySelector('.new-item');
      if (flyNode) {
        var r = flyNode.getBoundingClientRect();
        var dx = pendingFly.x - (r.left + r.width/2);
        var dy = pendingFly.y - (r.top + r.height/2);
        flyNode.scrollIntoView && flyNode.scrollIntoView({behavior:'smooth',block:'center'});
        if (flyNode.animate) {
          flyNode.animate([
            { transform: 'translateY(-170px) scale(.65)', opacity: 0 },
            { transform: 'translateY(0) scale(1.1)', opacity: 1, offset: .5 },
            { transform: 'translateY(-34px) scale(1)', offset: .72 },
            { transform: 'translateY(0) scale(1)', opacity: 1 }
          ], { duration: 2400, delay: 350, fill: 'backwards', easing: 'cubic-bezier(.25,1,.35,1)' });
        }
        pendingFly = null;
      }
    }
    renderExpenses();
    if (keepNote) {
      var n = els.baselineList.querySelector('.note-input[data-week-id="' + keepNote.id + '"]');
      if (n) { n.value = keepNote.value; n.focus();
        try { n.setSelectionRange(keepNote.start, keepNote.start); } catch (e) {} }
    }
  }

  function renderExpenses() {
    var sec = $('expenses-section');
    sec.hidden = !canExpenses();
    if (sec.hidden) return;
    $('expenses-heading').textContent = lang==='ru' ? '💰 Расходы' : '💰 הוצאות';
    var list = (state.expenses || []).slice().sort(function(a,b){
      return String(b.date).localeCompare(String(a.date)) || (b.ts||0)-(a.ts||0); });
    var month = new Date().toISOString().slice(0,7);
    var total = list.filter(function(e){ return String(e.date).slice(0,7)===month; })
      .reduce(function(sum,e){ return sum + (Number(e.amount)||0); }, 0);
    $('expenses-total').textContent = '₪' + total.toLocaleString(lang==='ru'?'ru-RU':'he-IL',{maximumFractionDigits:2});
    var nodes = list.map(function(e){
      var li = el('li','expense');
      li.appendChild(el('span','expense-date', String(e.date).split('-').reverse().join('/')));
      li.appendChild(el('span','expense-amount','₪' + Number(e.amount).toLocaleString(lang==='ru'?'ru-RU':'he-IL',{maximumFractionDigits:2})));
      var rm = el('button','remove-btn','×'); rm.type='button';
      rm.addEventListener('click', function(){
        var q = lang==='ru' ? 'Удалить ₪' + e.amount + '?' : 'למחוק ₪' + e.amount + '?';
        if (confirm(q)) store.removeExpense(e.id);
      });
      li.appendChild(rm);
      return li;
    });
    $('expenses-list').replaceChildren.apply($('expenses-list'), nodes);
  }
  $('expense-date').value = new Date().toISOString().slice(0,10);
  $('expense-form').addEventListener('submit', function(e){
    e.preventDefault();
    var amount = parseFloat($('expense-amount').value);
    var date = $('expense-date').value || new Date().toISOString().slice(0,10);
    if (!(amount > 0)) return;
    var res = store.addExpense({ id: store.uid(), amount: amount, date: date, by: myName(), ts: Date.now() });
    $('expense-amount').value = '';
    toast('✓ ₪' + amount);
    if (res && res.catch) res.catch(function(){ toast('❌'); });
  });

  // ── Events ────────────────────────────────────────────────────────────────
  function watchPlus(input, btn){
    function upd(){ btn.classList.toggle('show', input.value.trim().length>0); }
    input.addEventListener('input', upd); upd();
    return upd;
  }
  var updAddPlus = watchPlus(els.addInput, $('add-button'));
  var updBasePlus = watchPlus(els.baselineAddInput, $('baseline-add-button'));
  els.addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (addToWeek(els.addInput.value)) { els.addInput.value = ''; updAddPlus(); }
    els.addInput.focus();
  });
  els.baselineAddForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var clean = els.baselineAddInput.value.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    var dup = Logic.findDuplicate(state.baseline, clean);
    if (dup) { toast(t('alreadyBaseline') + displayName(dup.name)); return; }
    if (store.mode !== 'demo' && !store.user) { toast(t('signIn') + ' 👆'); window.scrollTo({top:0,behavior:'smooth'}); return; }
    var newId = store.uid();
    var fromRect = els.baselineAddInput.getBoundingClientRect();
    pendingFly = { id: newId, x: fromRect.left + fromRect.width/2, y: fromRect.top + fromRect.height/2 };
    glowing[newId] = true;
    setTimeout(function(){ delete glowing[newId]; render(state); }, 8000);
    state.baseline.push({ id: newId, name: clean, ts: Date.now() });
    render(state);
    var res = store.addBaselineItem({ id: newId, name: clean, ts: Date.now() });
    els.baselineAddInput.value = ''; updBasePlus();
    toast('✓ ' + clean);
    if (res && res.catch) res.catch(function(){
      state.baseline = state.baseline.filter(function(i){ return i.id !== newId; });
      render(state); toast('❌ ' + clean); els.baselineAddInput.value = clean; updBasePlus();
    });
  });
  els.editBaseline.addEventListener('click', function () {
    if (!canEdit()) {
      toast(store.user ? ('🔒 ' + (store.user.email || '')) : t('signIn') + ' 👆');
      return;
    }
    editingBaseline = !editingBaseline;
    els.editBaseline.textContent = editingBaseline ? t('done') : t('edit');
    els.baselineAddForm.hidden = !editingBaseline;
    render(state);
  });
  els.resetWeek.addEventListener('click', function () {
    if (!canReset()) return;
    if (!state.week.length) { toast(t('weekEmptyToast')); return; }
    if (confirm(t('confirmReset'))) {
      state.week = []; render(state);
      store.resetWeek();
      toast(t('newWeekStarted'));
    }
  });

  // ── Mode / auth ───────────────────────────────────────────────────────────
  if (store.mode === 'demo') {
    els.badge.textContent = t('demo');
    els.badge.classList.add('demo');
    
    store.init(render);
  } else {
    els.badge.textContent = t('live');
    
    els.authBar.hidden = false;
    els.authStatus.textContent = '';
    els.authButton.addEventListener('click', function () {
      if (store.user) store.signOut();
      else store.signIn().catch(function () { toast(t('signInFailed')); });
    });
    store.init(render, function (user) {
      els.authStatus.textContent = user
        ? (user.displayName || '').split(' ')[0]
        : t('signInPrompt');
      els.authButton.textContent = t('signIn');
      els.authButton.hidden = !!user;
      document.body.classList.toggle('signed-out', !user);
      els.resetWeek.hidden = !canReset();
      $('week-section').hidden = !canSeeList();
      if (!canEdit()) { editingBaseline=false; els.baselineAddForm.hidden=true; els.editBaseline.textContent=t('edit'); }
      render(state);
    });
  }

  applyLang();

  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); installPrompt = e;
    $('install-button').hidden = false;
  });
  if (!window.matchMedia('(display-mode: standalone)').matches) $('install-button').hidden = false;
  $('install-button').addEventListener('click', function () {
    if (!installPrompt) { toast(lang==='ru' ? '⋮ → «Добавить на главный экран»' : '⋮ ← הוספה למסך הבית'); return; }
    installPrompt.prompt();
    installPrompt.userChoice.then(function () { installPrompt = null; $('install-button').hidden = true; });
  });

  $('refresh-button').addEventListener('click', function () { location.reload(); });
  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) location.reload(); // new version took over: update instantly
    });
    navigator.serviceWorker.register('sw.js?v=73', { updateViaCache: 'none' }).then(function (reg) {
      reg.update();
      setInterval(function () { reg.update(); }, 60000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) reg.update();
      });
    }).catch(function () {});
  }
})();
