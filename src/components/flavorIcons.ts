// Pixel art for the wine tasting card: a little picture for most tasting notes (the aroma wheel's terms
// and a few Riesling favorites), plus the card's own icons. Faults (corked, sulfur, wet cardboard…) have
// none on purpose: a bottle with a fault doesn't get a card. Vinegar gets the pickle jar, since in rice wines
// and other ferments a vinegary tang is the point, not a flaw.
// Same format as PixelIcon: one letter per pixel, '.' is transparent, letters are PixelIcon palette colors.

/** Swaps colors in a grid, so one drawing can serve several things (a violet and a jasmine flower). */
const recolor = (grid: string[], swaps: Record<string, string>) => grid.map((row) => row.replace(/./g, (ch) => swaps[ch] ?? ch))

// Templates: P is the main color, Q its shadow, C the center or accent.
const FLOWER = ['..kk.kk..', '.kPPkPPk.', '.kPPPPPk.', 'kkPPCPPkk', 'kPPCCCPPk', 'kQPPCPPQk', '.kkQQQkk.', '..kQkQk..', '...k.k...']
const LEAF = ['......kk.', '....kkPk.', '...kPCPk.', '..kPCPQk.', '.kPCPQk..', '.kCPQk...', 'kCQkk....', 'kk.......']
const WRAPPED_CANDY = ['kk..kkkkk..kk', 'kPkkPwPPPkkPk', 'kPPkPPPPPkPPk', 'kPkkPPPPQkkPk', 'kk..kkkkk..kk']
const OLIVE = ['..kkkkk..', '.kPwPPPk.', 'kPPPPPPQk', 'kPPPPPQQk', '.kPPQQQk.', '..kkkkk..']

/** Icons the card uses for its own labels. */
export const CARD_ART = {
  // The profile meters: kettlebells for body (in the wine's color), lightning for acidity, sugar for sweetness,
  // and tannin is a cup of strong tea (the drying grip tannin gives).
  kettlebell: ['...kkkkk...', '..kSSSSSk..', '.kSk...kSk.', '.kSk...kSk.', '..kkkkkkk..', '.kvwvvvvvk.', 'kvwvvvvvvvk', 'kvvvvvvvvvk', 'kvvvvvvvvvk', '.kvvvvvvvk.', '..kkkkkkk..'],
  bolt: ['....kkk', '...kyyk', '..kyyk.', '.kyyykk', 'kkkyyyk', '..kyyk.', '.kyyk..', '.kyk...', 'kkk....'],
  sugar: ['.....kk.....', '....kWWk....', '...kWWWek...', '..kWWbWWek..', '.kWWWWWWeek.', 'kWbWWWWbWeek', 'kkkkkkkkkkkk'],
  bag: ['...kkkk...', '..k....k..', '..k....k..', 'kkkkkkkkkk', 'kppppppppk', 'kppdpdpppk', 'kpdddddppk', 'kppdddpppk', 'kpppdppppk', 'kkkkkkkkkk'],
  pin: ['..kkkkk..', '.kdddddk.', 'kddwwdddk', 'kddwwdddk', 'kdddddddk', '.kdddddk.', '.kdddddk.', '..kdddk..', '...kdk...', '....k....'],
  bottle: ['...kkk...', '...kvk...', '...kvk...', '..kvvvk..', '.kvvvvvk.', '.kvwwwvk.', '.kvwpwvk.', '.kvwwwvk.', '.kvvvvvk.', '.kkkkkkk.'],
  cutlery: ['k.k.k..k.', 'kwkwk.kwk', 'kwkwk.kwk', 'kwwwk.kwk', '.kwk..kwk', '..kw..kkk', '..kw...kw', '..kw...kw', '..kw...kw', '..kk...kk'],
} satisfies Record<string, string[]>

