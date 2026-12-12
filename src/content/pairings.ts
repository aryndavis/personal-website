// Built-in pairing ideas, with why each one works, for texted tasting notes that don't bring their own. Two classic
// matches and one unconventional snack per grape, then per style for grapes not listed. Edit the wording here.
import type { TastingNote } from './tastingNotes.ts'
import type { PairingIdea, WineStyle } from './types.ts'

const classic = (food: string, why: string): PairingIdea => ({ food, why })
const snack = (food: string, why: string): PairingIdea => ({ food, why, snack: true })

/**
 * Grape names (lowercase, no accents) and their ideas. The first name that appears in the note's grape wins. Red
 * grapes come first, then white ones from Rkatsiteli on (see RED below).
 */
const BY_GRAPE: [string[], PairingIdea[]][] = [
  [['cabernet sauvignon'], [
    classic('steak', 'The firm tannins grab onto the fat in a well-marbled steak, so each sip softens the next bite.'),
    classic('aged cheddar', 'Aged cheddar has the salty crystals and nutty depth to stand up to Cabernet’s dark fruit.'),
    snack('chocolate-covered espresso beans', 'Cabernet often has cocoa and coffee notes, and chocolate-covered espresso beans bring both to the front.'),
  ]],
  [['cabernet franc'], [
    classic('roast pork', 'Cabernet Franc’s red fruit and medium body suit pork without overwhelming it.'),
    classic('goat cheese', 'Loire Cabernet Franc has an herbal side that goes well with tangy goat cheese.'),
    snack('bell pepper strips and hummus', 'Cabernet Franc often has a green bell pepper note, and raw pepper strips turn it from odd to delicious.'),
  ]],
  [['merlot'], [
    classic('mushroom pasta', 'Merlot’s soft tannins and plummy fruit sit nicely next to earthy mushrooms without overpowering them.'),
    classic('meatloaf', 'Meatloaf’s sweet glaze and savory middle match Merlot’s ripe fruit, and nothing in the dish fights the wine.'),
    snack('dried cherries', 'Dried cherries pick up the red and black cherry notes Merlot is known for.'),
  ]],
  [['pinot noir'], [
    classic('salmon', 'Pinot Noir is light enough on tannin for fish, and its bright acidity cuts through salmon’s richness.'),
    classic('mushroom risotto', 'Pinot’s earthy side matches the mushrooms, and the acidity keeps a creamy risotto from feeling heavy.'),
    snack('truffle potato chips', 'Truffle chips echo the forest-floor notes in a good Pinot Noir, and the salt makes the fruit taste brighter.'),
  ]],
  [['syrah', 'shiraz'], [
    classic('barbecue', 'Syrah’s smoky, peppery side is made for food off the grill.'),
    classic('lamb', 'Lamb has enough flavor to match Syrah’s dark fruit, and the tannins cut through the fat.'),
    snack('peppered beef jerky', 'Syrah often tastes of cracked black pepper, and peppered jerky matches it while the tannins handle the chew.'),
  ]],
  [['grenache', 'garnacha'], [
    classic('roast vegetables', 'Grenache’s juicy red fruit and soft tannins go well with caramelized vegetables, especially peppers and eggplant.'),
    classic('chorizo', 'The paprika and fat in chorizo bring out Grenache’s spice, and the ripe fruit balances the heat.'),
    snack('strawberry fruit leather', 'Grenache is full of ripe strawberry, and a fruit leather turns that note all the way up.'),
  ]],
  [['tempranillo'], [
    classic('roast pork', 'Tempranillo’s savory, leathery notes and medium tannins suit roast pork, which won’t overpower it.'),
    classic('manchego', 'Manchego and Tempranillo both come from Spain, and the cheese’s nutty saltiness softens the wine’s tannins.'),
    snack('smoked almonds', 'Oak-aged Tempranillo often tastes of vanilla and smoke, and smoked almonds pick up on both.'),
  ]],
  [['sangiovese'], [
    classic('pizza', 'Sangiovese has high acidity, so it matches tomato sauce instead of clashing with it.'),
    classic('parmesan', 'Salty Parmesan softens Sangiovese’s tannins, and both share a savory, almost brothy depth.'),
    snack('marinated olives', 'Briny olives tame Sangiovese’s tannins and make its cherry fruit taste riper.'),
  ]],
  [['nebbiolo'], [
    classic('braised beef', 'Nebbiolo has big tannins and high acidity, and a slow-braised beef dish softens both.'),
    classic('truffle pasta', 'Nebbiolo comes from the same part of Italy as white truffles, and its earthy aromas sit right next to them.'),
    snack('rose Turkish delight', 'Nebbiolo smells like roses, and a piece of rose Turkish delight makes that floral note impossible to miss.'),
  ]],
  [['malbec'], [
    classic('steak', 'Malbec’s plush dark fruit and smooth tannins are an Argentine steakhouse classic.'),
    classic('beef empanadas', 'Beef empanadas with cumin and paprika match Malbec’s spice and soft fruit.'),
    snack('dark chocolate and blueberry trail mix', 'Malbec often tastes of blueberries and cocoa, and this mix picks up both.'),
  ]],
  [['zinfandel', 'primitivo'], [
    classic('barbecue ribs', 'Zinfandel’s jammy fruit stands up to sweet, smoky sauce that would make a leaner wine taste sour.'),
    classic('burgers', 'A juicy burger with all the toppings needs a bold, fruity red, and Zinfandel’s ripeness fits.'),
    snack('spicy candied pecans', 'Zinfandel has a sweet-spice side, and candied pecans with a little cayenne play to it.'),
  ]],
  [['gamay'], [
    classic('charcuterie', 'Gamay is light and juicy with low tannin, so it refreshes between bites of salami and pâté.'),
    classic('roast chicken', 'Gamay’s bright red fruit is gentle enough for chicken and lively enough for crispy skin.'),
    snack('sour cherry gummies', 'Gamay tastes like crunchy red berries and cherries, and sour cherry gummies make that bright fruit even more obvious.'),
  ]],
  [['poulsard', 'ploussard'], [
    classic('roast chicken', 'Poulsard is pale and delicate, closer to a rosé in weight, so it suits a simple roast chicken.'),
    classic('comté', 'Poulsard and Comté both come from the Jura, and the cheese’s nutty sweetness flatters the wine’s light red fruit.'),
    snack('cranberry crisps', 'Poulsard’s tart red currant and cranberry notes come forward next to cranberry crisps.'),
  ]],
  [['barbera'], [
    classic('lasagna', 'Barbera has bright acidity and gentle tannins, so it cuts through layers of cheese and tomato.'),
    classic('salumi', 'Barbera’s acidity slices through fatty cured meats, and its dark cherry fruit is better with a little salt.'),
    snack('cherry tomatoes with flaky salt', 'Barbera’s acidity matches fresh tomatoes, and the salt makes its cherry fruit stand out.'),
  ]],
  [['lagrein'], [
    classic('speck', 'Lagrein comes from Alto Adige, where speck is the local smoked ham, and the wine’s dark fruit and soft tannins match the smoke.'),
    classic('goulash', 'Alto Adige pours Lagrein with goulash, and the paprika and slow-cooked beef suit its deep color and spice.'),
    snack('dark chocolate with sea salt', 'Lagrein often tastes of dark berries and cocoa, and a salty dark chocolate brings out both.'),
  ]],
  [['rkatsiteli'], [
    classic('khachapuri', 'Rkatsiteli and khachapuri both come from Georgia, and the wine’s grip cuts through all that cheese and butter.'),
    classic('grilled mushrooms', 'Rkatsiteli has a savory, nutty side that goes well with earthy grilled mushrooms.'),
    snack('honey-roasted cashews', 'Amber Rkatsiteli often tastes of dried apricot, honey, and nuts, and honey-roasted cashews pick up on that.'),
  ]],
  [['chardonnay'], [
    classic('roast chicken', 'A round, buttery Chardonnay matches the golden skin and richness of a roast chicken.'),
    classic('lobster', 'Lobster with butter and an oaked Chardonnay share the same rich, creamy texture.'),
    snack('buttered popcorn', 'Oaked Chardonnay often tastes like butter and toast, and buttered popcorn leans all the way into it.'),
  ]],
  [['sauvignon blanc'], [
    classic('goat cheese', 'Sancerre and goat cheese come from the same part of the Loire, and the wine’s acidity cuts the cheese’s tang.'),
    classic('shellfish', 'Sauvignon Blanc’s citrus and crisp acidity work like a squeeze of lime over clams or shrimp.'),
    snack('salt and vinegar chips', 'Sauvignon Blanc is sharp and zesty, and salt and vinegar chips match its acidity so neither one tastes too sour.'),
  ]],
  [['riesling'], [
    classic('spicy Thai food', 'A touch of sweetness in Riesling cools spicy heat, and the acidity cuts through coconut milk.'),
    classic('pork', 'Pork and Riesling are a German classic, and the wine’s acidity works like a fruit sauce.'),
    snack('chili-lime mango', 'Riesling often tastes of stone fruit and lime, and chili-lime mango hits both while the sweetness cools the spice.'),
  ]],
  [['pinot grigio'], [
    classic('light seafood', 'Pinot Grigio is light and crisp, so it lets delicate fish and shrimp lead.'),
    classic('antipasti', 'Its clean, gentle flavor goes with almost everything on an antipasti board, from olives to fresh mozzarella.'),
    snack('cucumber with tzatziki', 'Pinot Grigio’s light pear and melon notes stay fresh next to cool cucumber and yogurt.'),
  ]],
  [['pinot gris'], [
    classic('warmly spiced dishes', 'Pinot Gris from Alsace or Oregon is richer than Pinot Grigio, which helps with warm spices like ginger and cinnamon.'),
    classic('brie', 'Its weight and hint of sweetness match soft, creamy cheeses like Brie.'),
    snack('candied ginger', 'Pinot Gris often has a gingery spice, and a piece of candied ginger brings it forward.'),
  ]],
  [['chenin blanc'], [
    classic('glazed pork', 'Chenin Blanc’s acidity and honeyed fruit match pork, especially with a sweet glaze.'),
    classic('soft cheeses', 'Chenin’s bright acidity cuts through creamy cheeses, and its honey notes flatter them.'),
    snack('honey-roasted peanuts', 'Chenin Blanc often tastes of honey and quince, and honey-roasted peanuts make that note stand out.'),
  ]],
  [['albarino', 'alvarinho'], [
    classic('oysters', 'Albariño’s salty, citrusy finish makes it taste like it was made for oysters.'),
    classic('grilled fish', 'It has enough body for grilled fish and enough acidity to act like a squeeze of citrus.'),
    snack('salted edamame', 'Albariño has a salty, sea-breeze edge, and lightly salted edamame plays to it.'),
  ]],
  [['gruner veltliner'], [
    classic('schnitzel', 'Grüner is Austria’s grape and schnitzel is Austria’s dish, and the wine’s acidity cuts the fried crust.'),
    classic('asparagus', 'Asparagus is famously hard to pair, but Grüner’s green, peppery notes handle it easily.'),
    snack('wasabi peas', 'Grüner Veltliner has a white pepper kick, and wasabi peas match it with their own.'),
  ]],
  [['viognier'], [
    classic('mild curries', 'Viognier’s apricot and floral notes and soft acidity balance mild, creamy curries.'),
    classic('roast chicken', 'It’s full-bodied enough for roast chicken, and its stone fruit acts like a fruit glaze.'),
    snack('dried apricots', 'Viognier smells like ripe apricots, and dried apricots make that the first thing you notice.'),
  ]],
  [['gewurztraminer'], [
    classic('spicy Asian food', 'Gewürztraminer’s lychee and rose aromas and slight sweetness stand up to bold spice.'),
    classic('Munster cheese', 'Munster and Gewürztraminer are both from Alsace, and the wine’s perfume tames the cheese’s funk.'),
    snack('lychee jelly cups', 'Gewürztraminer is known for tasting like lychee, and a lychee jelly cup makes the connection obvious.'),
  ]],
  [['vermentino'], [
    classic('pesto pasta', 'Vermentino has an herbal, slightly bitter edge that sits right next to basil and pine nuts.'),
    classic('grilled fish', 'Its crisp acidity and salty finish suit simple Mediterranean fish.'),
    snack('rosemary crackers', 'Vermentino often has a wild-herb note, and rosemary crackers bring it forward.'),
  ]],
  [['assyrtiko'], [
    classic('Greek salad', 'Assyrtiko’s high acidity stands up to tomatoes, feta, and a sharp vinaigrette.'),
    classic('grilled fish', 'It comes from Santorini, where it’s poured with grilled fish, and its mineral edge suits it.'),
    snack('pita chips with whipped feta', 'Assyrtiko is salty and mineral, and a whipped feta dip makes it taste even more like the seaside.'),
  ]],
  [['muscadet', 'melon de bourgogne'], [
    classic('oysters', 'Muscadet is the classic oyster wine: light, salty, and sharp enough to taste like a squeeze of lemon.'),
    classic('fish and chips', 'Its crisp acidity cuts through fried batter the way malt vinegar does.'),
    snack('roasted seaweed snacks', 'Muscadet has a briny, sea-spray edge, and roasted seaweed leans right into it.'),
  ]],
  [['moscato', 'muscat'], [
    classic('fruit tarts', 'Moscato’s light sweetness and peach notes match fruit desserts without tasting cloying.'),
    classic('spicy food', 'A little sweetness and low alcohol help cool down spicy dishes.'),
    snack('kettle corn', 'Moscato’s sweet, fizzy fruit and kettle corn’s salty-sweet crunch make a fun, easy match.'),
  ]],
]

