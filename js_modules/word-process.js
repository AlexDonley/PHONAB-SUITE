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
    let frontChunk = numeralLen % 3;

    if (frontChunk == 0) {
        frontChunk = 3;
    }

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
 * Pipeline:  tokenize (per language) -> equivalence KEYS -> align -> score.
 *
 * Core idea: two spans of tokens are "the same" if they share a KEY under any
 * enabled tier. A language profile supplies the tokenizer and an ordered list
 * of tiers; each tier turns a token span into comparable keys:
 *
 *     exact         "elbow's"            -> "elbow's"
 *     punctuation   "elbow's" / "elbows" -> "elbows"
 *     compounds     "stomach aches" / "stomachaches" -> "stomachaches"
 *     contractions  "I'm" / "I am"       -> "i am"
 *     homophones    "their" / "there"    -> "#0"        (English: word groups)
 *                   "他" / "她"           -> "ta"        (Chinese: pinyin)
 *     mercy         target-only extra accepted words
 *
 * Keys work in both directions and for spans of any length, so splitting and
 * joining are handled symmetrically. New languages = a new profile (see
 * defineLanguage / registerLanguage); the aligner never changes.
 *
 * Config is layered: defaults -> fetched dictionaries -> profile -> overrides.
 */

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round4 = (x) => Math.round(x * 1e4) / 1e4;
const letters = (s) => s.replace(/[^\p{L}\p{N}]+/gu, ""); // drop apostrophes, hyphens, etc.
const asExpansions = (e) => (Array.isArray(e[0]) ? e : [e]);

/** [["a","b"],["x"]] -> ["a x","b x"] (capped so long spans can't explode). */
function crossKeys(alternatives, sep = " ", cap = 32) {
  let combos = [[]];
  for (const alts of alternatives) {
    const next = [];
    for (const c of combos) for (const a of alts) if (next.length < cap) next.push([...c, a]);
    combos = next;
  }
  return combos.map((c) => c.join(sep));
}