/** One drawing per tasting note family. */
export const FLAVOR_ART = {
  // Fruit
  pear: ['....k....', '....kGGk.', '...kgk...', '..kgggk..', '..kgggk..', '.kgggggk.', 'kgwggggGk', 'kggggggGk', 'kgggggGGk', '.kgggGGk.', '..kkkkk..'],
  apricot: ['....kGG..', '...kGGk..', '..kkkkk..', '.kyoooOk.', 'kywooooOk', 'kyooooOOk', 'koooooOOk', '.kooOOOk.', '..kkkkk..'],
  peach: ['.....kGk..', '....kGGk..', '..kkkkkk..', '.kPPPkPPk.', 'kPwPPkPRRk', 'kPPPPkRRRk', 'kPPPPRRRRk', '.kPPRRRdk.', '..kkkkkk..'],
  apple: ['....k.GG..', '....kGG...', '.kkkkkkkk.', 'kgwgggggGk', 'kgggggggGk', 'kgggggggGk', 'kggggggGGk', '.kgggGGGk.', '..kkkkkk..'],
  cherry: ['.....kkGk', '....k.kk.', '...k...k.', '..k....k.', '.kkk..kkk', 'kcwckkcwk', 'kccrkkccr', '.krk..krk', '..k....k.'],
  plum: ['....kG...', '..kkkkk..', '.klVVVVk.', 'klwVVVVVk', 'kVVVVVVVk', 'kVVVVVVXk', '.kVVVVXk.', '..kkkkk..'],
  lemon: ['.....kkkk.....', '...kkyyyykk...', '..kywwyyyyyk..', '.kyyyyyyyyyok.', 'kyyyyyyyyyyook', '.kyyyyyyyyyok.', '..kyyyyyyook..', '...kkyyyokk...', '.....kkkk.....'],
  lime: ['..kkkkk..', '.kgGGGGk.', 'kgwGGGGLk', 'kGGGGGGLk', 'kGGGGGLLk', '.kGGLLLk.', '..kkkkk..'],
  orange: ['....kGG..', '..kkkkk..', '.kyoooOk.', 'kywoOooOk', 'kyoooOoOk', 'kooOoooOk', '.koooOOk.', '..kkkkk..'],
  grapefruit: ['..kkkkkkk..', '.kRpRpRpRk.', 'kyRpRpRpRyk', 'kypRpwpRpyk', '.kyyyyyyyk.', '..kkkkkkk..'],
  strawberry: ['..GkGkG..', '.kGGGGGk.', 'kcycccyck', 'kcccyccck', 'kcyccccrk', '.kccycrk.', '.kcccrrk.', '..kcrrk..', '...krk...', '....k....'],
  raspberry: ['...kGk...', '..kkkkk..', '.kRcRcRk.', 'kRcRcRcRk', 'kcRwRcRck', 'kRcRcRcRk', '.kcRcRck.', '..kRcRk..', '...kkk...'],
  blackberry: ['...kGk...', '..kkkkk..', '.kXVXVXk.', 'kXVXVXVXk', 'kVXlXVXVk', 'kXVXVXVXk', '.kVXVXVk.', '..kXVXk..', '...kkk...'],
  blueberry: ['...kkk...', '.kkBkBkk.', 'kbBBBBBBk', 'kBwBBBBBk', 'kBBBBBBXk', 'kBBBBBXXk', '.kBBBXXk.', '..kkkkk..'],
  grapes: ['....kk...', '...km....', '.kkkkkkk.', 'klllklllk', 'kllklllk.', '.klllllk.', '..klllk..', '...klk...', '....k....'],
  pineapple: ['..G.G.G..', '...GGG...', '..GGLGG..', '...kkk...', '..kyoyk..', '.kyoyoyk.', '.koyoyok.', '.kyoyoyk.', '.koyoyok.', '..kyoyk..', '...kkk...'],
  melon: ['kkkkkkkkkkkk', 'kPWPPPPPPPOk', '.kPPPPPPPOk.', '..kPPPPPOk..', '...kggGGk...', '....kkkk....'],
  banana: ['.........kk.', '........kNk.', '.......kyyk.', 'k.....kyyyk.', 'kyk..kyyyok.', '.kyykyyyook.', '..kyyyyook..', '...kkkkkk...'],
  raisin: ['..kkkkk..', '.kVXVXVk.', 'kVlVXVXVk', 'kXVXVXVXk', '.kXVXVXk.', '..kkkkk..'],
  fig: ['...kkk...', '..kVVVk..', '.kVpppVk.', 'kVpRyRpVk', 'kVpyRypVk', 'kVpRyRpVk', '.kVpppVk.', '..kkkkk..'],
  jam: ['.kkkkkkk.', '.kpwpwpk.', 'kkkkkkkkk', 'kcWccccrk', 'kcwwwwwrk', 'kcwRwRwrk', 'kcwwwwwrk', 'kccccccrk', '.kkkkkkk.'],
  candy: recolor(WRAPPED_CANDY, { P: 'p', Q: 'd' }),
  guava: ['....kG...', '..kkkkk..', '.kgGGGGk.', 'kgRRRRRGk', 'kGRpDpRLk', 'kGRRRRRLk', '.kGGGLLk.', '..kkkkk..'],

  // Flowers
  flower: recolor(FLOWER, { P: 'R', Q: 'd', C: 'y' }),
  rose: ['..kkkkk..', '.kRpppRk.', 'kRpdddpRk', 'kRdpkpdRk', 'kRpdddpRk', '.kRRRRRk.', '..kkGkk..', '.kGGkGGk.', '..kkGkk..', '....k....'],
  violet: recolor(FLOWER, { P: 'l', Q: 'V', C: 'y' }),
  jasmine: recolor(FLOWER, { P: 'W', Q: 'e', C: 'y' }),
  vanilla: recolor(FLOWER, { P: 'w', Q: 'y', C: 'o' }),

  // Spices and herbs
  cinnamon: ['kkkkkkkkkkk.', 'kNnnnnnnnnk.', 'kNNNNNNNNNk.', '.kkkkkkkkkkk', '.kNnnnnnnnnk', '.kNNNNNNNNNk', '.kkkkkkkkkkk'],
  clove: ['..kkk..', '.kNnNk.', '.kNNNk.', '..kNk..', '..kNk..', '..kNk..', '..kNk..', '...k...'],
  pepper: ['.kkk.kkk.', 'kSsSkSsSk', 'kSSSkSSSk', '.kkkkkkk.', '..kSsSk..', '..kSSSk..', '...kkk...'],
  anise: ['....k....', '...knk...', '.kkknkkk.', '.knnNnnk.', 'kknNyNnkk', '.knnNnnk.', '.kkknkkk.', '...knk...', '....k....'],
  mint: recolor(LEAF, { P: 'G', Q: 'L', C: 'g' }),
  eucalyptus: recolor(LEAF, { P: 'm', Q: 'S', C: 'w' }),

  // Grains, roots and ferments
  rice: ['..kkkkkkk..', '.kWWnWWWnk.', 'kWnWWWnWWWk', 'kkkkkkkkkkk', 'kbBbbbbbBbk', '.kbbbbbbbk.', '..kkkkkkk..', '...kkkkk...'],
  ube: ['...kkkkk...', '.kkVlVVVkk.', 'kVlwVVVVVXk', 'kVVVVVXVVXk', 'kVVXVVVVXXk', '.kkVVVXXkk.', '...kkkkk...'],
  pickle: ['.kkkkkkk.', '.kSSSSSk.', 'kkkkkkkkk', 'kwGwwwGwk', 'kwGgwgGwk', 'kwGgwgGwk', 'kwwGwGwwk', '.kkkkkkk.'],

  // Bakery, dairy and sweets
  bread: ['...kkkkk...', '.kknnnnnkk.', 'knnNnnNnnNk', 'knnnnnnnnnk', 'kNNNNNNNNNk', '.kkkkkkkkk.'],
  toast: ['.kkk.kkk.', 'knnnknnnk', 'knNNNNNnk', 'knNDNNNnk', 'knNNNDNnk', 'knNNNNNnk', 'knnnnnnnk', 'kkkkkkkkk'],
  cheese: ['......kkk.', '....kkyyyk', '..kkyyyyyk', 'kkyyyyyyyk', 'kkkkkkkkkk', 'kyoyyyoyyk', 'kyyyoyyyok', 'kkkkkkkkkk'],
  butter: ['.kkkkkkkkk.', 'kyWyyyyyyyk', 'kyyyyyyyyok', 'kooooooooOk', '.kkkkkkkkk.'],
  honey: ['.kkkkkkk.', '.kNNNNNk.', 'kkkkkkkkk', 'kYyyyyyYk', 'kYwyyyyYk', 'kYyyyyyYk', 'kYYyyyYYk', '.kkkkkkk.'],
  caramel: recolor(WRAPPED_CANDY, { P: 'o', Q: 'O' }),
  chocolate: ['.kkkkkkk.', 'kNDkNDkNk', 'kDDkDDkDk', 'kkkkkkkkk', 'kNDkNDkNk', 'kDDkDDkDk', 'kkkkkkkkk'],
  soy: ['...kkk...', '...kck...', '...kkk...', '..kDDDk..', '.kDDDDDk.', '.kDwwwDk.', '.kDwcwDk.', '.kDwwwDk.', '.kDDDDDk.', '..kkkkk..'],

  // Smoke, wood and earth
  smoke: ['......kk...', '.....ksk...', '......kk...', '...kkk.....', '..ksssk.kk.', '.kssssskssk', 'kssssssssSk', 'kSsssssSSSk', '.kkkkkkkkk.'],
  barrel: ['..kkkkk..', '.kNnnnNk.', 'kSSSSSSSk', 'kNnnnnnNk', 'kNnnnnnNk', 'kSSSSSSSk', '.kNnnnNk.', '..kkkkk..'],
  pine: ['....k....', '...kLk...', '..kLGLk..', '.kLGGGLk.', '..kLGLk..', '.kLGGGLk.', 'kLGGGGGLk', 'kkkkkkkkk', '...kNk...', '...kkk...'],
  mushroom: ['..kkkkk..', '.knnWnnk.', 'knnnnnWnk', 'knWnnnnnk', 'kkkkkkkkk', '...kwk...', '...kwk...', '..kwwwk..', '..kkkkk..'],
  earth: ['....G....', '...GkG...', '....k....', '...kkk...', '.kkNNNkk.', 'kNNnNNnNk', 'kkkkkkkkk'],
  stone: ['..kkkkk..', '.ksWsssk.', 'kssssssSk', 'ksssssSSk', '.kSSSSSk.', '..kkkkk..'],

  // Green and vegetal
  grass: ['.k...k..k..', 'kGk.kGk.kGk', 'kGk.kGk.kGk', 'kGGkGGGkGGk', 'kGLGGLGGLGk', 'kkkkkkkkkkk'],
  'bell pepper': ['....kk...', '...kGk...', '.kkkkkkk.', 'kgGkgGkGk', 'kgwgGgGLk', 'kgGgGgGLk', 'kGgGGgGLk', '.kGkGkLk.', '..k.k.k..'],
  asparagus: ['..k..', '.kGk.', '.kLk.', 'kGLGk', '.kGk.', '.kGk.', 'kGGGk', '.kGk.', '.kGk.', '.kGk.', '.kkk.'],
  olive: recolor(OLIVE, { P: 'G', Q: 'L' }),
  'black olive': recolor(OLIVE, { P: 'X', Q: 'k', w: 'l' }),
  artichoke: ['....k....', '...kGk...', '..kGLGk..', '.kGLGLGk.', 'kGLGLGLGk', '.kLGLGLk.', '..kLGLk..', '...kkk...', '....k....'],
  tea: ['.kkkkk........', '.k...k........', '.k..kkkkkkkk..', '.k..kNNNNNNkkk', 'kkk.kWWWWWWk.k', 'kpk.kWWWWWWkkk', 'kkk..kWWWWk...', '...kkkkkkkkkk.'],
  hay: ['.kkkkkkkk.', 'kyoyyoyyok', 'kyyoyyoyyk', 'kNNNNNNNNk', 'kyoyyoyyok', 'kyyoyyoyyk', '.kkkkkkkk.'],

  // Riesling's famous petrol note (a good thing, not a flaw)
  petrol: ['....k....', '...kXk...', '...kXk...', '..kXXXk..', '.kXlXXXk.', '.kXbXpXk.', 'kXXXyXXXk', 'kXXXXXXXk', '.kXXXXXk.', '..kkkkk..'],
} satisfies Record<string, string[]>