const BY_STYLE: Record<WineStyle, PairingIdea[]> = {
  red: [
    classic('roast meats', 'Most reds have enough body and tannin for roasted meat, and the fat softens the tannins.'),
    classic('hard cheeses', 'Aged hard cheeses have the salt and depth to stand up to a red’s fruit and grip.'),
    snack('dark chocolate', 'A square of dark chocolate brings out the dark fruit in most reds, as long as it isn’t too sweet.'),
  ],
  white: [
    classic('seafood', 'A white’s acidity works like a squeeze of citrus over fish and shellfish.'),
    classic('chicken', 'Chicken is light enough that a white won’t get lost next to it.'),
    snack('salted popcorn', 'Salt makes a white wine’s fruit taste brighter, and plain popcorn keeps the focus on the wine.'),
  ],
  rosé: [
    classic('salads', 'Rosé has the acidity of a white and a little red fruit, so it works with salads and fresh vegetables.'),
    classic('grilled shrimp', 'Grilled shrimp is light and sweet, which suits a dry rosé’s red berry notes.'),
    snack('watermelon with feta', 'Rosé often tastes of watermelon and strawberry, and salty feta keeps the pairing from tasting too sweet.'),
  ],
  orange: [
    classic('warmly spiced dishes', 'Orange wine has a little tannin and a savory edge that handle spices like cumin and turmeric.'),
    classic('funky cheeses', 'Its texture and nutty notes stand up to washed-rind cheeses that would overwhelm a white.'),
    snack('dried apricots and pistachios', 'Orange wine often tastes of dried apricot and nuts, and this mix picks up both.'),
  ],
  sparkling: [
    classic('fried food', 'Bubbles and acidity scrub the grease from your palate between bites.'),
    classic('oysters', 'Dry sparkling wine’s crispness and saltiness are a classic with oysters.'),
    snack('potato chips', 'Salt brings out a sparkling wine’s fruit, and the bubbles cut through the fat.'),
  ],
  dessert: [
    classic('blue cheese', 'Sweet wine and salty blue cheese balance each other, which is why Sauternes and Roquefort are a classic.'),
    classic('fruit tarts', 'A dessert wine should be sweeter than the dessert, and a fruit tart is light enough to keep it that way.'),
    snack('salted caramel popcorn', 'Salted caramel brings out the honey and toffee notes in a dessert wine, and the salt keeps it from getting cloying.'),
  ],
}

