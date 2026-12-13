// import { omitPunctuation, omitWords, parseColon, numToTexts, genWPStrToArr } from './word-process.js'
import { monocharLangs, charToPin } from './universal-phonics.js'


// arrays for processing numbers (numerals to strings)
const digitsObj = {
    allDigits: [
        [
        'zero', 'one', 'two', 'three', 'four', 
        'five', 'six', 'seven', 'eight', 'nine'
        ],
        [
        'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 
        'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'
        ],
        [
        'zero', 'teen', 'twenty', 'thirty', 'forty', 
        'fifty', 'sixty', 'seventy', 'eighty', 'ninety'
        ]
    ],
    chunkMarkers: ['thousand', 'million', 'billion']
}

// array of words to omit from target language and user input

const wordsToOmit = [
    "ah", "ahh", "aha", "mm", "mmm", 
    "hm", "hmm", "mhm", "uh", "ah", 
    "huh", "eh", "sh", "shh"
]

// Data to fetch

export var engHomophones;

function loadHomophones(){
    fetch('../../data/homo_en.json')
    .then(res => {
        if (res.ok) {
            console.log("Fetched English homophones");
        } else {
            console.log("Couldn't fetch English homophones")
        }
        return res.json()
    })
    .then(data => {
        engHomophones = data;
        return data;
    })
    .catch(error => console.log(error))
}

loadHomophones();

// export function buildHomophoneDict(arrArr) {
//   const dict = {};
//   for (const group of arrArr) {
//     for (const word of group) {
//       // Everything in the group except the word itself
//       dict[word] = group.filter(other => other !== word);
//     }
//   }
//   return dict;
// }

// Functions