export type FlavorIcon = keyof typeof FLAVOR_ART

// Words (singular, lowercase, no accents) that point at each drawing. The longest match wins,
// so "strawberry jam" is jam, "bell pepper" isn't black pepper, and "orange blossom" is a flower.
const WORDS: Record<FlavorIcon, string[]> = {
  pear: ['pear', 'asian pear', 'quince'],
  apricot: ['apricot', 'dried apricot'],
  peach: ['peach', 'white peach', 'nectarine', 'stone fruit'],
  apple: ['apple', 'green apple', 'red apple', 'baked apple', 'tree fruit'],
  cherry: ['cherry', 'black cherry', 'sour cherry', 'kirsch'],
  plum: ['plum', 'prune', 'damson'],
  lemon: ['lemon', 'lemon zest', 'lemon curd', 'citrus', 'meyer lemon'],
  lime: ['lime', 'lime zest', 'key lime'],
  orange: ['orange', 'orange peel', 'tangerine', 'mandarin', 'clementine', 'blood orange'],
  grapefruit: ['grapefruit', 'pomelo'],
  strawberry: ['strawberry'],
  raspberry: ['raspberry', 'red berry', 'berry', 'red currant', 'cranberry'],
  blackberry: ['blackberry', 'blackcurrant', 'black currant', 'cassis', 'black fruit', 'mulberry', 'boysenberry'],
  blueberry: ['blueberry'],
  grapes: ['grape', 'labrusca', 'methyl anthranilate', 'foxy'],
  pineapple: ['pineapple', 'tropical', 'tropical fruit', 'passion fruit', 'mango', 'lychee'],
  melon: ['melon', 'honeydew', 'cantaloupe', 'watermelon'],
  banana: ['banana', 'estery'],
  raisin: ['raisin', 'dried fruit', 'sultana', 'date'],
  fig: ['fig'],
  jam: ['jam', 'strawberry jam', 'jammy', 'compote', 'marmalade'],
  candy: ['artificial fruit', 'candy', 'bubblegum', 'cotton candy', 'jolly rancher'],
  guava: ['guava', 'pink guava'],
  rice: ['rice', 'toasted rice', 'sticky rice', 'rice cracker', 'mochi', 'sake'],
  ube: ['ube', 'purple yam', 'taro', 'sweet potato'],
  pickle: ['vinegar', 'vinegary', 'pickle', 'pickled', 'brine', 'briny', 'kimchi', 'kombucha'],
  flower: ['floral', 'flower', 'blossom', 'orange blossom', 'apple blossom', 'geranium', 'honeysuckle', 'linalool', 'terpene', 'elderflower', 'acacia', 'lavender'],
  rose: ['rose', 'rose petal'],
  violet: ['violet', 'iris'],
  jasmine: ['jasmine', 'white flower', 'gardenia'],
  vanilla: ['vanilla'],
  cinnamon: ['cinnamon', 'spice', 'spicy', 'baking spice', 'nutmeg', 'ginger'],
  clove: ['clove'],
  pepper: ['pepper', 'black pepper', 'white pepper', 'peppercorn', 'black peppercorn'],
  anise: ['anise', 'aniseed', 'star anise', 'licorice', 'liquorice', 'fennel'],
  mint: ['mint', 'herb', 'herbal', 'fresh herb', 'basil', 'sage', 'thyme', 'vegetative', 'green'],
  eucalyptus: ['eucalyptus', 'menthol'],
  bread: ['bread', 'yeast', 'yeasty', 'lees', 'leesy', 'flor', 'flor yeast', 'brioche', 'biscuit', 'dough'],
  toast: ['toast', 'toasty', 'burnt toast', 'charred', 'charcoal'],
  cheese: ['cheese', 'lactic', 'lactic acid', 'yogurt', 'cream'],
  butter: ['butter', 'buttery', 'diacetyl'],
  honey: ['honey', 'beeswax', 'honeycomb'],
  caramel: ['caramel', 'caramelized', 'butterscotch', 'molasses', 'toffee', 'brown sugar', 'maple'],
  chocolate: ['chocolate', 'cocoa', 'mocha', 'dark chocolate'],
  soy: ['soy sauce', 'soy', 'umami'],
  smoke: ['smoke', 'smoky', 'smoked'],
  barrel: ['oak', 'oaky', 'wood', 'woody', 'cedar', 'sawdust', 'barrel', 'phenolic'],
  pine: ['pine', 'resin', 'resinous', 'forest floor', 'evergreen'],
  mushroom: ['mushroom', 'truffle', 'earthy mushroom'],
  earth: ['earth', 'earthy', 'dust', 'dusty', 'soil', 'dirt', 'potting soil'],
  stone: ['stone', 'wet stone', 'slate', 'mineral', 'minerality', 'flint', 'chalk', 'concrete', 'gravel', 'saline'],
  grass: ['grass', 'cut grass', 'fresh cut grass', 'stemmy', 'stem', 'grassy'],
  'bell pepper': ['bell pepper', 'green pepper', 'capsicum', 'jalapeno'],
  asparagus: ['asparagus', 'green bean', 'canned vegetable', 'cooked vegetable'],
  olive: ['olive', 'green olive'],
  'black olive': ['black olive', 'tapenade'],
  artichoke: ['artichoke'],
  tea: ['tea', 'black tea', 'green tea', 'chamomile'],
  hay: ['hay', 'straw', 'dried herb', 'dried', 'tobacco'],
  petrol: ['petrol', 'petroleum', 'diesel', 'kerosene', 'gasoline', 'tdn', 'tar'],
}

