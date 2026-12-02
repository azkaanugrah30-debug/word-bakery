// THE WORD BAKERY — game data: the 468-word dictionary, the 12 regulars
// (each with one quirk), the Food Critic, and the deterministic 36-order
// schedule (seeded RNG, same seed -> same orders every run). Loaded before
// game.js; game.js reads the ORDERS / WORDS / SECRETS globals from here.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261203);

// ---------------------------------------------------------------------------
// Word list — common English words, grouped by length. The game validates
// every served word against this list, so only real words score.
// ---------------------------------------------------------------------------
const WORDS = {
  3: "cat dog sun run fun top box red bed egg pie jam tea cup hat map pen key car bus ant bee fly pig cow hen fox owl rat bat ink mud log web gem zip zap van jet kid mom dad pop lip eye ear arm leg toe fur ice ash oak elm fig oat rye ham bun soy ale cod eel gin gum hog ivy jaw joy keg mug nap net nod nun oar oil pan pea peg pet pit pod pot pub pup rag ram raw ray rib rig rim rip rob rod rot row rub rug".split(" "),
  4: "bake cake loaf roll oven fire warm soft sour salt mint sage dill soup stew rice bean corn peas kale leek tart flan plum pear kiwi date lime eggs milk herb zest cook chef dish meal food beef pork lamb fish crab tuna bass clam oats bran yolk curd whey malt hops puff grub ghee tofu miso nori udon soba taro yuzu naan pita wrap taco mole feta brie edam slaw dice chop whip boil sear roux".split(" "),
  5: "bread sugar honey lemon grape apple peach mango berry melon crust dough flour yeast slice toast bagel scone fudge candy jelly maple spice thyme basil cream pizza pasta salad sauce gravy roast grill steam onion chili olive pecan cocoa mocha latte donut glaze icing frost crumb flake crisp chewy umami zesty tangy spicy smoky herby minty peppy plums pears guava kiwis dates poppy cumin curry tikka kebab pesto salsa baker taste sweet salty tasty yummy fresh gooey flaky snack feast lunch quark jamon angus filet chuck tripe ikura cured baked".split(" "),
  6: "banana cherry papaya muffin cookie butter cheese dinner supper brunch picnic market baking recipe ginger garlic potato tomato carrot celery walnut almond raisin sorbet donuts pastry danish scones bagels coffee lychee cashew peanut sesame chives nutmeg cloves masala hummus bitter creamy dreamy hearty nachos paella kimchi tagine halvah tahini zaatar bistro tavern eatery bakery pantry larder cellar peeler grater zester masher napkin saucer teapot kettle carafe goblet gelato mousse eclair yogurt labneh asiago salami ribeye mignon oxtail caviar tobiko masago wasabi smoked seared folded tossed crispy savory divine superb".split(" "),
  7: "brownie cupcake kitchen pudding custard pancake waffles biscuit popcorn oatmeal granola coconut avocado spinach vanilla caramel saffron brioche pretzel challah burrito falafel lasagna ravioli gnocchi risotto tempura sashimi bulgogi harissa merguez baklava alfredo parfait souffle macaron cannoli stollen ricotta gruyere cheddar stilton chorizo serrano iberico sirloin brisket pickled braised roasted grilled sauteed poached steamed garnish drizzle frosted candied toasted creamed whipped broiled charred crunchy buttery peppery pungent sublime amazing moreish".split(" "),
  8: "zucchini broccoli cinnamon meringue tiramisu macaroni eggplant apricots hazelnut chestnut pancakes doughnut buzzkill pizzelle baguette ciabatta focaccia tortilla bibimbap shawarma couscous tzatziki marinara espresso affogato biscotti halloumi manchego pecorino parmesan emmental pancetta bresaola capicola aromatic fragrant redolent heavenly splendid terrific fabulous glorious".split(" "),
};
const ALL_WORDS = new Set(Object.values(WORDS).flat());
const BY_LEN = WORDS;

// Helpers used to build the 36 orders.
function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function hasDouble(w) { return /(.)\1/.test(w); }
function noRepeat(w) { return new Set(w).size === w.length; }
function vowels(w) { return (w.match(/[aeiou]/g) || []).length; }
function rareLetter(w) { return /[qzxjk]/.test(w); }

// A rack always contains its target word's letters (so every order is
// solvable) plus filler letters drawn from a kitchen-frequency bag.
const FILLER = "etaoinshrdlucmfwypvbgkqjxz".split("");
function makeRack(target, size = 7) {
  size = Math.max(size, target.length); // an 8-letter target needs an 8-tile rack
  const letters = target.split("");
  while (letters.length < size) letters.push(pick(FILLER));
  return shuffle(letters);
}

