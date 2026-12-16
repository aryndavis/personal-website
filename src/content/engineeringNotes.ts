import type { Entry, Inline } from './types'
// Code samples live in their own files (engineering-notes/<post>/), so they're shown exactly as written.
import textCurl from './engineering-notes/text-to-post/curl.sh.txt?raw'
import textFormat from './engineering-notes/text-to-post/format.txt?raw'
import textFunction from './engineering-notes/text-to-post/function.ts.txt?raw'
import textHandler from './engineering-notes/text-to-post/handler.ts.txt?raw'
import textParse from './engineering-notes/text-to-post/parse-note.ts.txt?raw'
import textPreview from './engineering-notes/text-to-post/preview.ts.txt?raw'
import textPublish from './engineering-notes/text-to-post/publish.ts.txt?raw'
import textSignature from './engineering-notes/text-to-post/signature.ts.txt?raw'
import textSiteReads from './engineering-notes/text-to-post/site-reads.ts.txt?raw'
import closetClip from './engineering-notes/closet-scanner/clip-score.ts.txt?raw'
import closetVenv from './engineering-notes/closet-scanner/venv.sh.txt?raw'
import closetDownload from './engineering-notes/closet-scanner/download.py.txt?raw'
import closetExport from './engineering-notes/closet-scanner/export.sh.txt?raw'
import closetQuantize from './engineering-notes/closet-scanner/quantize.py.txt?raw'
import closetGroups from './engineering-notes/closet-scanner/groups.ts.txt?raw'
import closetAttach from './engineering-notes/closet-scanner/attach-parts.ts.txt?raw'
import closetPipeline from './engineering-notes/closet-scanner/pipeline.ts.txt?raw'
import closetFetch from './engineering-notes/closet-scanner/fetch-hook.ts.txt?raw'
import colorNeutral from './engineering-notes/closet-color/neutral.ts.txt?raw'
import colorSampling from './engineering-notes/closet-color/sampling-mask.ts.txt?raw'

// Engineering notes: how the things on this site are made, step by step, with the code. Bodies are blocks like the
// other posts (see types.ts), plus `code` blocks. Never put a real phone number, token or account ID here.

/** Inline code, like a command or a setting name. */
const c = (text: string): Inline => ({ text, code: true })