/** Lowercase letters and digits only, accents dropped (Vietnamese đ too): 'Điện Biên' → 'dien bien'. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Plural to singular, roughly: cherries → cherry, peaches → peach, figs → fig. Not -ss words (grass). */
const singular = (word: string) =>
  word.endsWith('ies') ? `${word.slice(0, -3)}y` : /(ch|sh|x|ss)es$/.test(word) ? word.slice(0, -2) : /[^s]s$/.test(word) ? word.slice(0, -1) : word

// Both sides go through the same steps, so "molasses" still matches "molasses".
const simplify = (text: string) => normalize(text).split(' ').map(singular).join(' ')

const PHRASES = (Object.entries(WORDS) as [FlavorIcon, string[]][]).flatMap(([icon, words]) =>
  words.map((phrase) => ({ icon, words: simplify(phrase) })),
)

/**
 * The drawing for a tasting note, like "ripe pears" → pear, or undefined when nothing fits. The match that ends
 * latest wins, since the last word names the thing ("dried fig" is a fig, "green plum" a plum, "orange blossom"
 * a flower); between matches that end together, the longer one ("bell pepper" over "pepper").
 */
export function flavorIcon(flavor: string): FlavorIcon | undefined {
  const text = ` ${simplify(flavor)} `
  let best: { icon: FlavorIcon; end: number; length: number } | undefined
  for (const { icon, words } of PHRASES) {
    const at = text.lastIndexOf(` ${words} `)
    if (at < 0) continue
    const end = at + words.length
    if (!best || end > best.end || (end === best.end && words.length > best.length)) best = { icon, end, length: words.length }
  }
  return best?.icon
}