export function omitPunctuation(str) {
    const noPunct = str.replace(/[.。…—,，\/#!！$%\^&\*;；{}=_`~()[\]?？]/g,"").replace(/\s+/g, " ");
    return noPunct;
}
    
export function omitWords(arr){
    for (let n=0; n < arr.length; n++){
        if(wordsToOmit.includes(arr[n])){
            arr.splice(n, 1);
        }
    }
    
    return arr;
}

export function compareWords(targStr, utterStr, lang) {
    
    // TO DO: add contractions check

    if (
        targStr == utterStr
        || removeDash(targStr) == removeDash(utterStr)
    ) {
        return true
    } else {

        // Homophone test
        // these are language-specific
        if (monocharLangs.includes(lang)) {

            if (charToPin(targStr) == charToPin(utterStr)) {
                return true
            } else {
                return false
            }

        } else {

            if (engHomophones[targStr] && engHomophones[targStr].includes(utterStr)) {
                return true
            } else {
                return false
            }
        }
    }
}

export function linearCompArr(targArr, utterArr, lang, flexNum) {
    
    let wordMatches = 0

    for (let i = 0; i < utterArr.length; i++) {
            
        if (wordMatches < targArr.length) {

            // the first check is to see if the words match, either identically or as homophones
            if (compareWords(targArr[wordMatches], utterArr[i], lang)) {
                
                wordMatches++;

            // the second check is for compound words
            // for instance, "shoemaker", "shoe-maker", and "shoe maker"
            // should all be considered the same
            } else {

                let newTarCompound = removeDash(targArr[wordMatches]);
                let newUttCompound = removeDash(utterArr[i]);
                
                let tarCompoundArr = [newTarCompound];
                let uttCompoundArr = [newUttCompound];
                
                for (let j = 1; j <= flexNum; j++) {
                    if (targArr[wordMatches + j]) {
                        newTarCompound += targArr[wordMatches + j];
                        tarCompoundArr.push(newTarCompound);
                    }
                    
                    if (utterArr[i + j]) {
                        newUttCompound += utterArr[i + j];
                        uttCompoundArr.push(newUttCompound);
                    }                       

                    //console.log(tarCompoundArr, uttCompoundArr);
                }

                const testTarIdx = tarCompoundArr.indexOf(uttCompoundArr[0]);
                const testUttIdx = uttCompoundArr.indexOf(tarCompoundArr[0]);
                const uttMax = Math.floor((testUttIdx - 1) / flexNum);

                if (testTarIdx > -1 || uttMax > -1) {
                    const newIdx = Math.max(testTarIdx, uttMax);

                    for (let k = 0; k < newIdx + 1; k++) {
                        wordMatches++;
                    }
                }
            }
        }
    }

    return wordMatches
}

export function clusterCompArr(targetArrLocal, utterArrLocal) {

    // TO DO: detect homophones, contractions, and compounds
    let rawScore = 0
    
    let targetOccs = {}
    let utterOccs = {}

    let revisedUtter = []
    let clustersMap = []
    let scoreMap = []
    
    const arrIntersect = targetArrLocal.filter(value => utterArrLocal.includes(value));
    console.log(arrIntersect)

    for (const word of targetArrLocal) {
        targetOccs[word] = targetOccs[word] ? targetOccs[word] + 1 : 1;
    }
    //console.log(targetOccs)

    for (const word of utterArrLocal) {
        if (utterOccs[word]) {
            if (utterOccs[word] < targetOccs[word]){
                utterOccs[word] += 1
                revisedUtter.push(word)
            }
            
        } else {
            if (arrIntersect.includes(word)) {
                utterOccs[word] = 1
                revisedUtter.push(word)
            }
        }
    }
    // console.log(utterOccs, revisedUtter)

    // this code will need some revision but it works for now

    for (const word in targetArrLocal) {
        clustersMap.push(0)
    }

    for (let i = 0; i < targetArrLocal.length; i++) {
        let clusterCount = 1

        if (
                revisedUtter.indexOf(targetArrLocal[i]) >= 0
                && clustersMap[i] == 0
            ) 
        {
            clustersMap[i] = "x"
            const indexOffset = revisedUtter.indexOf(targetArrLocal[i]) - i

            for (let j = 1; i + j < targetArrLocal.length; j++) {
                if (targetArrLocal[i + j] == revisedUtter[indexOffset + i + j]) {
                    clusterCount += 1
                    clustersMap[i + j] = "x"
                }    
            }

            for (let k = 0; k < clustersMap.length; k++) {
                if (clustersMap[k] == "x") {
                    clustersMap[k] = clusterCount
                }
            }
            console.log(clustersMap)
        }
    }

    // construct final  

    // find maximum and minimum in clustersMap
    let maxCluster = Math.max(...clustersMap)
    let minCluster = Math.min(...clustersMap)
    console.log(maxCluster, minCluster)

    clustersMap.forEach(value => {
        let thisIncrement = maxCluster

        if (thisIncrement) {
            thisIncrement = value / maxCluster
        }
        
        rawScore += thisIncrement
        scoreMap.push(thisIncrement)
    })

    // for (let n = 0; n < clustersMap.length; n++) {
    //     if (clustersMap[n] > 0) {
    //         if (clustersMap[n] == maxCluster) {
    //                 //targDisplay.children[n].classList.add("full-point")
    //                 rawScore += 1.0
    //         } else {
    //                 //targDisplay.children[n].classList.add("half-point")
    //                 rawScore += 0.5
    //         }
    //     }
    // }

    const percent = Math.round(100 * rawScore / targetArrLocal.length, 1)

    console.log(scoreMap, rawScore)
    return [scoreMap, rawScore]
}

export function parseColon(str) {
    // this function parses use of : in strings
    // if the : is in a timestamp, it stays
    // if the : is not in a timestamp, it's omitted
  
    const colonIndex = str.indexOf(":")

    if (
        colonIndex >= 0 &&
        (isNaN(str.substring(colonIndex - 1, colonIndex)) ||
        isNaN(str.substring(colonIndex + 1, colonIndex + 2)) ||
        colonIndex - 1 < 0 ||
        colonIndex + 1 >= str.length)
    ) {
        str = str.replace(/[:]/g,"")
    }

    return str
}

export function numToTexts(int, andBool) {
    // convert to string, so the argument 
    // can be a string or integer

    // the incoming argument must have no punctuation
    int = String(int)
    let chunksArr = []
    let newTextsArr = []
    
    const numeralLen = int.length
    const numOfChunks = Math.ceil(numeralLen / 3)
    const frontChunk = numeralLen % 3

    // chunk it
    for (let i = 0; i < numOfChunks; i++) {
        let thisChunk

        if (i == 0) {
            thisChunk = int.substring(0, frontChunk)
        } else {
            thisChunk = int.substring(
                frontChunk + ((i - 1) * 3), 
                frontChunk + 3 + ((i - 1) * 3)
            )
        }

        chunksArr.push(thisChunk)
    }

    // loop through the chunks
    for (let n = 0; n < numOfChunks; n++) {
        
        const chunkSplit = chunksArr[n].split('')
        const isAllZero = chunkSplit.every(item => item == 0)

        if (!isAllZero) {
            const bigOrd = numOfChunks - n
            const thisChunkLength = chunkSplit.length
            let chunkText = []
  
            for (let m = 0; m < chunkSplit.length; m++) {
                const smallOrd = thisChunkLength - m
              
                if (chunkSplit[m] > 0) {
                    if (smallOrd == 1 || smallOrd == 3 ) {

                        if (smallOrd == 1 && !(chunkSplit[m-1] == 1)) {
                            chunkText.push(digitsObj.allDigits[0][chunkSplit[m]])
                        }
                      
                        if (smallOrd == 3) {
                            chunkText.push(digitsObj.allDigits[0][chunkSplit[m]])  
                            chunkText.push('hundred')
                        }
                    } else {
                        if (chunkSplit[m] == 1) {
                            chunkText.push(digitsObj.allDigits[1][chunkSplit[m+1]])
                        } else {
                            chunkText.push(digitsObj.allDigits[2][chunkSplit[m]])
                        }
                    }
                }
            }
  
            newTextsArr = newTextsArr.concat(chunkText)
            if (bigOrd > 1) {
                newTextsArr.push(digitsObj.chunkMarkers[bigOrd - 2])
                if (andBool) {
                    newTextsArr.push('and')
                }
            }
        }
    }
    return newTextsArr;
}

export function genWPStrToArr(str, lang) {
    
    str = str.toLowerCase()
    
    str = omitPunctuation(str)

    let newArr
    
    if (monocharLangs.includes(lang)) {
        newArr = str.split('')
    } else {
        newArr = str.split(' ')
    }

    newArr = omitWords(newArr)

    let n = 0

    newArr.forEach(word => {

        //add a function to account for $, degrees, %, #

        if (!isNaN(word)) {
            newArr.splice(n, 1, ...numToTexts(word))
        }
        
        n++
    })

    return newArr
}

export function queueToArr(arr, lang) {
    
    let newArr = []

    arr.forEach(sentence => {
        newArr.push(genWPStrToArr(sentence, lang))
    })

    return newArr
}

export function removeDash(str) {
    return str.replace(/['-]/g,"");
}

export function checkArrOverlap(targArr, utterArr) {
    let matches = 0
    // let compIdx = 0
    
    for (let i = 0; i < targArr.length; i++) {
        for (let j = matches; j < utterArr.length; j++) {
            if (targArr[i] == utterArr[j]) {
                // compIdx++
                matches++
            }
        }
    }

    if (matches == targArr.length) {
        return true
    } else {
        return false
    }
}





// Claude-generated code

/**
 * utteranceMatcher.js
 *
 * Pipeline:  normalize -> expand target variants (#2) -> align using a
 *            pluggable match predicate (#3) -> score -> rich result (#7)
 * Config is layered: defaults -> fetched dictionary files -> text profile ->
 * per-call overrides (#6), with per-word overrides inside any layer.
 * Default dictionaries are JSON files fetched automatically (see
 * dictionarySources), so a page only needs: import { createComparer }.
 *
 * "Equivalence" (what counts as the same) lives in variants + matchers.
 * "Alignment" (how matches are arranged) lives in alignInOrder / placeOutOfOrder.
 * "Scoring policy" (how much penalties matter) lives in buildResult.
 */

/* ------------------------------------------------------------------ */
/* Matchers (#3): (targetToken, utteranceToken, ctx) => label | false  */
/* ------------------------------------------------------------------ */

export const exactMatcher = (a, b) => (a === b ? "exact" : false);

/** Optional fallback tier. Length guard keeps "cat"/"hat" from matching. */
export function makeFuzzyMatcher({ maxDistance = 1, minLength = 5 } = {}) {
  return (a, b) =>
    a.length >= minLength &&
    b.length >= minLength &&
    levenshtein(a, b) <= maxDistance
      ? "fuzzy"
      : false;
}

function levenshtein(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

/* ------------------------------------------------------------------ */
/* Config (#6)                                                         */
/* ------------------------------------------------------------------ */

// Resolved against THIS script's location (not the page's), so the defaults
// work no matter which page imports the module.
const defaultSource = (file) => new URL(`../data/${file}`, import.meta.url).href;

export const DEFAULT_CONFIG = {
  // Dictionary files fetched by createComparer(). Set a key to null to skip it,
  // or point it elsewhere (a profile can add e.g. mercy: "./hungry-mungry.json").
  dictionarySources: {
    contractions: defaultSource("contr_en.json"),
    homophones: defaultSource("homo_en.json"),
    mercy: null,
  },
  fetchOptions: {},           // passed to fetch(), e.g. { cache: "no-cache" } while editing
  dictionaryErrors: "throw",  // "throw" | "warn" (warn = continue without that dictionary)

  // Which equivalence sources are active. Can be overridden per word.
  equivalence: {
    contractions: true,
    compounds: true,
    homophones: true,
    mercy: true,
  },

  // Injectable data, not code. Defaults live in external JSON files; see
  // loadDictionaries.js. Keys/values are matched case-insensitively.
  dictionaries: {
    contractions: {}, // contraction -> expansion(s), e.g. "it's": [["it","is"],["it","has"]]
    homophones: [],   // groups of sound-alikes. Merged additively across layers.
    mercy: {},        // target word -> utterance words/phrases accepted in its place
  },

  // Per-word overrides, keyed by lowercase target word, e.g.
  //   mungry: { mercy: ["hungry"] }
  //   read:   { equivalence: { homophones: false } }
  wordOverrides: {},

  // Predicate tiers, tried in order for each token pair.
  matchers: [exactMatcher],

  // How in-order alignment chooses between equally good bindings of repeated words.
  alignment: {
    // Among equally good alignments, prefer contiguous runs. Fixes a lone
    // "ate a slice of pork" binding to the FIRST "ate a ... of" in the target.
    contiguityBonus: true,
    // Only used when compare() is given { prior }, a previous result (or score
    // array). Words already complete in it are "retreads" if matched again:
    //   "avoid"   - heavily deprioritized, so speech binds to incomplete instances
    //   "exclude" - never matched again; kept as complete
    //   "allow"   - treated like any other word
    retread: "avoid",
    retreadWeight: 0.05,  // "avoid": value of a retread match relative to 1
    completeAt: 1,        // prior score at/above which a word counts as complete
  },

  // matchListSent(): vocabulary list + sentence-frame scoring.
  listSentence: {
    perWord: 100,          // points per vocabulary word uttered
    maxMultiplier: 2,      // sentence multiplier ranges from 1 up to this
    blankPattern: "_+",    // regex source marking a blank in the sentence string
    // Blend of sentence signals feeding the multiplier (normalized by their sum).
    // Default: only blank placement counts. e.g. { text: 1, context: 1 } also
    // rewards saying the fixed words of the sentence.
    weights: { text: 0, context: 1 },
    partialBlankCredit: true, // false: a blank scores only when fully correct (1 or 0)
    // A blank only counts as "placed in context" if the fixed words next to it
    // were actually said: its score is scaled by their scores (so saying just
    // the vocabulary, without the sentence, earns no multiplier).
    requireFrame: true,
  },

  outOfOrder: {
    mode: "flat",     // "none" | "flat" | "proportional"
    flatValue: 0.5,   // used by "flat"
    max: 0.9,         // "proportional": credit at zero displacement
    min: 0.25,        // "proportional": floor credit
  },

  // Affects ONLY the accuracy score, never the per-word completion data.
  accuracy: {
    outOfOrderCredit: 0.5,  // fraction of a word an out-of-order word is worth (1 = no penalty)
    extraneousWeight: 0.5,  // each extraneous word adds this much to the denominator (0 = no penalty)
  },
};

const isPlainObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

function merge(base, extra) {
  const out = { ...base };
  for (const [k, v] of Object.entries(extra ?? {})) {
    out[k] = isPlainObject(v) && isPlainObject(base[k]) ? merge(base[k], v) : v;
  }
  return out;
}

/** defaults -> ...layers (e.g. text profile, per-call overrides). */
export function resolveConfig(...layers) {
    return layers.reduce((cfg, layer) => {
        const merged = merge(cfg, layer);
        // Homophone groups add up instead of replacing each other.
        merged.dictionaries = {
            ...merged.dictionaries,
            homophones: [
                ...cfg.dictionaries.homophones,
                ...(layer?.dictionaries?.homophones ?? []),
            ],
        };
        return merged;
    }, DEFAULT_CONFIG);
}

/* ------------------------------------------------------------------ */
/* Normalization                                                       */
/* ------------------------------------------------------------------ */

function normalizeWord(w) {
  return String(w)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}'\-\s]/gu, "")
    .trim()
    .replace(/^['-]+|['-]+$/g, "");
}

/** Utterance: lowercase, strip punctuation, split on whitespace AND dashes. */
function normalizeUtterance(words) {
  return words
    .flatMap((w) =>
      String(w)
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .split(/[\s\-\u2013\u2014]+/)
    )
    .map(normalizeWord)
    .filter(Boolean);
}

const asExpansions = (e) => (Array.isArray(e[0]) ? e : [e]);

/* ------------------------------------------------------------------ */
/* Lookups built once per config                                       */
/* ------------------------------------------------------------------ */

function buildLookups(config) {
  const { contractions, homophones, mercy } = config.dictionaries;

  const forward = {}; // "i'm" -> [["i","am"]]
  const reverse = {}; // "i am" -> ["i'm"]
  for (const [c, exp] of Object.entries(contractions)) {
    const key = normalizeWord(c);
    const list = asExpansions(exp).map((t) => t.map(normalizeWord));
    forward[key] = list;
    for (const e of list) (reverse[e.join(" ")] ??= []).push(key);
  }

  const homophoneOf = {}; // word -> Set of sound-alikes
  for (const group of homophones) {
    const g = group.map(normalizeWord);
    for (const w of g) {
      const set = (homophoneOf[w] ??= new Set());
      for (const x of g) if (x !== w) set.add(x);
    }
  }

  const mercyOf = {};
  for (const [k, list] of Object.entries(mercy)) {
    mercyOf[normalizeWord(k)] = list.map(normalizeWord);
  }

  const overrides = {};
  for (const [k, v] of Object.entries(config.wordOverrides ?? {})) {
    overrides[normalizeWord(k)] = v;
  }

  return { forward, reverse, homophoneOf, mercyOf, overrides };
}

/* ------------------------------------------------------------------ */
/* #2: Target-side variant expansion                                   */
/* A variant = { tokens, span, type }                                  */
/*   tokens: utterance tokens that satisfy it                          */
/*   span:   how many TARGET words it covers (2 for "i","am" -> "i'm") */
/* ------------------------------------------------------------------ */

function variantsFor(i, words, config, L) {
  const out = [];
  const seen = new Set();
  const add = (tokens, span, type) => {
    const key = `${tokens.join(" ")}|${span}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ tokens, span, type });
    }
  };

  const w = words[i];
  const override = L.overrides[w] ?? {};
  const eq = { ...config.equivalence, ...(override.equivalence ?? {}) };

  // Every acceptable single-word form: itself, sound-alikes, mercy words.
  const forms = [{ form: w, type: "exact" }];
  if (eq.homophones)
    for (const h of L.homophoneOf[w] ?? []) forms.push({ form: h, type: "homophone" });
  if (eq.mercy)
    for (const m of [...(L.mercyOf[w] ?? []), ...(override.mercy ?? []).map(normalizeWord)])
      forms.push({ form: m, type: "mercy" });

  for (const { form, type } of forms) {
    // The utterance is dash-split, so a hyphenated form must be split too.
    add(form.split(/[\s-]+/).filter(Boolean), 1, type);
    if (eq.compounds && /[\s-]/.test(form)) add([form.replace(/[\s-]+/g, "")], 1, "compound");
    if (eq.contractions)
      for (const exp of L.forward[form] ?? []) add(exp, 1, "contraction");
  }

  // Multi-word spans: ["i","am"] <-> "i'm", ["every","body"] <-> "everybody".
  for (let len = 2; len <= 3 && i + len <= words.length; len++) {
    const slice = words.slice(i, i + len);
    if (eq.contractions)
      for (const c of L.reverse[slice.join(" ")] ?? []) add([c], len, "contraction");
    if (eq.compounds && len === 2)
      add([slice.join("").replace(/-/g, "")], 2, "compound");
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* #3: Pluggable predicate over spans                                  */
/* ------------------------------------------------------------------ */

/** Returns a label ("exact", "fuzzy", ...) if the span matches at utt[j], else null. */
function matchSpan(tokens, utt, j, matchers, ctx) {
  if (j + tokens.length > utt.length) return null;
  let label = "exact";
  for (let k = 0; k < tokens.length; k++) {
    let hit = false;
    for (const matcher of matchers) {
      const r = matcher(tokens[k], utt[j + k], ctx);
      if (r) {
        hit = r === true ? matcher.name || "custom" : r;
        break;
      }
    }
    if (!hit) return null;
    if (hit !== "exact") label = hit;
  }
  return label;
}

/* ------------------------------------------------------------------ */
/* Alignment                                                           */
/* ------------------------------------------------------------------ */

/**
 * Pass 1: LCS-style DP over (target word, utterance token). Objective, in order:
 *   1. Maximize matched target words. Words already complete in a prior call
 *      are worth far less ("retreads"), so with repeated words, speech binds to
 *      INCOMPLETE instances instead of re-crediting finished ones.
 *   2. Among equal totals, prefer contiguous runs: a tiny bonus for each match
 *      that directly follows another in both target and utterance. The bonus
 *      is scaled so all of them together can never outweigh one real match.
 * A match step can consume several tokens on either side (contractions/compounds).
 */
function alignInOrder(variants, utt, matchers, ctx, { weights, blocked, adj }) {
  const n = variants.length;
  const m = utt.length;
  const grid = (fill) =>
    Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(fill));
  const best = grid(0);              // best total from (i, j), any first step
  const matchBest = grid(-Infinity); // best total from (i, j) if first step is a match
  const matchChoice = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  const choice = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  const EPS = 1e-9;

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      // Best way to start with a match here.
      let mv = -Infinity;
      let mc = null;
      for (const v of variants[i]) {
        if (blocked && blocked.slice(i, i + v.span).some(Boolean)) continue;
        const label = matchSpan(v.tokens, utt, j, matchers, ctx);
        if (!label) continue;
        const ni = i + v.span;
        const nj = j + v.tokens.length;
        let next = best[ni][nj];
        let force = false; // true = next step must also be a match (earns the bonus)
        if (matchBest[ni][nj] + adj > next + EPS) {
          next = matchBest[ni][nj] + adj;
          force = true;
        }
        let w = 0;
        for (let k = 0; k < v.span; k++) w += weights[i + k];
        if (w + next > mv + EPS) {
          mv = w + next;
          mc = { variant: v, label, force };
        }
      }
      matchBest[i][j] = mv;
      matchChoice[i][j] = mc;

      // Overall best: skip target word, skip utterance token, or match.
      let bv = best[i + 1][j];
      let bc = null; // null = skip target word
      if (j < m && best[i][j + 1] > bv + EPS) {
        bv = best[i][j + 1];
        bc = "skipUtt";
      }
      if (mc && mv >= bv - EPS) {
        bv = mv;
        bc = "match";
      }
      best[i][j] = bv;
      choice[i][j] = bc;
    }
  }

  // Backtrack.
  const placements = new Array(n).fill(null);
  const used = new Array(m).fill(false);
  let i = 0;
  let j = 0;
  let must = false;
  while (i < n) {
    const kind = must ? "match" : choice[i][j];
    if (kind === null) i++;
    else if (kind === "skipUtt") j++;
    else {
      const { variant, label, force } = matchChoice[i][j];
      for (let k = 0; k < variant.span; k++) {
        placements[i + k] = {
          label: label === "exact" ? variant.type : label,
          start: j,
          len: variant.tokens.length,
          inOrder: true,
        };
      }
      for (let k = 0; k < variant.tokens.length; k++) used[j + k] = true;
      i += variant.span;
      j += variant.tokens.length;
      must = force;
    }
  }
  return { placements, used };
}

function outOfOrderCredit(displacement, n, m, cfg) {
  if (cfg.mode === "flat") return cfg.flatValue;
  const scale = Math.max(n, m, 1);
  return Math.max(cfg.min, cfg.max * (1 - displacement / scale));
}

/** Pass 2: leftover target words look for leftover utterance tokens anywhere. */
function placeOutOfOrder(variants, utt, placements, used, config, ctx, skip) {
  const { mode } = config.outOfOrder;
  if (mode === "none") return;
  const n = variants.length;

  for (let i = 0; i < n; i++) {
    if (placements[i] || skip?.[i]) continue; // placed, or already complete from a prior call
    let found = null;

    for (const v of variants[i]) {
      if (v.span > 1 && placements.slice(i, i + v.span).some(Boolean)) continue;
      if (skip && skip.slice(i, i + v.span).some(Boolean)) continue;
      for (let j = 0; j + v.tokens.length <= utt.length; j++) {
        if (used.slice(j, j + v.tokens.length).some(Boolean)) continue;
        const label = matchSpan(v.tokens, utt, j, config.matchers, ctx);
        if (!label) continue;
        const displacement = Math.abs(j - i);
        if (!found || displacement < found.displacement) {
          found = { v, label, j, displacement };
        }
      }
    }

    if (found) {
      const { v, label, j, displacement } = found;
      const score = outOfOrderCredit(displacement, n, utt.length, config.outOfOrder);
      for (let k = 0; k < v.span; k++) {
        placements[i + k] = {
          label: label === "exact" ? v.type : label,
          start: j,
          len: v.tokens.length,
          inOrder: false,
          score,
        };
      }
      for (let k = 0; k < v.tokens.length; k++) used[j + k] = true;
    }
  }
}

/* ------------------------------------------------------------------ */
/* #7: Rich result + scoring policy                                    */
/* ------------------------------------------------------------------ */

function buildResult(targetWords, utt, placements, used, config, prior) {
  const words = targetWords.map((word, index) => {
    const p = placements[index];
    if (!p) {
      return { word, index, score: 0, matchType: null, matchedAs: null, inOrder: null, utteranceIndex: null };
    }
    return {
      word,
      index,
      score: p.inOrder ? 1 : p.score,
      matchType: p.label,
      matchedAs: utt.slice(p.start, p.start + p.len).join(" "),
      inOrder: p.inOrder,
      utteranceIndex: p.start,
    };
  });

  // Progress carried over from a prior call is never lost.
  if (prior) {
    const { completeAt } = config.alignment;
    words.forEach((w, i) => {
      if (prior[i] > w.score + 1e-12) {
        Object.assign(w, {
          score: prior[i],
          matchType: "carried",
          matchedAs: null,
          inOrder: prior[i] >= completeAt,
          utteranceIndex: null,
          carried: true,
        });
      }
    });
  }

  const extraneous = utt
    .map((token, index) => ({ token, index }))
    .filter(({ index }) => !used[index]);

  const n = words.length;
  const completion = n ? words.reduce((s, w) => s + w.score, 0) / n : 0;

  // Accuracy is where the penalties live.
  const { outOfOrderCredit: ooo, extraneousWeight } = config.accuracy;
  const credit = words.reduce(
    (s, w) => s + (w.inOrder === true ? 1 : w.inOrder === false ? ooo : 0),
    0
  );
  const accuracy = n ? Math.min(1, credit / (n + extraneous.length * extraneousWeight)) : 0;

  return { words, extraneous, completion, accuracy };
}

/** Accepts a previous result or a plain score array; returns scores or null. */
function readPrior(prior, n) {
  if (!prior) return null;
  const scores = Array.isArray(prior) ? prior : prior.words?.map((w) => w.score);
  if (!scores || scores.length !== n) {
    throw new Error("prior must be a previous result (or score array) for the same target");
  }
  return scores;
}

/** Backward-compatible [1, 1, 0.5] array. */
export const toScoreArray = (result) => result.words.map((w) => w.score);

/* ------------------------------------------------------------------ */
/* Vocabulary list + sentence frame matching                           */
/* ------------------------------------------------------------------ */

const MAX_PHRASE_VARIANTS = 64;
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round4 = (x) => Math.round(x * 1e4) / 1e4;

/**
 * Acceptable utterance forms of a vocab entry (a word, hyphenated compound or
 * short phrase). Each variant = { tokens, type }. Unlike variantsFor (one target
 * word), this applies homophones/contractions per TOKEN inside a phrase, so
 * "two eyes" accepts "too eyes".
 */
function phraseVariants(entry, config, L) {
  const tokens = normalizeUtterance([entry]);
  if (!tokens.length) return [];
  const key = normalizeWord(entry);
  const override = L.overrides[key] ?? {};
  const eq = { ...config.equivalence, ...(override.equivalence ?? {}) };

  const out = [];
  const seen = new Set();
  const add = (toks, type) => {
    const k = toks.join(" ");
    if (toks.length && !seen.has(k)) {
      seen.add(k);
      out.push({ tokens: toks, type });
    }
  };

  // Per-token alternatives (each alternative is a token sequence), cross-multiplied.
  const alternatives = tokens.map((t) => {
    const alts = [[t]];
    if (eq.homophones)
      for (const h of L.homophoneOf[t] ?? []) alts.push(h.split(/[\s-]+/).filter(Boolean));
    if (eq.contractions) for (const e of L.forward[t] ?? []) alts.push(e);
    return alts;
  });
  let combos = [[]];
  for (const alts of alternatives) {
    const next = [];
    for (const c of combos) {
      for (const a of alts) {
        if (next.length < MAX_PHRASE_VARIANTS) next.push([...c, ...a]);
      }
    }
    combos = next;
  }
  combos.forEach((c, i) => add(c, i === 0 ? "exact" : "variant"));

  // "a mouth" <-> "amouth"
  if (eq.compounds && tokens.length > 1) add([tokens.join("")], "compound");

  // ["i","am"] inside a phrase <-> "i'm"
  if (eq.contractions) {
    const merged = [];
    let changed = false;
    for (let p = 0; p < tokens.length; ) {
      let hit = null;
      for (let len = 3; len >= 2 && !hit; len--) {
        if (p + len <= tokens.length) {
          const c = L.reverse[tokens.slice(p, p + len).join(" ")];
          if (c) hit = { word: c[0], len };
        }
      }
      if (hit) {
        merged.push(hit.word);
        p += hit.len;
        changed = true;
      } else merged.push(tokens[p++]);
    }
    if (changed) add(merged, "contraction");
  }

  if (eq.mercy) {
    for (const m of [...(L.mercyOf[key] ?? []), ...(override.mercy ?? [])])
      add(normalizeUtterance([m]), "mercy");
  }
  return out;
}

function makeListSentMatcher({ config, L, ctx, compare }) {
  const cfg = config.listSentence;

  /**
   * matchListSent(vocab, utterance, sentence?, limit?)
   *   vocab:     array of unique words/compounds/phrases
   *   utterance: string (or array of strings) from SpeechRecognition
   *   sentence:  { sent: "He made _ out of _.", blanks: [[...], [...]] }
   *              blanks may be one flat array (same candidates for every blank)
   *   limit:     max vocabulary words credited, taken chronologically
   */
  return function matchListSent(vocab, utterance, sentence = null, limit = null) {
    if (!Array.isArray(vocab)) throw new TypeError("vocab must be an array of strings");
    const utterArr = Array.isArray(utterance) ? utterance : [String(utterance ?? "")];
    const utt = normalizeUtterance(utterArr);
    const entries = vocab
      .map((entry) => ({
        entry,
        tokens: normalizeUtterance([entry]),
        variants: phraseVariants(entry, config, L),
      }))
      .filter((e) => e.variants.length);

    const findSpan = (variants, from, to) => {
      for (let j = from; j < to; j++) {
        for (const v of variants) {
          if (j + v.tokens.length <= to && matchSpan(v.tokens, utt, j, config.matchers, ctx)) {
            return { start: j, len: v.tokens.length };
          }
        }
      }
      return null;
    };

    /* 1. Vocabulary words, scanned chronologically. Each entry counts once;
          at each position the longest matching entry wins. */
    const found = [];
    const usedEntries = new Set();
    for (let j = 0; j < utt.length; ) {
      let best = null;
      for (const e of entries) {
        if (usedEntries.has(e.entry)) continue;
        for (const v of e.variants) {
          const label = matchSpan(v.tokens, utt, j, config.matchers, ctx);
          if (label && (!best || v.tokens.length > best.len)) {
            best = { word: e.entry, start: j, len: v.tokens.length, matchType: label === "exact" ? v.type : label };
          }
        }
      }
      if (best) {
        found.push(best);
        usedEntries.add(best.word);
        j += best.len;
      } else j++;
    }

    const cap = limit == null ? Infinity : Math.max(0, Math.floor(Number(limit)));
    const counted = found.slice(0, cap);
    const countedWords = new Set(counted.map((f) => f.word));
    const baseScore = counted.length * cfg.perWord;

    const matches = found.map((f, order) => ({
      word: f.word,
      matchedAs: utt.slice(f.start, f.start + f.len).join(" "),
      matchType: f.matchType,
      start: f.start,
      end: f.start + f.len,
      counted: order < cap,
      points: order < cap ? cfg.perWord : 0,
    }));

    const result = {
      uttered: counted.map((f) => f.word),
      sent: null,
      base_score: baseScore,
      sent_mult: 1,
      final_score: baseScore,
      // Everything below is additive detail; consumers can ignore it.
      details: {
        schema: 1,
        matches,
        limit: { value: limit ?? null, reached: found.length > cap },
        sentence: null,
      },
    };
    if (!sentence?.sent) return result;

    /* 2. Sentence frame: locate the fixed words, then judge each blank by
          what was said in the gap between its neighboring fixed words. */
    const segments = String(sentence.sent).split(new RegExp(cfg.blankPattern, "g"));
    const blankCount = segments.length - 1;
    const frameWords = [];
    const before = []; // before[b] = number of fixed words preceding blank b
    segments.forEach((seg, si) => {
      for (const w of seg.split(/\s+/)) if (normalizeWord(w)) frameWords.push(w);
      if (si < blankCount) before.push(frameWords.length);
    });

    const raw = Array.isArray(sentence.blanks) ? sentence.blanks : [];
    const nested = raw.some(Array.isArray);
    const candidatesFor = (b) => {
      const list = nested ? raw[b] ?? [] : raw; // flat array = same list for every blank
      return (Array.isArray(list) ? list : [list]).map(String);
    };

    const frame = frameWords.length ? compare(frameWords, utterArr) : null;
    const text = frame ? frame.completion : 1;
    const anchors = frame
      ? frame.words.map((w) =>
          w.inOrder === true
            ? { start: w.utteranceIndex, end: w.utteranceIndex + w.matchedAs.split(" ").length }
            : null
        )
      : [];

    // A candidate splits into "units": vocab entries where possible (so
    // "stinky cheese" = ["stinky", "cheese"]), otherwise single tokens.
    const byLength = [...entries].sort((a, b) => b.tokens.length - a.tokens.length);
    const unitCache = new Map();
    const unitsOf = (candidate) => {
      if (!unitCache.has(candidate)) {
        const toks = normalizeUtterance([candidate]);
        const units = [];
        for (let p = 0; p < toks.length; ) {
          const hit = byLength.find(
            (e) => p + e.tokens.length <= toks.length && e.tokens.every((t, k) => toks[p + k] === t)
          );
          if (hit) {
            units.push({ vocab: hit.entry, variants: hit.variants });
            p += hit.tokens.length;
          } else {
            units.push({ vocab: null, variants: phraseVariants(toks[p], config, L) });
            p++;
          }
        }
        unitCache.set(candidate, units);
      }
      return unitCache.get(candidate);
    };

    const gapCursor = new Map(); // consecutive blanks share a gap; later ones start after earlier ones
    const blanks = [];
    for (let b = 0; b < blankCount; b++) {
      let lo = 0;
      let hi = utt.length;
      for (let k = before[b] - 1; k >= 0; k--) if (anchors[k]) { lo = anchors[k].end; break; }
      for (let k = before[b]; k < anchors.length; k++) if (anchors[k]) { hi = anchors[k].start; break; }
      lo = Math.max(lo, gapCursor.get(before[b]) ?? 0);

      const candidates = candidatesFor(b);
      let best = { score: 0, candidate: null, matched: 0, total: 0, end: lo };
      for (const candidate of candidates) {
        const units = unitsOf(candidate);
        let p = lo;
        let matched = 0;
        for (const u of units) {
          if (u.vocab && !countedWords.has(u.vocab)) continue; // not credited (absent or over the limit)
          const hit = findSpan(u.variants, p, hi);
          if (hit) {
            matched++;
            p = hit.start + hit.len;
          }
        }
        const fraction = units.length ? matched / units.length : 0;
        if (fraction > best.score) best = { score: fraction, candidate, matched, total: units.length, end: p };
      }
      if (!cfg.partialBlankCredit && best.score < 1) best.score = 0;
      if (best.candidate) gapCursor.set(before[b], best.end);

      // How well were the fixed words on either side of this blank said?
      const sideScores = [before[b] - 1, before[b]]
        .filter((k) => frame && k >= 0 && k < frame.words.length)
        .map((k) => frame.words[k].score);
      const anchor = cfg.requireFrame && sideScores.length ? mean(sideScores) : 1;

      blanks.push({
        index: b,
        score: round4(best.score * anchor),
        fill: best.score,   // how completely the blank itself was filled
        anchor,             // how well its neighboring sentence words were said
        bestCandidate: best.candidate,
        units: { matched: best.matched, total: best.total },
        heard: utt.slice(lo, Math.max(lo, hi)).join(" "),
        expected: candidates,
      });
    }

    const context = blanks.map((x) => x.score);
    const contextMean = blankCount ? mean(context) : text;
    const wsum = cfg.weights.text + cfg.weights.context;
    const factor = wsum ? (cfg.weights.text * text + cfg.weights.context * contextMean) / wsum : 0;
    const sentMult = round4(1 + (cfg.maxMultiplier - 1) * factor);

    result.sent = { text: round4(text), context };
    result.sent_mult = sentMult;
    result.final_score = Math.round(baseScore * sentMult);
    result.details.sentence = {
      frame: frame ? frame.words.map(({ word, score, matchType }) => ({ word, score, matchType })) : [],
      blanks,
      factor: round4(factor),
    };
    return result;
  };
}

/* ------------------------------------------------------------------ */
/* Dictionary loading                                                  */
/* ------------------------------------------------------------------ */

const dictionaryCache = new Map(); // url -> Promise<json>, shared by all comparers

/** Forget fetched files (e.g. after editing a JSON file at runtime). */
export const clearDictionaryCache = () => dictionaryCache.clear();

async function getJSON(url, fetchOptions) {
    if (!dictionaryCache.has(url)) {
        const request = (async () => {

            const res = await fetch(url, fetchOptions);

            if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);

            try {
                return await res.json();
            } catch (err) {
                throw new Error(`Invalid JSON in ${url}: ${err.message}`);
            }
        })();

        dictionaryCache.set(url, request);
        request.catch(() => dictionaryCache.delete(url)); // don't cache failures
    }
    return dictionaryCache.get(url);
}

/** Cheap shape checks so a typo in a JSON file fails loudly, not silently. */
const dictionaryValidators = {
    contractions: (d) =>
        isPlainObject(d) && Object.values(d).every((e) => Array.isArray(e) && e.length > 0),
    homophones: (d) =>
        Array.isArray(d) && d.every((g) => Array.isArray(g) && g.length > 1),
    mercy: (d) => isPlainObject(d) && Object.values(d).every(Array.isArray),
};

/** Fetches every non-null entry of config.dictionarySources into a config layer. */
async function loadDictionaries(config) {
    const { dictionarySources, fetchOptions, dictionaryErrors } = config;
    const dictionaries = {};

    await Promise.all(
        Object.entries(dictionarySources ?? {})
            .filter(([, url]) => url)
            .map(async ([kind, url]) => {
            try {
                if (!dictionaryValidators[kind]) throw new Error(`Unknown dictionary type: ${kind}`);
                const data = await getJSON(url, fetchOptions);

                if (!dictionaryValidators[kind](data)) {
                    throw new Error(`${url} doesn't look like a valid ${kind} dictionary`);
                }
                dictionaries[kind] = data;
            } catch (err) {
                if (dictionaryErrors === "warn") console.warn(`[utteranceMatcher] ${err.message}`);
                else throw err;
            }
        })
    );

    return { dictionaries };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * createComparer(...layers) is async: it fetches the dictionary files named
 * in dictionarySources, then layers  defaults < files < your layers.
 *
 *   const cmp = await createComparer(hungryMungryProfile);
 *   const result = cmp.compare(targetWords, utteranceWords);   // compare is sync
 *
 * Load once at startup and reuse cmp. Files are cached across comparers.
 */
export async function createComparer(...layers) {
    const preliminary = resolveConfig(...layers); // just to read dictionarySources
    const fetched = await loadDictionaries(preliminary);
    return createComparerSync(fetched, ...layers);
}

/**
 * Synchronous variant: no fetching. Supply dictionaries inline (or from a
 * bundler's JSON import) via the layers. Handy for tests and offline use.
 */
export function createComparerSync(...layers) {
    const config = resolveConfig(...layers);
    const L = buildLookups(config);
    const ctx = { config };

    function prepare(targetWords) {
        const words = targetWords.map(normalizeWord);
        return {
            original: targetWords,
            variants: words.map((_, i) => variantsFor(i, words, config, L)),
        };
    }

    /**
     * compare(target, utterance, { prior })
     * `prior` (optional) is a previous result for the same target. Use it when
     * scoring speech in segments: words already complete are not re-credited by
     * repeated words in the new segment, and earlier progress is kept.
     */
    function compare(target, utteranceWords, options = {}) {
        const prepared = Array.isArray(target) ? prepare(target) : target;
        const n = prepared.variants.length;
        const utt = normalizeUtterance(utteranceWords);
        const prior = readPrior(options.prior, n);
        const { retread, retreadWeight, completeAt, contiguityBonus } = config.alignment;

        const completed = prior ? prior.map((sc) => sc >= completeAt) : null;
        const weights = prepared.variants.map((_, i) =>
            completed?.[i] && retread !== "allow" ? (retread === "exclude" ? 0 : retreadWeight) : 1
        );
        const blocked = completed && retread === "exclude" ? completed : null;
        const skip = completed && retread !== "allow" ? completed : null;
        const adj = contiguityBonus ? 0.5 / (n + utt.length + 2) : 0;

        const { placements, used } = alignInOrder(prepared.variants, utt, config.matchers, ctx, {
            weights,
            blocked,
            adj,
        });
        placeOutOfOrder(prepared.variants, utt, placements, used, config, ctx, skip);
        return buildResult(prepared.original, utt, placements, used, config, prior);
    }

    const matchListSent = makeListSentMatcher({ config, L, ctx, compare });
    return { config, prepare, compare, matchListSent };
}

let defaultComparer = null; // shared by matchUtteranceListSent calls without custom config

/**
 * matchUtteranceListSent(vocab, utterance, sentence?, limit?, config?)
 * Async because the default dictionaries are fetched (once, then cached).
 * For repeated calls with a custom config, create a comparer once instead:
 *   const cmp = await createComparer(config);  cmp.matchListSent(...)
 */
export async function matchUtteranceListSent(vocab, utterance, sentence = null, limit = null, config = null) {
    let cmp;
    if (config) cmp = await createComparer(config);
    else {
        defaultComparer ??= createComparer().catch((err) => {
            defaultComparer = null; // don't cache a failed load
            throw err;
        });
        cmp = await defaultComparer;
    }
    return cmp.matchListSent(vocab, utterance, sentence, limit);
}