// The 12 regulars: each has a one-line quirk, so an order card is a little
// portrait, not just a name + a mood. The Food Critic is not a regular —
// he only ever walks in once, for order 36.
const CUSTOMERS = [
  { name: "Mabel", quirk: "tastes every crumb twice before she buys" },
  { name: "Gus", quirk: "orders the same word every morning, then changes his mind" },
  { name: "Priya", quirk: "collects rare letters like stamps" },
  { name: "Tom", quirk: "times every order with a stopwatch" },
  { name: "Zoe", quirk: "only eats words that rhyme with her name" },
  { name: "Omar", quirk: "tips in riddles, never in coins" },
  { name: "Lily", quirk: "draws a flower on every order slip" },
  { name: "Max", quirk: "shouts his order before he reaches the counter" },
  { name: "Nina", quirk: "hums while she waits, always off-key" },
  { name: "Rosa", quirk: "knows every baker in town by first name" },
  { name: "Bella", quirk: "brings her cat, who judges the bakes" },
  { name: "Hugo", quirk: "writes a review of every word he eats" },
];
const CRITIC = { name: "The Food Critic", quirk: "has closed three bakeries with one review" };
const MOODS = ["is in a hurry", "is feeling fancy", "wants a surprise", "is very picky today", "brought a friend", "is celebrating"];

// Constraint builders: each returns {kind, text, test} and a target word.
function constraintFor(day, len) {
  // Build real constraints with a chosen letter baked in.
  const letters = "bcdfghlmprst".split("");
  const L = pick(letters);
  const cands = [
    { kind: "length", text: "any " + len + "-letter word", test: (w) => w.length === len },
    { kind: "starts", text: "a " + len + "-letter word starting with " + L.toUpperCase(), test: (w) => w.length === len && w[0] === L },
    { kind: "ends", text: "a " + len + "-letter word ending in E", test: (w) => w.length === len && w.endsWith("e") },
    { kind: "contains", text: "a " + len + "-letter word with an " + L.toUpperCase(), test: (w) => w.length === len && w.includes(L) },
  ];
  if (day >= 2) {
    cands.push(
      { kind: "double", text: "a " + len + "-letter word with a double letter", test: (w) => w.length === len && hasDouble(w) },
      { kind: "vowels", text: "a " + len + "-letter word with 2+ vowels", test: (w) => w.length === len && vowels(w) >= 2 },
    );
  }
  if (day >= 3) {
    cands.push(
      { kind: "norepeat", text: "a " + len + "-letter word, no letter twice", test: (w) => w.length === len && noRepeat(w) },
      { kind: "rare", text: "a " + len + "-letter word with a rare letter (Q, Z, X, J or K)", test: (w) => w.length === len && rareLetter(w) },
    );
  }
  return pick(cands);
}

function buildOrders() {
  const orders = [];
  const usedTargets = new Set();
  for (let day = 1; day <= 3; day++) {
    const lens = day === 1 ? [4, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 5]
      : day === 2 ? [5, 5, 6, 5, 6, 5, 6, 5, 6, 5, 6, 6]
      : [6, 6, 7, 6, 7, 6, 7, 6, 7, 8, 7, 8];
    for (let i = 0; i < 12; i++) {
      const len = lens[i];
      let c; let target = "";
      // Order 36 is the Food Critic finale: one combined constraint
      // (8 letters + a rare letter + a double letter), worth triple points.
      // "buzzkill" is reserved for it and never picked as an earlier target.
      if (orders.length + 1 === 36) {
        c = { kind: "finale", text: "an 8-letter word with a rare letter AND a double letter", test: (w) => w.length === 8 && rareLetter(w) && hasDouble(w) };
        target = "buzzkill";
      } else {
        // Retry until we find a target word that satisfies the constraint and
        // has not been used before (keeps all 36 orders distinct).
        for (let tries = 0; tries < 200 && !target; tries++) {
          c = constraintFor(day, len);
          const cands = BY_LEN[len].filter((w) => c.test(w) && !usedTargets.has(w) && w !== "buzzkill");
          if (cands.length) target = pick(cands);
        }
        if (!target) { c = { kind: "length", text: "any " + len + "-letter word", test: (w) => w.length === len }; target = pick(BY_LEN[len].filter((w) => !usedTargets.has(w) && w !== "buzzkill")); }
      }
      usedTargets.add(target);
      const cust = orders.length + 1 === 36 ? CRITIC : pick(CUSTOMERS);
      orders.push({
        n: orders.length + 1, day,
        customer: cust.name, quirk: cust.quirk,
        mood: orders.length + 1 === 36 ? "is unimpressed already" : pick(MOODS),
        kind: c.kind, text: c.text, target,
        rack: makeRack(target),
        seconds: day === 1 ? 75 : day === 2 ? 60 : 50,
        bonus: day === 1 ? 10 : day === 2 ? 20 : 30,
      });
    }
  }
  return orders;
}
const ORDERS = buildOrders();

// 12 secret recipes unlock when a served word holds a rare letter.
const SECRET_RECIPES = ["Quiche Surprise", "Zesty Zucchini Loaf", "Jumbo Jam Tart", "Kaleidoscope Cake", "Xtra-Crunch Cookies", "Queen's Quinoa Bowl", "Zigzag Zebra Cake", "Jelly Jewel Tart", "Krispy Kreme Ring", "Xocolatl Fudge", "Quince & Honey Pie", "Zanzibar Spice Buns"];
// game.js reads SECRETS (same list, clearer name at the use site).
const SECRETS = SECRET_RECIPES;