// The red grapes are the entries before Rkatsiteli. Their ideas are for red wine, so a rosé or a white made from
// them ("Grenache Blanc", "Syrah rosé") goes by its style instead. White grapes' ideas also suit orange wine.
const FIRST_WHITE = BY_GRAPE.findIndex(([names]) => names.includes('rkatsiteli'))
const fits = (index: number, style: WineStyle | undefined, grape: string) =>
  index < FIRST_WHITE
    ? (style === undefined || style === 'red') && !/\b(blanc|blanca|bianco|gris|grigio|white)\b/.test(grape)
    : style === undefined || style === 'white' || style === 'orange'

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

/**
 * Built-in pairing ideas for a wine: by its grape (the first one, for a blend), else by its style. Sparkling,
 * dessert, and rosé wines go by style, since their grapes taste so different made that way, and so does a white
 * made from a red grape. An idea for something the note
 * already says it was paired with is left out.
 */
export function builtInPairings(grape: string, style?: WineStyle, pairedWith?: string): PairingIdea[] | undefined {
  const first = normalize(grape).split(/,|\/|&|\+|\band\b/)[0].trim()
  const index = BY_GRAPE.findIndex(([names]) => names.some((name) => first.includes(name)))
  const byGrape = index >= 0 && fits(index, style, first) ? BY_GRAPE[index][1] : undefined
  const ideas = byGrape ?? (style ? BY_STYLE[style] : undefined)
  if (!ideas) return undefined
  const ate = normalize(pairedWith ?? '')
  const left = ideas.filter((idea) => !ate || !ate.includes(normalize(idea.food)))
  return left.length ? left : undefined
}

/** A note without pairing ideas of its own gets the built-in ones for its grape or style (`style` as guessed if unset). */
export function withBuiltInPairings(note: TastingNote, style = note.style): TastingNote {
  if (note.pairingIdeas?.length || note.suggestedPairings?.length) return note
  const pairingIdeas = builtInPairings(note.grape, style, note.pairedWith)
  return pairingIdeas ? { ...note, pairingIdeas } : note
}