function levenshtein(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Optional pairwise tier (not key-based): near-misses between single tokens. */
export function makeFuzzyTier({ maxDistance = 1, minLength = 5 } = {}) {
  return {
    name: "fuzzy",
    label: "fuzzy",
    match: (a, b) =>
      a.length >= minLength && b.length >= minLength && levenshtein(a, b) <= maxDistance,
  };
}
export const makeFuzzyMatcher = makeFuzzyTier; // old name

/* ------------------------------------------------------------------ */
/* Language profiles                                                   */
/* ------------------------------------------------------------------ */
/**
 * A profile is a plain object:
 *   name                 "en", "zh", ...  (also the key in config.languageOptions)
 *   join                 how to display tokens joined back together (" " or "")
 *   tokenize(text, opts) -> string[]   normalized tokens (lowercased, no punctuation)
 *   tiers                ordered equivalence tiers. A tier is either
 *                          { name, label, keys(tokens, env, side) -> string[] }
 *                            side is "target" or "utterance"; two spans match when
 *                            their key sets intersect (fast, indexed), or
 *                          { name, label, match(targetToken, uttToken, env) -> bool }
 *                            pairwise, single tokens only (e.g. fuzzy).
 *                        Priority = list order; config.equivalence[name] = false
 *                        turns a tier off (globally or per word).
 *   dictionarySources    { kind: url } default JSON dictionaries to fetch
 *   dictionaryValidators { kind: (data) => bool } shape checks for those files
 *   prepare(dicts, { tokenize, options, config }) -> lookups   built once per comparer
 * env passed to tiers: { lookups, config, options, tokenize, override }.
 */

const dictionaryUrl = (file) => new URL(`../data/${file}`, import.meta.url).href;

const exactTier = { name: "exact", label: "exact", keys: (t) => [t.join(" ")] };

/** Target-only extra accepted words (mercy dictionary / per-word `mercy`). */
const mercyTier = {
  name: "mercy",
  label: "mercy",
  keys(tokens, env, side) {
    if (side === "utterance") return [tokens.map(letters).join("")];
    const alts = [
      ...(env.lookups.mercyOf.get(tokens.join(" ")) ?? []),
      ...(env.override?.mercy ?? []),
    ];
    return alts.map((a) => env.tokenize(a).map(letters).join("")).filter(Boolean);
  },
};

export const english = {
  name: "en",
  join: " ",
  tokenize(text) {
    return String(text)
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .split(/[\s\-\u2010-\u2015]+/)
      .map((w) => w.replace(/[^\p{L}\p{N}']/gu, "").replace(/^'+|'+$/g, ""))
      .filter(Boolean);
  },
  dictionarySources: {
    contractions: dictionaryUrl("contr_en.json"), // irregular forms: can't, won't, let's, gonna
    contractionSuffixes: dictionaryUrl("contr_suff_en.json"), // regular rules: 's 'd n't ...
    homophones: dictionaryUrl("homo_en.json"),
  },
  dictionaryValidators: {
    contractions: (d) =>
      isPlainObject(d) && Object.values(d).every((e) => Array.isArray(e) && e.length > 0),
    contractionSuffixes: (d) =>
      isPlainObject(d) &&
      Object.values(d).every((e) => typeof e === "string" || (Array.isArray(e) && e.length > 0)),
    homophones: (d) => Array.isArray(d) && d.every((g) => Array.isArray(g) && g.length > 1),
  },
  prepare(dicts, { tokenize }) {
    // Irregular contractions, looked up whole: "can't" -> [["can","not"],["cannot"]]
    const forward = new Map();
    for (const [c, exp] of Object.entries(dicts.contractions ?? {})) {
      forward.set(
        tokenize(c).join(" "),
        asExpansions(exp).map((e) => e.flatMap((t) => tokenize(t)))
      );
    }
    // Regular contractions as suffix rules: "'s" -> is/has, "n't" -> not, ...
    // Longest suffix first so "n't" is tried before shorter endings.
    const rules = Object.entries(dicts.contractionSuffixes ?? {})
      .map(([suffix, full]) => [
        suffix.toLowerCase().replace(/[\u2018\u2019]/g, "'"),
        [].concat(full).map((w) => tokenize(w).join(" ")),
      ])
      .sort((a, b) => b[0].length - a[0].length);
    /**
     * Every full-form reading of one token, as space-joined strings:
     *   "elbow's" -> ["elbow is", "elbow has"]   "don't" -> ["do not"]
     *   "wouldn't've" -> ["would not have"]      "table" -> ["table"]
     * Irregulars win over rules, and the stem is expanded again (depth-limited).
     */
    const expand = (tok, depth = 0) => {
      if (forward.has(tok)) return forward.get(tok).map((e) => e.join(" "));
      if (depth < 2) {
        for (const [suffix, fulls] of rules) {
          if (tok.length > suffix.length && tok.endsWith(suffix)) {
            const out = [];
            for (const stem of expand(tok.slice(0, -suffix.length), depth + 1)) {
              for (const f of fulls) out.push(`${stem} ${f}`);
            }
            return out;
          }
        }
      }
      return [tok];
    };
    const homophoneOf = new Map(); // token -> ["#0", "#3"] (ids of its groups)
    (dicts.homophones ?? []).forEach((group, gi) => {
      for (const w of group.flatMap((x) => tokenize(x))) {
        if (!homophoneOf.has(w)) homophoneOf.set(w, []);
        homophoneOf.get(w).push(`#${gi}`);
      }
    });
    return { forward, homophoneOf, expand };
  },
  tiers: [
    exactTier,
    // elbow's ~ elbows (apostrophes ignored, token boundaries kept)
    { name: "punctuation", label: "punctuation", keys: (t) => [t.map(letters).join(" ")] },
    // stomach aches ~ stomachaches ~ stomach-aches (token boundaries ignored)
    { name: "compounds", label: "compound", keys: (t) => [t.map(letters).join("")] },
    // elbow's ~ elbow is ~ elbow has, don't ~ do not (both sides fully expanded)
    {
      name: "contractions",
      label: "contraction",
      keys: (t, env) => crossKeys(t.map((tok) => env.lookups.expand(tok))),
    },
    // their ~ there (each token replaced by its homophone group id)
    {
      name: "homophones",
      label: "homophone",
      keys: (t, env) => crossKeys(t.map((tok) => env.lookups.homophoneOf.get(tok) ?? [tok])),
    },
    mercyTier,
  ],
};

const stripTones = (p) =>
  String(p).normalize("NFD").replace(/[\u0300-\u036f0-9]/g, "").toLowerCase();

export const chinese = {
  name: "zh",
  join: "",
  // One token per Han character; runs of other letters/digits stay whole.
  tokenize(text) {
    return (
      String(text)
        .normalize("NFKC")
        .toLowerCase()
        .match(/\p{Script=Han}|(?:(?!\p{Script=Han})[\p{L}\p{N}])+/gu) ?? []
    );
  },
  dictionarySources: { pinyin: dictionaryUrl("zh-pinyin.json") },
  dictionaryValidators: {
    pinyin: (d) =>
      isPlainObject(d) &&
      Object.values(d).every((r) => typeof r === "string" || Array.isArray(r)),
  },
  prepare(dicts) {
    const pinyin = new Map();
    for (const [ch, r] of Object.entries(dicts.pinyin ?? {})) pinyin.set(ch, [].concat(r));
    return { pinyin };
  },
  tiers: [
    exactTier,
    // Same pinyin per character (heteronyms yield several readings).
    // languageOptions.zh: { toneSensitive: false, pinyinOf: (char) => ["ta1"] }
    {
      name: "homophones",
      label: "homophone",
      keys(tokens, env) {
        const { toneSensitive = false, pinyinOf } = env.options;
        return crossKeys(
          tokens.map((tok) => {
            const readings = pinyinOf?.(tok) ?? env.lookups.pinyin.get(tok);
            if (!readings?.length) return [tok];
            const rs = [].concat(readings).map((r) => (toneSensitive ? String(r) : stripTones(r)));
            return [...new Set(rs)];
          })
        );
      },
    },
    mercyTier,
  ],
};

const LANGUAGES = new Map();
export function registerLanguage(profile) {
  if (!profile?.name || typeof profile.tokenize !== "function" || !Array.isArray(profile.tiers)) {
    throw new Error("A language profile needs name, tokenize() and tiers[]");
  }
  LANGUAGES.set(profile.name, profile);
  return profile;
}
registerLanguage(english);
registerLanguage(chinese);

/** Build a new profile from an existing one: defineLanguage(english, { name: "es", ... }). */
export function defineLanguage(base, overrides) {
  return {
    ...base,
    ...overrides,
    dictionarySources: { ...base.dictionarySources, ...overrides.dictionarySources },
    dictionaryValidators: { ...base.dictionaryValidators, ...overrides.dictionaryValidators },
  };
}

function resolveLanguage(language) {
  const profile = typeof language === "string" ? LANGUAGES.get(language) : language;
  if (!profile) {
    throw new Error(`Unknown language "${language}". Use registerLanguage(profile) first.`);
  }
  return profile;
}

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

export const DEFAULT_CONFIG = {
  language: "en", // a registered name, or a profile object
  languageOptions: {}, // per-language knobs, keyed by profile name, e.g. { zh: { toneSensitive: true } }

  // Dictionary files to fetch IN ADDITION to the language's defaults
  // (null skips one), e.g. { mercy: "./hungry-mungry.json" }.
  dictionarySources: {},
  fetchOptions: {}, // passed to fetch(), e.g. { cache: "no-cache" } while editing
  dictionaryErrors: "throw", // "throw" | "warn" (warn = continue without that dictionary)

  // Tier switches by tier name. Can be overridden per word. Unlisted = on.
  equivalence: {
    punctuation: true,
    compounds: true,
    contractions: true,
    homophones: true,
    mercy: true,
  },

  maxSpanWords: 3, // most target words one match may cover ("I","am" -> "I'm")
  maxExtraSplit: 3, // how many more utterance tokens than target tokens a match may span
  extraTiers: [], // appended after the language's tiers, e.g. [makeFuzzyTier()]

  // Injectable data. Kinds depend on the language (en: contractions, homophones;
  // zh: pinyin; any: mercy). Objects merge across layers; arrays concatenate.
  dictionaries: {},

  // Per-word overrides keyed by target word, e.g.
  //   mungry: { mercy: ["hungry"] }   read: { equivalence: { homophones: false } }
  wordOverrides: {},

  alignment: {
    contiguityBonus: true,
    retread: "avoid", // "avoid" | "exclude" | "allow"   (only with compare(..., { prior }))
    retreadWeight: 0.05,
    completeAt: 1,
  },

  outOfOrder: {
    mode: "flat", // "none" | "flat" | "proportional"
    flatValue: 0.5,
    max: 0.9,
    min: 0.25,
  },

  // Affects ONLY the accuracy score, never the per-word completion data.
  accuracy: {
    outOfOrderCredit: 0.5,
    extraneousWeight: 0.5,
  },

  // matchListSent(): vocabulary list + sentence-frame scoring.
  listSentence: {
    perWord: 100,
    maxMultiplier: 2,
    blankPattern: "_+",
    weights: { text: 0, context: 1 },
    partialBlankCredit: true,
    requireFrame: true,
  },
};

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
    const dictionaries = { ...merged.dictionaries };
    for (const [kind, v] of Object.entries(layer?.dictionaries ?? {})) {
      if (Array.isArray(v)) dictionaries[kind] = [...(cfg.dictionaries?.[kind] ?? []), ...v];
    }
    merged.dictionaries = dictionaries;
    return merged;
  }, DEFAULT_CONFIG);
}

/* ------------------------------------------------------------------ */
/* Engine: keys -> indexed matching                                    */
/* ------------------------------------------------------------------ */

function makeEngine(config, profile) {
  const options = config.languageOptions?.[profile.name] ?? {};
  const tokenize = (text) => profile.tokenize(text, options);
  const dicts = config.dictionaries ?? {};

  const lookups = { ...(profile.prepare?.(dicts, { tokenize, options, config }) ?? {}) };
  lookups.mercyOf = new Map(
    Object.entries(dicts.mercy ?? {}).map(([k, list]) => [tokenize(k).join(" "), list])
  );
  const overrides = new Map(
    Object.entries(config.wordOverrides ?? {}).map(([k, v]) => [tokenize(k).join(" "), v])
  );

  const tiers = [...profile.tiers, ...(config.extraTiers ?? [])];
  const env = { lookups, config, options, tokenize };
  const isOn = (tier, override) =>
    tier.name === "exact" ||
    (override?.equivalence?.[tier.name] ?? config.equivalence?.[tier.name] ?? true);

  /** Target-side keys for a token span (computed once per text). */
  function prepareSpan(tokens) {
    const override = overrides.get(tokens.join(" "));
    return {
      tokens,
      tierKeys: tiers.map((tier) =>
        tier.keys && isOn(tier, override)
          ? tier.keys(tokens, { ...env, override }, "target")
          : null
      ),
      pairwise: tiers.map((tier) => !tier.keys && !!tier.match && isOn(tier, override)),
    };
  }

  /** Index every utterance span of up to maxLen tokens by its keys, per tier. */
  function indexUtterance(utt, maxLen) {
    const byTier = tiers.map((tier) => (tier.keys ? new Map() : null));
    for (let j = 0; j < utt.length; j++) {
      for (let l = 1; l <= maxLen && j + l <= utt.length; l++) {
        const slice = utt.slice(j, j + l);
        tiers.forEach((tier, t) => {
          if (!byTier[t]) return;
          for (const key of new Set(tier.keys(slice, env, "utterance"))) {
            if (!byTier[t].has(key)) byTier[t].set(key, []);
            byTier[t].get(key).push({ start: j, len: l });
          }
        });
      }
    }
    return { utt, byTier };
  }

  /** Everywhere a prepared span occurs in the indexed utterance, in tier-priority order. */
  function occurrences(index, span) {
    const out = [];
    const seen = new Set();
    const push = (start, len, label, tier) => {
      const id = `${start}:${len}`;
      if (!seen.has(id)) {
        seen.add(id);
        out.push({ start, len, label, tier });
      }
    };
    tiers.forEach((tier, t) => {
      if (tier.keys) {
        for (const key of span.tierKeys[t] ?? []) {
          for (const h of index.byTier[t].get(key) ?? []) push(h.start, h.len, tier.label, t);
        }
      } else if (span.pairwise[t] && span.tokens.length === 1) {
        index.utt.forEach((tok, j) => {
          if (tier.match(span.tokens[0], tok, env)) push(j, 1, tier.label, t);
        });
      }
    });
    return out;
  }

  return { tokenize, prepareSpan, indexUtterance, occurrences };
}

/* ------------------------------------------------------------------ */
/* Alignment                                                           */
/* ------------------------------------------------------------------ */

/**
 * Pass 1: LCS-style DP over (target word, utterance token). cand[i] maps an
 * utterance position j to the match options starting there: { sp, l, label }
 * (covers sp target words and l utterance tokens). Objective, in order:
 *   1. maximize matched target words (already-complete words are "retreads"
 *      worth far less, so repeated words bind to INCOMPLETE instances);
 *   2. among equal totals, prefer contiguous runs (tiny scaled bonus).
 */
function alignInOrder(cand, m, { weights, blocked, adj }) {
  const n = cand.length;
  const grid = (fill) => Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(fill));
  const best = grid(0);
  const matchBest = grid(-Infinity);
  const matchChoice = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  const choice = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  const EPS = 1e-9;

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      let mv = -Infinity;
      let mc = null;
      for (const c of cand[i].get(j) ?? []) {
        if (blocked && blocked.slice(i, i + c.sp).some(Boolean)) continue;
        const ni = i + c.sp;
        const nj = j + c.l;
        let next = best[ni][nj];
        let force = false;
        if (matchBest[ni][nj] + adj > next + EPS) {
          next = matchBest[ni][nj] + adj;
          force = true;
        }
        let w = 0;
        for (let k = 0; k < c.sp; k++) w += weights[i + k];
        if (w + next > mv + EPS) {
          mv = w + next;
          mc = { c, force };
        }
      }
      matchBest[i][j] = mv;
      matchChoice[i][j] = mc;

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
      const { c, force } = matchChoice[i][j];
      for (let k = 0; k < c.sp; k++) {
        placements[i + k] = { label: c.label, start: j, len: c.l, inOrder: true };
      }
      for (let k = 0; k < c.l; k++) used[j + k] = true;
      i += c.sp;
      j += c.l;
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
function placeOutOfOrder(cand, placements, used, config, uttLength, skip) {
  if (config.outOfOrder.mode === "none") return;
  const n = cand.length;

  for (let i = 0; i < n; i++) {
    if (placements[i] || skip?.[i]) continue;
    let found = null;
    for (const [j, list] of cand[i]) {
      for (const c of list) {
        if (c.sp > 1 && placements.slice(i, i + c.sp).some(Boolean)) continue;
        if (skip && skip.slice(i, i + c.sp).some(Boolean)) continue;
        if (used.slice(j, j + c.l).some(Boolean)) continue;
        const displacement = Math.abs(j - i);
        if (!found || displacement < found.displacement) found = { c, j, displacement };
      }
    }
    if (found) {
      const { c, j, displacement } = found;
      const score = outOfOrderCredit(displacement, n, uttLength, config.outOfOrder);
      for (let k = 0; k < c.sp; k++) {
        placements[i + k] = { label: c.label, start: j, len: c.l, inOrder: false, score };
      }
      for (let k = 0; k < c.l; k++) used[j + k] = true;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Rich result + scoring policy                                        */
/* ------------------------------------------------------------------ */

function buildResult(targetWords, utt, placements, used, config, profile, prior) {
  const words = targetWords.map((word, index) => {
    const p = placements[index];
    if (!p) {
      return {
        word, index, score: 0, matchType: null, matchedAs: null,
        inOrder: null, utteranceIndex: null, utteranceEnd: null,
      };
    }
    return {
      word,
      index,
      score: p.inOrder ? 1 : p.score,
      matchType: p.label,
      matchedAs: utt.slice(p.start, p.start + p.len).join(profile.join),
      inOrder: p.inOrder,
      utteranceIndex: p.start,
      utteranceEnd: p.start + p.len,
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
          utteranceEnd: null,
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

function makeListSentMatcher({ config, profile, engine, compare }) {
  const cfg = config.listSentence;
  const { tokenize, prepareSpan, indexUtterance, occurrences } = engine;
  const joinTokens = (toks) => toks.join(profile.join);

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
    const utt = utterArr.flatMap((s) => tokenize(s));

    const entries = vocab
      .map((entry) => {
        const tokens = tokenize(entry);
        return { entry, tokens, span: prepareSpan(tokens) };
      })
      .filter((e) => e.tokens.length);
    const maxTokens = Math.max(1, ...entries.map((e) => e.tokens.length));
    const index = indexUtterance(utt, maxTokens + config.maxExtraSplit);

    /* 1. Vocabulary words, scanned chronologically. Each entry counts once;
          at each position the longest matching entry wins. */
    const byStart = new Map();
    for (const e of entries) {
      for (const o of occurrences(index, e.span)) {
        if (!byStart.has(o.start)) byStart.set(o.start, []);
        byStart.get(o.start).push({ ...o, entry: e.entry });
      }
    }
    const found = [];
    const usedEntries = new Set();
    for (let j = 0; j < utt.length; ) {
      let best = null;
      for (const o of byStart.get(j) ?? []) {
        if (usedEntries.has(o.entry)) continue;
        if (!best || o.len > best.len) best = o;
      }
      if (best) {
        found.push({ word: best.entry, start: j, len: best.len, matchType: best.label });
        usedEntries.add(best.entry);
        j += best.len;
      } else j++;
    }

    const cap = limit == null ? Infinity : Math.max(0, Math.floor(Number(limit)));
    const counted = found.slice(0, cap);
    const countedWords = new Set(counted.map((f) => f.word));
    const baseScore = counted.length * cfg.perWord;

    const result = {
      uttered: counted.map((f) => f.word),
      sent: null,
      base_score: baseScore,
      sent_mult: 1,
      final_score: baseScore,
      // Everything below is additive detail; consumers can ignore it.
      details: {
        schema: 1,
        matches: found.map((f, order) => ({
          word: f.word,
          matchedAs: joinTokens(utt.slice(f.start, f.start + f.len)),
          matchType: f.matchType,
          start: f.start,
          end: f.start + f.len,
          counted: order < cap,
          points: order < cap ? cfg.perWord : 0,
        })),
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
      // Fixed words: whitespace-separated pieces that contain at least one token.
      // (For unspaced languages, a whole segment may be one "word".)
      const pieces = profile.join === "" ? [seg] : seg.split(/\s+/);
      for (const w of pieces) if (tokenize(w).length) frameWords.push(w);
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
          w.inOrder === true ? { start: w.utteranceIndex, end: w.utteranceEnd } : null
        )
      : [];

    // A candidate splits into "units": vocab entries where possible (so
    // "stinky cheese" = ["stinky", "cheese"]), otherwise single tokens.
    const byLength = [...entries].sort((a, b) => b.tokens.length - a.tokens.length);
    const unitCache = new Map();
    const unitsOf = (candidate) => {
      if (!unitCache.has(candidate)) {
        const toks = tokenize(candidate);
        const units = [];
        for (let p = 0; p < toks.length; ) {
          const hit = byLength.find(
            (e) => p + e.tokens.length <= toks.length && e.tokens.every((t, k) => toks[p + k] === t)
          );
          if (hit) {
            units.push({ vocab: hit.entry, span: hit.span });
            p += hit.tokens.length;
          } else {
            units.push({ vocab: null, span: prepareSpan([toks[p]]) });
            p++;
          }
        }
        unitCache.set(candidate, units);
      }
      return unitCache.get(candidate);
    };
    const findSpan = (span, from, to) =>
      occurrences(index, span)
        .filter((o) => o.start >= from && o.start + o.len <= to)
        .sort((a, b) => a.start - b.start)[0] ?? null;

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
          const hit = findSpan(u.span, p, hi);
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
        fill: best.score,
        anchor,
        bestCandidate: best.candidate,
        units: { matched: best.matched, total: best.total },
        heard: joinTokens(utt.slice(lo, Math.max(lo, hi))),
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

const mercyValidator = (d) => isPlainObject(d) && Object.values(d).every(Array.isArray);

/** Fetches the language's default dictionaries plus config.dictionarySources. */
async function loadDictionaries(config, profile) {
  const sources = { ...(profile.dictionarySources ?? {}), ...(config.dictionarySources ?? {}) };
  const validators = { mercy: mercyValidator, ...(profile.dictionaryValidators ?? {}) };
  const dictionaries = {};

  await Promise.all(
    Object.entries(sources)
      .filter(([, url]) => url)
      .map(async ([kind, url]) => {
        try {
          const data = await getJSON(url, config.fetchOptions);
          if (validators[kind] && !validators[kind](data)) {
            throw new Error(`${url} doesn't look like a valid ${kind} dictionary`);
          }
          dictionaries[kind] = data;
        } catch (err) {
          if (config.dictionaryErrors === "warn") console.warn(`[utteranceMatcher] ${err.message}`);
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
 * createComparer(...layers) is async: it fetches the language's dictionaries
 * (plus any in dictionarySources), then layers  defaults < files < your layers.
 *
 *   const cmp = await createComparer({ language: "zh" }, hungryMungryProfile);
 *   const result = cmp.compare(targetWords, utterance);   // compare is sync
 */
export async function createComparer(...layers) {
  const preliminary = resolveConfig(...layers);
  const fetched = await loadDictionaries(preliminary, resolveLanguage(preliminary.language));
  return createComparerSync(fetched, ...layers);
}

/** Synchronous variant: no fetching; supply dictionaries inline via the layers. */
export function createComparerSync(...layers) {
  const config = resolveConfig(...layers);
  const profile = resolveLanguage(config.language);
  const engine = makeEngine(config, profile);

  function prepare(targetWords) {
    const words = targetWords.map((w) => engine.tokenize(w));
    const spans = words.map((_, i) => {
      const list = [];
      let tokens = [];
      for (let sp = 1; sp <= config.maxSpanWords && i + sp <= words.length; sp++) {
        tokens = tokens.concat(words[i + sp - 1]);
        list.push({ sp, ...engine.prepareSpan(tokens) });
      }
      return list;
    });
    const maxTokens = Math.max(1, ...spans.flat().map((s) => s.tokens.length));
    return { original: targetWords, spans, maxTokens };
  }

  /**
   * compare(target, utterance, { prior })
   * `target`: array of words (or a prepare()d target). `utterance`: string or
   * array of strings. `prior` (optional): a previous result for the same
   * target, for scoring speech in segments (see alignment.retread).
   */
  function compare(target, utteranceWords, options = {}) {
    const prepared = Array.isArray(target) ? prepare(target) : target;
    const n = prepared.spans.length;
    const utterArr = Array.isArray(utteranceWords) ? utteranceWords : [String(utteranceWords ?? "")];
    const utt = utterArr.flatMap((s) => engine.tokenize(s));

    const index = engine.indexUtterance(utt, prepared.maxTokens + config.maxExtraSplit);
    const cand = prepared.spans.map(() => new Map());
    prepared.spans.forEach((list, i) => {
      for (const span of list) {
        for (const o of engine.occurrences(index, span)) {
          if (!cand[i].has(o.start)) cand[i].set(o.start, []);
          cand[i].get(o.start).push({ sp: span.sp, l: o.len, label: o.label });
        }
      }
    });

    const prior = readPrior(options.prior, n);
    const { retread, retreadWeight, completeAt, contiguityBonus } = config.alignment;
    const completed = prior ? prior.map((sc) => sc >= completeAt) : null;
    const weights = Array.from({ length: n }, (_, i) =>
      completed?.[i] && retread !== "allow" ? (retread === "exclude" ? 0 : retreadWeight) : 1
    );
    const blocked = completed && retread === "exclude" ? completed : null;
    const skip = completed && retread !== "allow" ? completed : null;
    const adj = contiguityBonus ? 0.5 / (n + utt.length + 2) : 0;

    const { placements, used } = alignInOrder(cand, utt.length, { weights, blocked, adj });
    placeOutOfOrder(cand, placements, used, config, utt.length, skip);
    return buildResult(prepared.original, utt, placements, used, config, profile, prior);
  }

  const matchListSent = makeListSentMatcher({ config, profile, engine, compare });
  return { config, profile, prepare, compare, matchListSent };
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