export const engineeringNotes: Entry[] = [
  {
    slug: 'closet-color-theory',
    title: 'Teaching my closet to see color the way I do',
    date: '2026-12-16',
    summary: 'How my outfit roulette uses color theory, why a photo of a piece isn’t the same as its color, and what worked and didn’t when I tried to fix that on my own clothes.',
    tags: ['color theory', 'computer vision', 'React'],
    body: [
      { type: 'p', text: 'I’m expanding what it means to be colorful in my wardrobe. As I’ve picked up more clothes in more colors, I want to make cool color combinations, but I need a better understanding of color theory to do it.' },
      { type: 'p', text: ['Some combinations also just look off to my eye, because of undertones, lighting, and things like that. So I wanted ', { text: 'my closet', href: 'https://closet.arynlynn.com' }, ' to help me classify my clothes and get better at going out of my comfort zone to make those combos.'] },
      { type: 'p', text: 'I’m always scanning my closet for holes: pieces that would expand the color palettes I already wear, and something new to draw inspiration from. I used to have no red clothes, and now I have a few solid pieces. I’m now realizing I have a pair of purple jeans I haven’t worn, because it feels like there’s nothing to match them! And I love my baggy yellow cargo pants, but I wish I had a more pastel, butter yellow pair, since that fits my personal favorite colors to wear.' },
      { type: 'h', text: 'How the roulette thinks about color' },
      { type: 'p', text: ['The closet has an outfit roulette that shuffles my clothes into new looks. Its color theory mode uses the ', { text: 'color wheel', strong: true }, ', where every ', { text: 'hue', strong: true }, ' (red, yellow, blue, and everything between) has a spot measured in degrees, from 0 to 360. A color scheme is a rule about how far apart those spots are:'] },
      { type: 'list', items: [[{ text: 'Tonal:', strong: true }, ' one hue, light and dark.'], [{ text: 'Analogous:', strong: true }, ' neighbors, about 30° apart.'], [{ text: 'Complementary:', strong: true }, ' opposites, 180° apart.'], [{ text: 'Triadic:', strong: true }, ' three hues, 120° apart.']] },
      { type: 'p', text: 'There are a few more, including one called “Clash on purpose.” I can let each shuffle choose a scheme or pick one myself. If nothing in my closet fits the one I pick, it tells me that and suggests trying another.' },
      { type: 'p', text: 'Real clothes almost never land exactly 180° apart, so the roulette leaves some room: up to 25° for schemes with spots far apart, like complementary, and 20° for close ones, like tonal. The orange in my Aminé hoodie and the blue of my winter coat are 202° apart, and that still counts as opposites. When I let the shuffle choose, there’s no cutoff at all, and a piece just gets less likely the further it is from a spot.' },
      { type: 'image', src: 'images/engineering-notes/closet-color/opposites.jpg', alt: 'A mirror selfie of me in a yellow puffer, gray graphic tee, dark blue balloon pants, and blue Nikes, next to a color wheel. The puffer is marked at 41 degrees and the Nikes at 221 degrees, directly across from each other. The tee and pants are listed as neutral.', caption: 'One of my outfits on the color wheel. The puffer and the Nikes are exact opposites.' },
      { type: 'p', text: 'I wore this outfit on November 24, before the roulette knew any color theory. My yellow puffer sits at 41° and my blue Nikes sit at 221°, which makes them exactly 180° apart. The tee and the balloon pants count as neutrals, so they go with everything, and the look comes out as complementary.' },
      { type: 'p', text: ['Deciding what counts as neutral took its own set of rules. Black, white, and gray are easy, but cream, camel, and denim get worn like neutrals too. The main test is ', { text: 'chroma', strong: true }, ', which is how colorful something looks:'] },
      { type: 'code', label: 'TypeScript', text: colorNeutral },
      { type: 'p', text: 'A cutoff like that always has close calls. The scanner read my Nikes as such a dark navy that their chroma is 0.25, barely over the 0.2 limit. A slightly darker photo would have made them a neutral, and the same outfit would have been “Neutrals + a pop.”' },
      { type: 'h', text: 'Why a photo isn’t a color' },
      { type: 'p', text: ['The math only works if the color going into it is right. The scanner (I wrote about it in ', { text: 'another note', href: 'https://arynlynn.com/engineering-notes/closet-scanner-layers' }, ') cuts each piece out of my outfit photo, groups its pixels into similar colors, and keeps the biggest group as the main color. On real clothes, a few things get in the way:'] },
      { type: 'list', items: [[{ text: 'Edges.', strong: true }, ' A cutout’s outline picks up bits of floor, skin, and whatever piece is next to it.'], [{ text: 'Lighting.', strong: true }, ' The same fabric looks different in my hallway, in an elevator, and outside at night.'], [{ text: 'Dark fabric.', strong: true }, ' My maroon fur jacket reads as black in its photo, so the roulette treats it as a neutral.'], [{ text: 'Patterns.', strong: true }, ' A striped top has no single main color to find.']] },
      { type: 'p', text: 'It already had one trick for shadows and shine. Before grouping the pixels, it skips the darkest 30% and the brightest 5%, since folds make fabric look darker than it is.' },
      { type: 'h', text: 'Trimming the edges' },
      { type: 'p', text: ['The first fix was to ignore the outline. The scanner now shrinks each cutout by 3 pixels on every side before it reads the color, which is called ', { text: 'erosion', strong: true }, '. The sticker in my closet stays the same, and only the color sampling changes.'] },
      { type: 'image', src: 'images/engineering-notes/closet-color/trimmed-edges.jpg', alt: 'My silver shoes as the scanner sees them, twice. Reading the whole cutout gives charcoal. With a pink band marking the trimmed edges, the remaining pixels read as gray.', caption: 'My silver shoes at the size the scanner reads them. The pink band is what gets trimmed.' },
      { type: 'p', text: 'Small pieces lose the most. About half of the pixels in those silver shoes were edge, and the floor and shadows there dragged the color down to charcoal. Trimmed, they read as gray, which is as close to silver as a flat color gets in that light. A thin strap could disappear completely, so the function trims less whenever it would leave under a third of the piece:' },
      { type: 'code', label: 'TypeScript', text: colorSampling },
      { type: 'p', text: 'I checked it against 30 pieces whose color is clear from their name. The scanner got 22 right before and 23 after. That’s a small gain, but the pieces that changed the most were the shoes, where it was needed.' },
      { type: 'p', text: 'It also made one piece worse. My Harlem Hellfighters tee is black with a big brown and gold print. Without its black edges, the print won the count and the tee read as brown. The pattern detection further down catches that one.' },
      { type: 'h', text: 'Correcting the lighting (this didn’t work)' },
      { type: 'p', text: ['I expected this one to be the big improvement. ', { text: 'Gray-world white balance', strong: true }, ' assumes that all the colors in a photo average out to gray. If the average leans orange, the light must be orange, so you shift everything back toward blue.'] },
      { type: 'compare', before: { src: 'images/engineering-notes/closet-color/lighting-before.jpg', alt: 'An elevator selfie in a granny square jacket, white top, and pink cargo pants. The pants read as pink.' }, after: { src: 'images/engineering-notes/closet-color/lighting-after.jpg', alt: 'The same photo after the lighting correction, tinted cooler. The pants now read as lavender.' }, caption: 'The same photo before and after the lighting correction. My pink cargos turned lavender.' },
      { type: 'p', text: 'It made things worse: 17 of 30 right, down from 23. Most of my photos are in the same hallway, which has beige walls and a lot of brown, so the average color was never going to be gray. The correction blamed the light for the color of the building and pushed all my clothes toward blue. My phone had already balanced the photos, too.' },
      { type: 'p', text: 'From a single photo, a beige wall in white light and a white wall in warm light can look identical. Without something in the frame that I know is white, there’s no way to tell them apart, so I left this out.' },
      { type: 'h', text: 'More than one look at the same piece' },
      { type: 'p', text: 'What does help with lighting is a habit I already had. I take a lot of my fit pics in the same place: 15 of the 21 outfits in my closet were photographed in that hallway. The light there isn’t perfect, but it’s about the same every time, so it’s slightly easier to standardize the colors across pieces.' },
      { type: 'p', text: 'I also rewear my clothes, so the same piece can get scanned more than once. Each new photo is another read on its color, in different lighting and from a different angle. My Aminé hoodie ended up in the closet twice, which makes it a good test:' },
      { type: 'image', src: 'images/engineering-notes/closet-color/same-hoodie.jpg', alt: 'Two mirror selfies of me in the same brown hoodie with a big orange print of a face. On October 8 the scanner named its color brown, with a hue of 15 degrees. On October 23 it named it coral, with a hue of 14 degrees.', caption: 'The same hoodie, scanned from two photos.' },
      { type: 'p', text: 'One scan named it brown and the other named it coral, which sound like different colors. Their hues are only 1° apart, though, so they were almost the same color on either side of the line between two names. The roulette goes by the hue, so it treats both hoodies the same way.' },
      { type: 'h', text: 'Letting me overrule it' },
      { type: 'p', text: 'Some photos can’t be saved by code, so I added a color picker to each piece’s page. My long winter coat was photographed at night in front of neon lights, and the scanner called it charcoal. I changed it to blue, and the roulette uses my answer from now on.' },
      { type: 'image', src: 'images/engineering-notes/closet-color/winter-coat.jpg', alt: 'Me at night in a long patterned winter coat, framed by a glowing neon mirror. Beside it are two swatches: charcoal, which the scanner read, and blue, which I saved instead.', caption: 'My winter coat in neon light, and the color I saved for it.' },
      { type: 'h', text: 'Finding the patterns' },
      { type: 'p', text: 'For patterned pieces, the scanner now looks for two clearly different colors that each cover at least 12% of the piece and touch each other all over it. The touching part matters most. A shadow meets the lit side of a shirt along one soft line, while stripes and prints meet everywhere.' },
      { type: 'image', src: 'images/engineering-notes/closet-color/patterns.jpg', alt: 'Four pieces with the colors the scanner found. A striped top, a granny square jacket, and cow print shoes were all found to be patterned, with two colors each. Check pants were read as one solid brown.', caption: 'Three patterns it found, and one it missed.' },
      { type: 'p', text: 'It found 11 of my 16 patterned pieces, and only called 1 of 26 solid pieces patterned (a crochet top, which is fair). It misses small patterns like my check pants, because the checks blur together at that size. I also tried having it name the kind of pattern, like stripes or plaid, but it was right 5 times out of 11, so I took that out.' },
      { type: 'p', text: 'In the roulette, a patterned piece goes with neutrals or with one of its own colors, and the shuffle aims for one pattern per look.' },
      { type: 'h', text: 'What I learned' },
      { type: 'p', text: 'Testing on my own clothes is what kept me from shipping the lighting fix. It’s a well-known technique, and it sounded right until I saw my pink pants turn purple. These numbers also come from the same photos I used to tune the rules, so I expect it to do a little worse on new ones.' },
      { type: 'h', text: 'What’s next' },
      { type: 'p', text: 'I want the closet to show me its holes: which colors would open up the most new combinations with what I already own. I’d also like a “what goes with this?” view for a single piece, starting with the purple jeans.' },
      { type: 'p', text: 'And since pieces get scanned again whenever I rewear them, the closet could put those scans to use. Right now, when I tell it a piece is already in there, it keeps the first color it saved. Combining the colors from every photo should get closer to what the piece really looks like.' },
    ],
  },
  {
    slug: 'closet-scanner-layers',
    title: 'How I got my closet scanner to tell a jacket from the shirt under it',
    date: '2026-12-03',
    summary: 'Step by step, with the code: swapping my closet’s clothing model for one that sees layers, shrinking it to run in the browser, and everything that didn’t work along the way.',
    tags: ['computer vision', 'transformers', 'ONNX', 'React'],
    body: [
      { type: 'p', text: 'I live in New York City, where fall and winter can be long and require an immense amount of layering. So it was frustrating that the first version of my closet scanner often combined my jackets and tops into one piece.' },
      { type: 'p', text: 'It also broke the whole premise of the project. I want to catalog my clothes so I can shuffle them (randomly, or elegantly) into new outfits I hadn’t thought of before. Some of my jackets are statement pieces that I pair with an outfit on purpose, but my heavier coats are for certain temperatures, no matter what I’m wearing underneath. When the scanner read a shirt and a jacket as one piece, the shuffle couldn’t work properly, and the result was just plain wrong.' },
      { type: 'p', text: 'The obvious workaround was to take my jacket off for every fit pic, but that didn’t make sense either, since sometimes the jacket is part of the fit! There’s usually a technical solution to a problem that would otherwise require a change in user behavior. And since I’m the only user and this is my project, I get to choose the technical solution.' },
      { type: 'p', text: 'I also studied Intelligent Systems in the Columbia CS program, and one of my favorite classes was computer vision. For my final project, I built a model that measured how long Tiger Woods held the follow-through on his golf swing, to tell whether a shot was good or bad. So I was eager to get back into the mud with models. LLMs have taken over so much of the conversation about AI that it’s easy to forget about good old transformers doing other jobs, like looking at pictures.' },
      { type: 'p', text: 'Here’s how I fixed it, step by step, with the code, including what I tried that didn’t work and the trade-offs I made along the way. I define each term the first time it comes up, so you don’t need a machine learning background to follow along.' },
      { type: 'h', text: 'What you’ll need' },
      { type: 'list', items: [[{ text: 'A web app that runs a vision model in the browser.', strong: true }, ' Mine is a React app. The scanner runs entirely on my phone, so my photos are never uploaded anywhere to be analyzed.'], [{ text: 'Python', strong: true }, ', to convert and shrink the model. This only happens once, on a laptop.'], [{ text: 'A few dozen of your own photos to test with.', strong: true }, ' This turned out to matter more than anything else.']] },
      { type: 'h', text: 'Some background: models, LLMs and vision transformers' },
      { type: 'p', text: 'A few definitions first, since everything else builds on them.' },
      { type: 'list', items: [[{ text: 'Model:', strong: true }, ' a program whose behavior is learned from examples instead of written by hand. Under the hood, it’s a long chain of math operations with millions (or billions) of adjustable numbers.'], [{ text: 'Parameters (or weights):', strong: true }, ' those adjustable numbers. ', { text: 'Training', strong: true }, ' is the process of nudging them, over many examples, until the model’s answers match the right ones. A model’s size is usually given as its number of parameters.'], [{ text: 'Dataset and labels:', strong: true }, ' the examples a model learns from, and the answers attached to them. For clothing, that means photos where people have traced each garment and named it (“shirt,” “pants”).'], [{ text: 'Fine-tuning:', strong: true }, ' taking a model someone already trained on a big general dataset and training it a little more on a smaller, specific one. It’s much faster than training from scratch, because the model has already learned the basics, like edges, shapes and textures.']] },
      { type: 'p', text: ['A ', { text: 'transformer', strong: true }, ' is an architecture, meaning a particular design for that chain of math, not a product. Its key idea is ', { text: 'attention', strong: true }, ': the input is broken into pieces, and for every piece, the model works out how much each of the other pieces matters to it. That’s how it understands context.'] },
      { type: 'p', text: ['An ', { text: 'LLM', strong: true }, ' (large language model), like the one in a chatbot, is a transformer trained on text. Its pieces are ', { text: 'tokens', strong: true }, ' (chunks of text, usually a word or part of a word). It reads a sequence of tokens and predicts the next one, over and over, which is how it writes. It has billions of parameters and an open-ended output: it can say anything.'] },
      { type: 'p', text: ['My scanner uses a different transformer, called ', { text: 'SegFormer', strong: true }, ', built for ', { text: 'semantic segmentation', strong: true }, ': giving every pixel of a photo a label. Its pieces are ', { text: 'patches', strong: true }, ', small squares of the photo. Attention lets every patch take every other patch into account, so a patch of denim near the waist can “know” it’s part of a pair of jeans. Its output is a map of the photo where each pixel says what it is (shirt, pants, shoe…), chosen from a fixed list. There’s no prompt and no text out. It comes in sizes from B0 to B5, and the smallest has about 4 million parameters, which is why it runs comfortably on a phone.'] },
      { type: 'p', text: ['SegFormer has two halves. The ', { text: 'encoder', strong: true }, ' turns the photo into rich descriptions of each patch, and the ', { text: 'decoder', strong: true }, ' turns those descriptions into a label for every pixel. You’ll see both in action below.'] },
      { type: 'p', text: ['The detail that ends up mattering most: ', { text: 'a segmentation model can only tell apart the labels it was trained on.', strong: true }, ' No setting or clever code can make it see a difference its training data never taught it.'] },
      { type: 'p', text: ['The third kind of model in this story is ', { text: 'CLIP', strong: true }, ', which is also a transformer. It was trained on hundreds of millions of images paired with their captions, and it turns both images and sentences into ', { text: 'embeddings', strong: true }, ': lists of numbers (vectors) that capture meaning, positioned so that a picture and a sentence describing it land close together. That lets CLIP sort images into categories it was never explicitly trained on, just by comparing a picture’s embedding to embeddings of sentences like “a photo of a jacket.” This is called ', { text: 'zero-shot classification', strong: true }, '. The catch is that CLIP looks at a whole picture at once, not at individual pixels.'] },
      { type: 'h', text: 'Step 1: Figure out why the model can’t do it' },
      { type: 'p', text: ['My original scanner used ', c('segformer_b0_clothes'), ', a small SegFormer trained on a dataset called ATR. I looked at its label list, and the problem was right there: ', { text: 'ATR has one label, ', strong: true }, c('Upper-clothes'), { text: ', for everything worn on the upper body.', strong: true }, ' A jacket and the shirt under it are literally the same class to this model.'] },
      { type: 'p', text: ['That told me what kind of fix I needed. Better code after the model wouldn’t help. ', { text: 'I needed a model that had been trained with jackets and shirts as different labels.', strong: true }] },
      { type: 'h', text: 'Step 2: The quick fix that didn’t work (CLIP)' },
      { type: 'p', text: 'Before swapping models, I tried something cheaper: keep the old model to find the upper-body piece, then ask CLIP whether that piece looks more like a jacket or a top. I wrote a few descriptions of each (“a photo of a denim jacket,” “a photo of a t-shirt”…), turned them into embeddings ahead of time, and compared each cutout against them in the browser.' },
      { type: 'p', text: ['The comparison uses two bits of math. A ', { text: 'dot product', strong: true }, ' multiplies two vectors number by number and adds it all up, and it’s larger the more the vectors point the same way, so it works as a similarity score. ', { text: 'Softmax', strong: true }, ' turns a list of scores into probabilities that add up to 1, exaggerating the gaps so the best match stands out:'] },
      { type: 'code', label: 'TypeScript', text: closetClip },
      { type: 'p', text: 'A piece only became a jacket with a clear majority (60%), so a close call stayed a top.' },
      { type: 'p', text: ['It worked well on its own terms: 28 of 33 test photos were right, a denim jacket and a trench coat came out as jackets, and each check took 2 to 3 seconds. ', { text: 'But it couldn’t fix my actual problem.', strong: true }, ' CLIP labels the whole piece the old model found, and when I wore a jacket over a shirt, the old model had already merged the two into one blob. CLIP could only tell me that the blob was a jacket. It could never split it.'] },
      { type: 'p', text: ['That was the lesson of this step: ', { text: 'a classifier can’t undo a mistake the segmentation made.', strong: true }, ' The split has to happen at the pixel level.'] },
      { type: 'h', text: 'Step 3: Find a model trained on the right labels' },
      { type: 'p', text: 'Fashionpedia is a public clothing dataset of about 48,000 photos, labeled pixel by pixel with 46 categories. Jacket, coat, cardigan, vest, shirt, t-shirt and sweater are all separate labels. It even labels garment parts on their own: sleeves, collars, lapels, pockets and zippers.' },
      { type: 'p', text: ['Instead of training my own model on it, I found one someone had already fine-tuned on it and shared on Hugging Face (a site where people publish models and datasets, a bit like GitHub for machine learning): ', c('sayeed99/segformer-b3-fashion'), ', a SegFormer-B3 with about 47 million parameters.'] },
      { type: 'p', text: ['Before building anything around it, I tested it on 18 of my own outfit photos, coloring each label differently so I could see at a glance whether jackets and shirts came apart. ', { text: 'In 10 of the 11 layered outfits, they did.', strong: true }] },
      { type: 'p', text: 'Seeing the layers split was so cool! It reminded me how powerful computers can be, and how we can take bits of information (1s and 0s) and make them represent real-world things. Computer vision feels more directly like science fiction to me than other parts of computing, so I love getting to see what’s going on inside the model, even if it’s still a black box sometimes.' },
      { type: 'image', src: 'images/engineering-notes/closet-scanner/layered-scans.jpg', alt: 'Three of my mirror selfies in layered outfits, each above a copy where the model has colored every piece: a patterned fleece jacket over a graphic tee, a black-and-white spotted coat over a cow-print dress, and a crochet cardigan over a white tank. Jackets are orange, tops blue, bottoms green, the dress pink, shoes purple and sleeves gray.', caption: 'Three of my layered outfits, and what the model sees. Each color is a different label: jackets in orange, tops in blue, and sleeves in gray, since the model labels them on their own.' },
      { type: 'h', text: 'A look inside the model' },
      { type: 'p', text: ['Before converting anything, I wanted to see what the model was actually doing with my photos. SegFormer’s encoder works in four stages. Each one looks at the photo as a coarser grid of squares, but describes each square with more numbers: 64 numbers per square at stage 1 (a 128×128 grid), up to 512 per square at stage 4 (a 16×16 grid). Those lists of numbers are called ', { text: 'features', strong: true }, ', and they’re the model’s internal description of what’s in each square.'] },
      { type: 'p', text: ['Hundreds of numbers per square are impossible to look at directly, so I squeezed each stage down to three numbers with ', { text: 'PCA', strong: true }, ' (principal component analysis). PCA finds the few directions in which the numbers vary the most and keeps only those, which loses detail but keeps the biggest differences. I drew those three numbers as red, green and blue, so squares the model thinks of as similar come out in similar colors.'] },
      { type: 'image', src: 'images/engineering-notes/closet-scanner/inside-the-model.jpg', alt: 'Eight panels for one outfit, a fleece jacket over a graphic tee and jeans: the photo; stages 1 to 4 of the encoder as colored grids, going from busy edges and textures to a blocky shape where the background is one flat color and the jacket, shirt and jeans are separate regions; the jacket score, bright on the body of the jacket; the top score, bright on the tee; and the result, each piece colored by label.', caption: 'One outfit on its way through the model: the four encoder stages, the jacket and top scores, and the final pieces.' },
      { type: 'p', text: 'You can watch it go from seeing to understanding:' },
      { type: 'list', items: [[{ text: 'Stage 1', strong: true }, ' is mostly edges and texture. The floor tiles, the door frame and the pattern on my jacket all light up the same way.'], [{ text: 'Stage 2', strong: true }, ' starts grouping things, but the hallway is still busy.'], [{ text: 'By stage 3,', strong: true }, ' the whole background is one flat color, and the jacket, the shirt and the jeans are separate regions. This is where the model has stopped caring about texture and started caring about ', { text: 'what things are', em: true }, '.'], [{ text: 'Stage 4', strong: true }, ' is the most abstract, a 16×16 sketch of the outfit.']] },
      { type: 'p', text: 'Then the decoder combines all four stages into a 128×128 map with a score for every label at every square. The Jacket and Top panels show two of those scores, from 0 (dark purple) to 1 (bright yellow). They barely overlap, which is the whole point of this project: the model is confident about where the jacket ends and the shirt begins. Notice that the jacket score covers the body of the jacket but not the sleeves. That’s because the sleeves have their own label, which comes back in step 7.' },
      { type: 'p', text: 'In the last panel, each pixel takes the label with the highest score, and the sleeves are joined back onto the jacket (more on that in step 7). Those become the pieces in my closet.' },
      { type: 'h', text: 'Step 4: Convert the model to ONNX' },
      { type: 'p', text: ['The model on Hugging Face is a ', { text: 'PyTorch', strong: true }, ' model. PyTorch is the Python library most models are trained in, and a PyTorch model needs Python (and PyTorch) to run, which a browser doesn’t have.'] },
      { type: 'p', text: [{ text: 'ONNX', strong: true }, ' (Open Neural Network Exchange) solves that. It’s an open file format that describes a model as a graph: every math operation in order, plus all the weights, in a way that doesn’t depend on the library it came from. Once a model is in ONNX, ', { text: 'ONNX Runtime', strong: true }, ' can run it almost anywhere, including in a browser, where it runs as ', { text: 'WebAssembly', strong: true }, ', a compact, low-level kind of code that browsers can run much faster than ordinary JavaScript.'] },
      { type: 'p', text: ['Hugging Face’s ', c('optimum'), ' library does the conversion. I set it up in a ', { text: 'virtual environment', strong: true }, ' (', c('venv'), '), a self-contained folder of Python packages, so these exact versions don’t clash with anything else on my laptop:'] },
      { type: 'code', label: 'Terminal', text: closetVenv },
      { type: 'p', text: ['Then I downloaded the model at a pinned ', { text: 'revision', strong: true }, '. Models on Hugging Face are stored in git, so every version has a commit ID, and pinning one means I always get exactly the same files, even if the author updates the model later:'] },
      { type: 'code', label: 'Python', text: closetDownload },
      { type: 'p', text: [c('model.safetensors'), ' holds the weights. (Safetensors is a format that only stores numbers, so unlike older formats, loading it can’t run hidden code.) The ', c('.json'), ' files describe the model’s shape, its labels, and how to prepare a photo for it.'] },
      { type: 'p', text: 'Then the conversion itself:' },
      { type: 'code', label: 'Terminal', text: closetExport },
      { type: 'p', text: [{ text: 'One gotcha:', strong: true }, ' ', c('optimum-cli'), ' has no ', c('--revision'), ' flag, so given a model name, it always grabs the latest version. Downloading a pinned revision first and converting the local copy keeps it repeatable.'] },
      { type: 'h', text: 'Step 5: Shrink it with quantization' },
      { type: 'p', text: ['The converted model was 190 MB, which is a lot to download onto a phone. Most of that is the weights, each stored as a 32-bit ', { text: 'floating-point number', strong: true }, ' (a decimal number with lots of precision, taking 4 bytes).'] },
      { type: 'p', text: [{ text: 'Quantization', strong: true }, ' stores weights with less precision. For each group of weights, it finds the smallest and largest values, splits that range into 256 evenly spaced steps, and stores each weight as the number of its nearest step (an 8-bit integer from 0 to 255, taking 1 byte). When the model runs, it multiplies back out to approximate the original. Models turn out to be surprisingly tolerant of this rounding. “Dynamic” quantization means only the weights are converted ahead of time, and the values flowing through the model are rounded on the fly while it runs.'] },
      { type: 'p', text: 'ONNX Runtime does it in a few lines:' },
      { type: 'code', label: 'Python', text: closetQuantize },
      { type: 'p', text: [c('QUInt8'), ' is “quantized unsigned 8-bit integer,” the 0-to-255 format above. ', { text: 'That brought it down to 91 MB.', strong: true }] },
      { type: 'p', text: ['My first try quantized every kind of operation and crashed with an error. So I limited it to matrix multiplications: ', c('MatMul'), ' (matrix multiply) and ', c('Gemm'), ' (general matrix multiply, a matrix multiply plus an added constant). Transformer layers are mostly matrix multiplications, so that’s where most of the weights live. It’s also why the model is about half the size rather than a quarter: SegFormer also has ', { text: 'convolution', strong: true }, ' layers (small filters that slide across the image, used to cut it into patches and to blend each patch with its neighbors), and those stay at full precision.'] },
      { type: 'p', text: 'I re-ran my 18 photos on the quantized model to make sure the results held up before moving on.' },
      { type: 'h', text: 'Step 6: Map the model’s labels to my closet' },
      { type: 'p', text: 'The model knows 46 labels, but my closet has a handful of sections. So I grouped them, with jackets, coats, cardigans and vests as the outer layers:' },
      { type: 'code', label: 'src/vision/masks.ts', text: closetGroups },
      { type: 'p', text: [c('minArea'), ' is the smallest share of the photo a piece has to cover (0.008 is 0.8%), so a few stray pixels don’t become a “skirt.”'] },
      { type: 'p', text: 'I also left one label out on purpose: glasses. The model was very good at finding them, and it kept cutting out my everyday glasses, eyes included, as an accessory.' },
      { type: 'h', text: 'Step 7: Put the sleeves back on' },
      { type: 'p', text: ['Because Fashionpedia labels sleeves on their own, a jacket’s cutout would come out without its sleeves unless I put them back. The sleeves are in the results, just under a separate ', c('sleeve'), ' label.'] },
      { type: 'p', text: ['So after the model runs, I join each part back to the garment it touches most. First I split each part’s pixels into ', { text: 'connected components', strong: true }, ': groups of pixels that touch each other, so a left sleeve and a right sleeve become two separate blobs. For each blob, I count how many pixels of each garment sit within a few pixels of it, and give the blob to the garment with the most. Sleeves, lapels and hoods get two extra rules. If there’s a real outer layer in the photo (bigger than a few stray pixels), they go to it, since my arms are inside the jacket’s sleeves even where a sleeve only touches the shirt. And vests have no sleeves, so under a vest, the shirt keeps its own.'] },
      { type: 'code', label: 'src/vision/masks.ts', text: closetAttach },
      { type: 'compare', before: { src: 'images/engineering-notes/closet-scanner/sleeves-before.jpg', alt: 'the jacket colored orange, with both sleeves colored gray as their own label' }, after: { src: 'images/engineering-notes/closet-scanner/sleeves-after.jpg', alt: 'the whole jacket, sleeves included, colored orange' }, caption: 'Before, the sleeves are their own label (gray). After, they’re joined back to the jacket.' },
      { type: 'p', text: 'A part that touches nothing is dropped. This is plain code with no model involved, so it’s easy to test: I wrote tests for a jacket over a shirt (two pieces, sleeves on the jacket), a shirt alone (sleeves on the shirt) and a lonely pocket floating in space (dropped).' },
      { type: 'h', text: 'Step 8: Run it in the browser' },
      { type: 'p', text: ['Running a model takes several seconds of heavy computing, and doing that on the page itself would freeze it: buttons wouldn’t respond and animations would stop. So the scanner runs in a ', { text: 'Web Worker', strong: true }, ', a separate background thread the browser gives a page, which does the work and sends the results back when it’s done.'] },
      { type: 'p', text: ['Inside the worker, ', { text: 'transformers.js', strong: true }, ' (Hugging Face’s JavaScript library, which uses ONNX Runtime under the hood) loads the model. A ', { text: 'pipeline', strong: true }, ' bundles everything around the model: resizing the photo to 512×512, running the model, and turning its scores into one mask per label. Asking for ', c('dtype: \'q8\''), ' picks the quantized version from step 5:'] },
      { type: 'code', label: 'src/vision/worker.ts', text: closetPipeline },
      { type: 'p', text: [c('device: \'wasm\''), ' runs it with WebAssembly on the phone’s processor.'] },
      { type: 'p', text: 'My site serves the model itself instead of fetching it from Hugging Face. The files sit in a folder named after the pinned revision, so the browser’s cache (which remembers files by their address) can never hand back an old version after I update the model.' },
      { type: 'p', text: 'transformers.js also asks for optional files a model might have, like a tokenizer. Most static hosts answer a request for a file that doesn’t exist with the site’s home page and a “success” status, which the library would mistake for the real file. transformers.js lets you replace the function it uses to download files, so mine only fetches the exact model files I expect and answers anything else with “not found”:' },
      { type: 'code', label: 'src/vision/worker.ts', text: closetFetch },
      { type: 'h', text: 'Step 9: Host it, and follow the license' },
      { type: 'p', text: ['The converted model doesn’t exist anywhere else, so it needed a home my site could download it from when it builds. I published it as a ', { text: 'GitHub release', strong: true }, ' on the closet’s repo. A release is a tagged version of a repo that can have files attached, and those files can be large without bloating the repo itself.'] },
      { type: 'p', text: ['My build script also checks each downloaded file’s ', { text: 'SHA-256', strong: true }, ' hash against one saved in the code. A hash is a fingerprint: a short string computed from a file’s contents, where changing even one byte gives a completely different result. If a file ever changes, the build fails instead of quietly shipping a different model.'] },
      { type: 'p', text: ['Licensing took the most reading. The model is a fine-tune of NVIDIA’s SegFormer, and the NVIDIA SegFormer license allows ', { text: 'non-commercial use only, for research or evaluation.', strong: true }, ' (My original model was built on SegFormer too, so this wasn’t new; I just hadn’t looked closely.) The license also requires a full copy of it with every copy of the model, so the license text sits right next to the model in the release and on my site, and the README credits NVIDIA, the model’s author and Fashionpedia. My closet is a personal project and will stay non-commercial.'] },
      { type: 'h', text: 'Step 10: Rescan my old outfits' },
      { type: 'p', text: ['New outfits get the new scanner automatically, but my existing outfits were still scanned the old way. I added a temporary Rescan page: it scans an outfit’s photo again and matches each new piece to the pieces already on that outfit. For each one I can replace the old cutout, add it as a new piece (usually the jacket that used to be merged in), or skip it, and nothing changes until I save. Every line of it is marked ', c('TEMPORARY (rescan)'), ', so I can remove it cleanly once I’ve gone through my closet.'] },
      { type: 'h', text: 'The trade-offs' },
      { type: 'p', text: [{ text: 'Speed.', strong: true }, ' A scan used to take about 2 seconds, and now it takes 7 to 10. The new model has about 12 times as many parameters, and that’s the cost of seeing layers. I’m the only one who scans outfits, and I’d much rather wait a few seconds than fix every layered outfit by hand, so I kept it.'] },
      { type: 'p', text: [{ text: 'Download size.', strong: true }, ' The old model was about 15 MB and the new one is 91 MB. It only downloads the first time I add an outfit, never for visitors browsing my closet, and quantizing it cut the size in half.'] },
      { type: 'p', text: [{ text: 'Accuracy vs. size.', strong: true }, ' Quantizing rounds every weight, which could have hurt accuracy, so I only kept it after re-running my test photos and seeing the same results.'] },
      { type: 'p', text: [{ text: 'Using a pretrained model vs. training my own.', strong: true }, ' I planned to fine-tune a model on Fashionpedia plus my own labeled photos, which is days of labeling and training. Testing an existing model on my photos first showed that it already solved the problem, so I skipped the training. If it starts missing layers, fine-tuning on my own photos is the next step.'] },
      { type: 'p', text: [{ text: 'The license.', strong: true }, ' The best model I found comes with non-commercial terms. That fits a personal closet, and I made sure to follow the license’s rules for sharing it.'] },
      { type: 'h', text: 'What I learned' },
      { type: 'p', text: 'The biggest lesson for me: before reaching for clever code, check what your model was trained to see.' },
      { type: 'p', text: 'This was a fun way to learn more about transformers. The licensing honestly made me nervous, because I don’t need to get sued by the biggest company in the world over a model in a passion project. But it also reinforced my love of open source software and the deep culture of sharing knowledge in software that I admire so much. I’d tell anyone to poke around with models outside of LLMs sometimes. The mechanisms behind them are so cool!' },
    ],
  },
  {
    slug: 'text-to-post',
    title: 'How I post wine tasting notes by text message',
    date: '2026-11-03',
    summary: 'Step by step, with the code: texting a tasting note to my site, getting a preview back, and publishing it with a YES.',
    tags: ['Netlify', 'Twilio', 'GitHub API', 'security'],
    body: [
      {
        type: 'p',
        text: 'Whenever I have a good wine, I take a picture of the bottle so I can remember it later. I also save the corks, in a fun holder I thrifted that looks like a cute cartoon waiter!',
      },
      {
        type: 'image',
        src: 'images/engineering-notes/cork-waiter.jpg',
        alt: 'Me in heart-shaped glasses, smiling and holding my thrifted cork holder: a metal cartoon waiter with a bow tie, a round head and a body full of holes for corks.',
        caption: 'My thrifted cork holder, the cutest little cartoon waiter. He keeps all my corks!',
      },
      {
        type: 'p',
        text: 'But I ended up with a camera roll full of wine bottles and no idea what any of them actually tasted like, where I got them, or literally anything else about them. They got lost in my photo library, and I never looked back at them.',
      },
      {
        type: 'p',
        text: 'So I built a way to post tasting notes to my wine blog straight from my phone, while the wine is still in front of me! Now I text a note to a phone number, get a preview back, reply YES, and a few minutes later it’s live on the site. It’s such a fun little system, and it turned out to be a great excuse to think carefully about security, since anything that publishes to your website from a text message needs to be locked down.',
      },
      {
        type: 'p',
        text: 'Here’s how it works, step by step, with the code, in case you want to build something similar for your own site (a reading log, a plant journal, anything you’d like to update on the go!).',
      },

      { type: 'h', text: 'What you’ll need' },
      {
        type: 'list',
        items: [
          'A site built from files in a GitHub repo. Mine is a React site, and the tasting notes live in a JSON file that the site reads when it builds.',
          'Netlify, to host the site, rebuild it whenever the repo changes, and run a serverless function.',
          'A Twilio account and phone number, to receive the texts.',
        ],
      },
      { type: 'p', text: 'Here’s the whole flow:' },
      {
        type: 'list',
        items: [
          'I text a note to my Twilio number.',
          'Twilio sends it to a Netlify Function.',
          'The function checks the text is really from me, saves it, and texts back a preview.',
          'I reply YES with the code from the preview, and the function commits the note to GitHub.',
          'Netlify sees the commit and rebuilds the site, with the new post on it.',
        ],
      },

      { type: 'h', text: 'Step 1: Decide what a text looks like' },
      { type: 'p', text: 'Before writing any code, I decided on a format that’s easy to type on a phone. Only the first line is required:' },
      { type: 'code', label: 'A tasting note, by text', text: textFormat },
      { type: 'p', text: ['Everything else is an optional label. Texting ', c('wine help'), ' sends back the full list, so I never have to remember it!'] },
      {
        type: 'image',
        src: 'images/engineering-notes/wine-help-text.jpg',
        alt: 'A text conversation. I text “wine help”, and the reply lists the tasting note format: the required first line (wine name, grape and year), then optional labels for producer, region, where I bought it, style, price, rating, buy again, verdict, flavors, sweetness, body, acidity, tannin, what I paired it with, and notes.',
        caption: 'Texting “wine help” sends back every label I can use.',
      },
      {
        type: 'p',
        text: ['The parser reads the first line with a regular expression, then each ', c('label: value'), ' line after it. The important part is that it checks values instead of guessing. A rating of 11 gets a helpful error back, not a broken post:'],
      },
      { type: 'code', label: 'TypeScript', text: textParse },
      {
        type: 'p',
        text: ['My real parser also checks every label against a list, handles a multi-line ', c('notes:'), ' section, and limits how long a text can be, but this is the core of it.'],
      },

      { type: 'h', text: 'Step 2: Get a phone number, and register it' },
      { type: 'p', text: 'In Twilio, buy a number that can send and receive SMS. It costs about a dollar a month, plus around a cent per text.' },
      {
        type: 'p',
        text: [
          'The step that surprised me the most: in the US, carriers require you to register a number before it can send texts. A toll-free number needs ',
          { text: 'toll-free verification', em: true },
          ', and a local number needs ',
          { text: 'A2P 10DLC', em: true },
          ' registration. Both take a few days, so start this early! While you wait, a trial account can still text your own verified number.',
        ],
      },

      { type: 'h', text: 'Step 3: Write a function that receives texts' },
      {
        type: 'p',
        text: [
          'When your number gets a text, Twilio sends an HTTP POST to a URL you choose. It isn’t JSON: it’s a form (',
          c('application/x-www-form-urlencoded'),
          '), with the sender in ',
          c('From'),
          ' and the message in ',
          c('Body'),
          '. Your function answers with TwiML, a tiny bit of XML that tells Twilio what to text back.',
        ],
      },
      { type: 'p', text: 'Here’s the skeleton as a Netlify Function, which lives right next to the site and deploys with it:' },
      { type: 'code', label: 'netlify/functions/sms.ts', text: textFunction },
      { type: 'p', text: ['Escaping matters here, because a wine name with an ', c('&'), ' in it would otherwise break the XML.'] },

      { type: 'h', text: 'Step 4: Lock it down' },
      {
        type: 'p',
        text: 'This is the most important step! Anyone can find a URL and send it requests, so the function has to be sure every text really came from Twilio and from me.',
      },
      {
        type: 'p',
        text: [
          'First, check Twilio’s signature. Twilio signs every request with your account’s auth token. The signature is an HMAC-SHA1 of the webhook URL plus every form field (sorted by name, each name followed by its value), base64-encoded, sent in the ',
          c('X-Twilio-Signature'),
          ' header. The function recomputes it and compares the two:',
        ],
      },
      { type: 'code', label: 'TypeScript', text: textSignature },
      {
        type: 'p',
        text: [
          'One gotcha: sign with the exact URL you typed into Twilio, saved as a setting, not ',
          c('request.url'),
          '. Behind a host like Netlify, the URL your function sees can differ slightly, and then every real text fails the check.',
        ],
      },
      { type: 'p', text: 'Then, only accept your own number, add limits, and add a kill switch. Here’s the top of the handler with all of it in place:' },
      { type: 'code', label: 'netlify/functions/sms.ts', text: textHandler },
      {
        type: 'p',
        text: 'Notes are also stored as plain data and shown as plain text on the site, never as HTML, so nothing in a text can turn into code on the page.',
      },

      { type: 'h', text: 'Step 5: Preview before anything publishes' },
      {
        type: 'p',
        text: 'I didn’t want a typo to go straight to the site, so nothing publishes on the first text. The function saves the note for an hour and texts back a preview. Replying YES with the 4-digit code from the preview publishes it, and NO throws it away.',
      },
      {
        type: 'p',
        text: ['To hold the note between texts, I used Netlify Blobs, a small key-value store that comes with Netlify. It’s the same ', c('store'), ' from step 4:'],
      },
      { type: 'code', label: 'TypeScript', text: textPreview },
      { type: 'p', text: 'Three details I’m glad I thought about:' },
      {
        type: 'list',
        items: [
          'The preview only ever goes to my own number, so nobody else ever sees what’s waiting to post.',
          'The preview is deleted only after publishing works. If GitHub has a hiccup, the preview is still there, and I can just reply YES again.',
          'Each preview has a random 4-digit code, and only a YES with that code publishes. Faking a phone number is hard but not impossible, and someone who faked mine still wouldn’t see the code. Three wrong codes throw the preview away, so nobody can guess it by trying every number.',
        ],
      },
      {
        type: 'p',
        text: [
          c('slugFor'),
          ' builds the post’s link from the wine name and vintage, with the same rules the site uses, so the link in the reply is the one that will actually exist.',
        ],
      },

      { type: 'h', text: 'Step 6: Publish by committing to GitHub' },
      {
        type: 'p',
        text: [
          'When I reply YES, the function adds the note to the site’s tasting notes file with a commit, using GitHub’s contents API. Reading the file gives its contents (base64-encoded) and its ',
          c('sha'),
          '. Writing it back with that ',
          c('sha'),
          ' tells GitHub which version you started from:',
        ],
      },
      { type: 'code', label: 'TypeScript', text: textPublish },
      {
        type: 'p',
        text: [
          'For the token, make a ',
          { text: 'fine-grained personal access token', em: true },
          ' that can only touch this one repo, with Contents: read and write and nothing else, and give it an expiration date. That way, even in the worst case, the token can’t do anything beyond editing files in this repo.',
        ],
      },

      { type: 'h', text: 'Step 7: Let the site rebuild itself' },
      {
        type: 'p',
        text: 'Because the note is now in the repo, Netlify sees the commit and rebuilds the site, the same way it would if I had edited the file myself. On the site’s side, the build imports the JSON file, checks that each entry has the shape of a note, and quietly skips anything malformed, so one bad entry can never break the whole site:',
      },
      { type: 'code', label: 'TypeScript', text: textSiteReads },
      { type: 'p', text: 'From there, a texted note is just like one I wrote by hand: it gets its own page, its tasting card, and its spot on the wine rack!' },

      { type: 'h', text: 'Step 8: Connect everything' },
      { type: 'p', text: 'With the code deployed, the last pieces are settings.' },
      {
        type: 'p',
        text: ['In Twilio, open your number’s Messaging configuration. Under “A message comes in”, choose Webhook, enter ', c('https://your-site.com/api/sms'), ', and pick HTTP POST.'],
      },
      { type: 'p', text: 'In Netlify, go to Site configuration → Environment variables and add these:' },
      {
        type: 'list',
        items: [
          [c('TWILIO_AUTH_TOKEN'), ': from the Twilio console (mark it secret)'],
          [c('SMS_WEBHOOK_URL'), ': the webhook URL, exactly as you typed it in Twilio'],
          [c('SMS_ALLOWED_FROM'), ': your own number, like ', c('+1XXXXXXXXXX')],
          [c('GITHUB_TOKEN'), ': the fine-grained token (mark it secret)'],
          [c('GITHUB_REPO'), ': ', c('your-name/your-site')],
          [c('SMS_PUBLISHING'), ': ', c('on')],
        ],
      },
      { type: 'p', text: 'Then redeploy, so the function picks up the new settings.' },

      { type: 'h', text: 'Step 9: Test it' },
      { type: 'p', text: 'You can check the lock from your own laptop first. A request without Twilio’s signature should be turned away:' },
      { type: 'code', label: 'Terminal', text: textCurl },
      { type: 'p', text: 'Then I tested it from my phone, in order, from safest to real:' },
      {
        type: 'list',
        items: [
          ['Texting ', c('wine help'), ', which should send back the format.'],
          ['Sending a broken note, like ', c('wine: Just a name'), ', which should get a helpful error.'],
          'A full note, replying NO, which should be discarded.',
          'A real note, replying YES with its code.',
        ],
      },
      { type: 'p', text: ['The first time ', c('wine help'), ' texted me back, I was genuinely so excited!'] },

      { type: 'h', text: 'Why I love this' },
      {
        type: 'p',
        text: 'The best part is how little friction there is now. Instead of a bottle photo I’ll never look at again, I get a real tasting note while the details are still fresh: what it tasted like, where I got it, what I ate with it, and whether I’d buy it again. And because every post goes through a preview and a YES, I trust it completely!',
      },
      {
        type: 'p',
        text: 'It’s also a nice reminder that small personal projects are a great place to practice doing things carefully. Most of this project wasn’t the texting. It was making sure only the right texts can ever publish anything. (My cork waiter is still on duty, though. Some habits are too cute to give up!)',
      },
    ],
  },
]
