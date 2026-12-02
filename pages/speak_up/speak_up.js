import { shuffle as myShuffle } from '../../js_modules/shuffle.js'
import { monocharLangs, parseAndCaption } from '../../js_modules/universal-phonics.js'
import {
    targetLang, speechRec, 
    setLanguage, startRecLoop, stopRecLoop
} from '../../js_modules/speech-rec.js'
import { 
    genWPStrToArr, queueToArr,
    createComparer, toScoreArray, makeFuzzyMatcher 
} from '../../js_modules/word-process.js'
import { synthEvent, synthSpeak, getVoicesForLang } from '../../js_modules/speech-synth.js'
import { startRainbow, genCompGrad, genStepConicGrad } from '../../js_modules/gradients.js'
import { timerMode, nextTimerMode, startTimer, stopTimer } from '../../js_modules/timer.js'
import { 
    genBlankCompMap, findInt, 
    checkMapForZero, checkArrForZero,
    checkMapForInt, returnAllIntFromMap,
    mapToAwardArr, trackCompletion,
    mapToFreqs, findPercent 
} from '../../js_modules/completion-map.js'
import { 
    defaultSteps, oscBeep, createChord,
    halfStepToHz, extendSteps
} from '../../js_modules/oscillate.js'
import { urlConfigs } from '../../js_modules/url-query.js'
import { cycleQRWrap, toggleShowQR, genQRstr, genNewQR } from '../../js_modules/qr.js'
import { 
    getSourceParts, getFilteredSources, 
    getSourceById, getPartById,
    fetchWithCache, loadAllSources
} from '../../js_modules/supabase-crud.js'

// - - - ELEMENTS - - - //
// ux elements that show user progress through arrow movement, score, timer, and awards

const progBtns        = document.querySelector('.progress-click');
const stopWatch       = document.querySelector('#stopWatch');
const topAwards       = document.querySelector('#topAwards');
const settingsMenu    = document.querySelector('.settings-menu');
const ffLang          = document.querySelector('#ffLang');
const oscType         = document.querySelector('#oscType')
const cumulCheck      = document.querySelector('#cumulCheck')
const autoCheck       = document.querySelector('#autoCheck')
const autoLimit       = document.querySelector('#autoLimit')
const micBtn          = document.querySelector('#micBtn');
const voiceSelect     = document.querySelector('#voiceSelect');   
const synthSpeed      = document.querySelector('#synthSpeed');
const synthVol        = document.querySelector('#synthVol');
const speedReader     = document.querySelector('#speedReader');
const volReader       = document.querySelector('#volReader');
const greenArrow      = document.querySelector('#greenArrow');
const arrowPerc       = document.querySelector('#arrowPerc');
const arrowOverlay    = document.querySelector('.arrow-overlay')
const viewQR          = document.querySelector('#viewQR');
const qrImg           = document.querySelector('#qrImg');
const showQR          = document.querySelector('.show-QR-btn');
const trayTogg        = document.querySelector('.tray-toggle')
// const presetCheck     = document.querySelector('#presetCheck')
// const goCheck         = document.querySelector('#goCheck');

// elements contained in the setting section

const contentBlocks = document.getElementById("contentBlocks");
const startMenu     = document.getElementById("startMenu");
const createOpt     = document.querySelector('#createOpt')
const textInput     = document.getElementById("textInput");

// buttons and their fuunctions

const presetBtn     = document.querySelector('#preset');
const goBtn         = document.querySelector('#goBtn');
const shuffleBtn    = document.querySelector('#shuffleBtn');
const loopBtn       = document.querySelector('#loopBtn');
const timerBtn      = document.querySelector('#timerBtn');
const capBtn        = document.querySelector('#capBtn')
const playBtn       = document.querySelector('#playBtn');
const homeBtn       = document.querySelector('#homeBtn');
const userBtn       = document.querySelector('#userBtn');
const fullscreenBtn = document.querySelector('#fullscreenBtn');
const settingsBtns  = document.querySelectorAll('.settings-btn');

const searchTitles      = document.querySelector("#searchTitles");
const sourceDiv         = document.querySelector("#sourceDiv");
const sectDiv           = document.querySelector("#sectDiv");
const captionDropdown   = document.querySelector('#captionDropdown');

const targetColumn      = document.querySelector('.targetColumn');
const utterTexts        = document.querySelector('.texts');
const punchBtn          = document.querySelector('.punch-btn');

presetBtn.addEventListener("click", togSources);
shuffleBtn.addEventListener("click", toggleShuffle);
loopBtn.addEventListener("click", toggleLoop);
timerBtn.addEventListener("click", changeTimerMode);
goBtn.addEventListener("click", checkAndStart);
capBtn.addEventListener("click", toggleRT)
playBtn.addEventListener("click", synthSpeakClosure('fullSent'));
homeBtn.addEventListener("click", endQueue);
userBtn.addEventListener("click", e => {
    shiftContentBlocks('user')
});
readBtn.addEventListener("click", e => {
    shiftContentBlocks('game')
})
fullscreenBtn.addEventListener("click", toggleFullscreen);
settingsBtns.forEach(button => {
    button.addEventListener("click", toggleSettings)
});
captionDropdown.addEventListener("change", swapCaptions);
synthSpeed.addEventListener("pointermove", updateSpeed);
synthVol.addEventListener("pointermove", updateVol);
qrImg.addEventListener("click", cycleQRWrap);
showQR.addEventListener("click", toggleShowQR);
trayTogg.addEventListener("click", toggleQRTray);
// presetCheck.addEventListener("change", QRgenWrap);
// goCheck.addEventListener("change", QRgenWrap);
punchBtn.addEventListener("click", checkAndClear);

// - - - VARIABLES - - - //

// arrays for sentences and subdivisions

var sourceIndex = 0 
var targIterations = 0

var complObjs = {}
var globCurrents = {
    'source': null,
    'sect': null,
    'sent': 0,
    'iter': 0,
    'attempt': 1
}

function setGlobalCurrents(sectStr, sentN, iterN) {
    if (sectStr) {
        globCurrents['sect'] = sectStr
    }
    if (sentN || sentN === 0) {
        globCurrents['sent'] = sentN
    }
    if (iterN || iterN === 0) {
        globCurrents['iter'] = iterN
    }
}

// settings booleans

var presetBool      = false // false means freeform, true means preset
var shuffleBool     = false // false means chronological targets, true means shuffled targets
var loopBool        = false // false means finishes after 1 iteration, true means continues iterating until the user stops
var fullscreenBool  = false // false means the application is not fullscreen, true means it is fullscreen
var isRecog         = false // false means speech recognition is not activated, true means it is activated
var qrTrayBool      = false
var capBool         = false

// setting for P5 sawtooth frequency

var defaultFreq = 100

// variables to fill with JSON data using fetch

var sourceList;
var utteredWords = [];
var synthVoices = [];

const defaultFfText = {
    'en': "Hello! How are you?\nI'm fine thank you.\nIt's 3:00.",
    'cmn-Hant': "你好！你吃飯了嗎?\n我很好,謝謝!",
    'fil-PH': "Kumusta ka?\nMabuti ako, salamat po."
}

const availableCaptions = {
    'en': ['IPA', 'Zhuyin'],
    'cmn-Hant': ['Pinyin', 'Zhuyin'],
    'fil-PH': ['Baybayin']
}

function QRgenWrap() {
    const newURL = genQRstr(QRdictFromElem());
    console.log(viewQR)
    genNewQR(newURL, viewQR);
}

function QRdictFromElem() {
    let thisDict = {};

    const sectIndex = document.querySelectorAll('.preset-check:checked')
    if (presetBool && sectIndex.length > 0) {
        let thisIdx = sourceIndex + "_";

        for (let n = 0; n < sectIndex.length; n++){
            thisIdx += sectIndex[n].id.substring(4);

            if(n < sectIndex.length - 1) {
                thisIdx += "-"
            }
        }

        thisDict.psidx = thisIdx;
    }

    // if (goCheck.checked) {
    //     thisDict.go = true;
    // }

    console.log(thisDict);
    return thisDict;
}

function toggleRT(overrideBool) {

    if (capBool) {
        capBool = false
        capBtn.classList.remove('active')
    } else {
        capBool = true
        capBtn.classList.add('active')
    }

    const pinRT = Array.from(document.querySelectorAll('rt'));

    pinRT.forEach(element => {
        if (capBool) {
            element.classList.remove('hide')
        } else {
            element.classList.add('hide')
        }
    })
}

// TO DO: Repair search, it's currently unusable
searchTitles.addEventListener("input", e => {
    const value = e.target.value.toLowerCase()
    asyncSearchTitles(value)
})

async function asyncSearchTitles(str) {
    let searchSources = await getFilteredSources({
        'lang': targetLang, 
        'searchTerm': str,
        'limit': 40
    })

    populateSources(searchSources);
}

// functions on page load

processQueries();
swapLang('en');

var defaultQR = genQRstr({})
genNewQR(defaultQR, viewQR)

// sound effects

let next            = new Audio("../../sfx/chaching.webm")
let perfectWow      = new Audio("../../sfx/wow.mp3")
perfectWow.volume = 0.2

// variables for scoring and progress

let score = 0

let currentCompare = await createComparer()

async function checkAndStart() {
    
    if (presetBool) {
        const checkboxes = document.querySelectorAll('.preset-check')
        let idArr = []

        for (let n = 0; n < checkboxes.length; n++){
            if (checkboxes[n].checked) {

                let thisId = checkboxes[n].id
                idArr.push(thisId)
            }
        }

        startQueue(idArr)
        return idArr

    } else {

        startFreef()

    }
}

async function startQueue(idArr) {
    
    // disable language change
    ffLang.disabled = true

    // reset oscillator frequency to low frequency
    // TO DO: change this so that it resets on each load to a random value
    defaultFreq = 100

    // start timer countdown if mode dictates it
    if (!timerMode == 0) {
        startTimer(stopWatch)
    }
   
    globCurrents['iter'] = targIterations
    globCurrents['sect'] = null

    let sourcesArr = []

    for (let n = 0; n < idArr.length; n++){

        const thisId = idArr[n]

        if (globCurrents['sect'] == null) {
            globCurrents['sect'] = thisId
        }
        const sectData = await getPartById(thisId)

        // grab mercy words
        console.log(sectData.source_id)
        const thisSource = await getSourceById(sectData.source_id)
        const thisMercy = thisSource.mercy_words
        sourcesArr.push(thisSource)

        if (n == idArr.length - 1) {
            populateSections(sectData.source_id)
        }

        currentCompare = await createComparer( {
            outOfOrder: { mode: "proportional" },
            dictionaries: {
                mercy: thisMercy
            }
        })

        const fullId = thisId + "*" + targIterations
        complObjs[fullId] = genPresetObj(sectData)

        const newAward = awardProgElem(fullId, sectData.award)
        topAwards.prepend(newAward)

        targIterations++
    }

    populateSources(sourcesArr)
    loadSect(globCurrents['sect'] + "*" + globCurrents['iter'])
    shiftContentBlocks('game')

    const newQR = genQRstr({
        "p" : globCurrents['sect']
    })
    genNewQR(newQR, viewQR)
}

async function startFreef() {
    // FREEFORM INPUT
    // The following grabs the text entered by the user and eliminates blank lines

    // remove excess spaces
    var freeformText = textInput.value.replace(/^\s*\n/gm, "");

    // split text by line break
    var freeformArr = freeformText.split(/\r?\n|\r|\n/g)
    var thisTextID = 'freef*' + 0

    complObjs[thisTextID] = genFreefObj(freeformArr)
    globCurrents['sect'] = thisTextID

    globCurrents['iter'] = targIterations
    targIterations++

    topAwards.prepend(awardProgElem(thisTextID, '👍'))
    loadSect(thisTextID)

    shiftContentBlocks('game')
}

speechRec.addEventListener("result", (e) => {
  
    const text = Array.from(e.results)
        .map((result) => result[0])
        .map((result) => result.transcript)
        .join("");

    utteredWords = genWPStrToArr(text, targetLang)

    populateUtterances(utteredWords, utterTexts)

    if (e.results[0].isFinal) {
        checkAnswer()
    }
})

let prevResult = null

function checkAnswer() {

    globCurrents['attempt'] += 1;

    const thisCompletionObj = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']];
    let thisFrag = thisCompletionObj.completionMap[0][globCurrents['sent']];

    let compare1 = currentCompare.compare(
        thisCompletionObj.text[globCurrents['sent']], 
        utteredWords
    );
    let compare2 = currentCompare.compare(
        thisCompletionObj.text[globCurrents['sent']], 
        utteredWords,
        {
            prior : prevResult
        }
    );
    prevResult = compare2;
    
    const uttToScore = [toScoreArray(compare2)];

    let newFrag = [...thisFrag];

    for (let n=0; n < newFrag.length; n++) {
        if (uttToScore[0][n] > newFrag[n]) {
            newFrag[n] = uttToScore[0][n];
        }
    }

    thisCompletionObj.completionMap[0][globCurrents['sent']] = newFrag;

    // TO DO: fix update score
    // updateScore(Math.round(uttToScore[1] *10) / 10)
    let finishedCheck = logProgress();

    if (newFrag.every(item => item == 1)) {
        
        if (compare1.accuracy == 1) {
            perfectAnim();
        }
        
        setTimeout(() => {
            if (finishedCheck) {
                endQueue();
            } else {
                nextFragment();
            }
        }, 50 * thisFrag.length + 500);
    }
}

function checkAndClear() {
    checkAnswer();
    utterTexts.innerHTML = '';
    utteredWords = [];
}

function logProgress(customArr) {

    const thisMap = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']].completionMap[0]
    let sentIdx = globCurrents['sent']
    let arr = thisMap[sentIdx]    

    // update award buttons
    const grabAward = document.getElementById(globCurrents['sect'] + "*" + globCurrents['iter'])

    const progArr = mapToAwardArr(thisMap)
    const conGradient = genStepConicGrad(['gray', 'yellow', 'green'], progArr)

    grabAward.style.background = conGradient

    // update one navigation progress bar
    const grabProgBar = document.getElementById(globCurrents['sect'] + "*" + globCurrents['iter'] + "." + sentIdx)

    const horizGradient = genCompGrad(arr)
    grabProgBar.style.background = horizGradient

    // update target words to turn green
    updateTargVisual(arr, 50)

    // update arrow size
    let finishedBool = updateArrow(thisMap)

    return finishedBool
}

function perfectAnim() {
    startRainbow(120, 1, arrowOverlay, 90)

    perfectWow.currentTime = 0
    perfectWow.play()
}

function populateUtterances(arr, elem) {
    elem.innerHTML = ""

    let n = 0
    arr.forEach((word) => {
        let inputWord = document.createElement('span')
        inputWord.classList = 'one-word'
        inputWord.id = 'input' + n

        // if (monocharLangs.includes(targetLang)) {
            // const thisPin = charToPin(word)
            // let pinWithTone = ''

            // if (thisPin) {
            //     pinWithTone = pinNumToDiacritic(thisPin)
            // }

            // const newContent = constructPinRT(
            //     word, pinWithTone, 'under'
            // )

            // if ( ! (captionDropdown.value == 'pinyin') ) {
            //     newContent.children[0].children[0].classList.add('hide')
            // }

            // inputWord.append(newContent)
        //} else {
            inputWord.innerText = word
        //}

        const wrapElem = document.createElement('div')
        wrapElem.classList = 'word-wrap'
        wrapElem.append(inputWord)
        elem.appendChild(wrapElem)
        n++;
    })
}

ffLang.addEventListener('change', e => {
    swapLang(ffLang.value)
})

async function swapLang(lang) {
    // set the target language for speech recognition
    setLanguage(lang)

    // set the speech synthesis language and voice
    synthVoices = await getVoicesForLang(lang);

    // TO DO: update swap freeform text
    // textInput.value = defaultFfText[lang]

    // filter different preset options
    const langSources = await getFilteredSources({
        'lang': targetLang, 
        'searchTerm': null,
        'limit': 40
    })
    
    populateSources(langSources)
    populateCapOptions(lang)
    populateSynthVoices(synthVoices)
}

function populateCapOptions(lang) {
    captionDropdown.innerHTML = ''
    
    const nullOpt = document.createElement('option')
    nullOpt.value = false
    nullOpt.innerText = 'None'

    captionDropdown.append(nullOpt)

    availableCaptions[lang].forEach(caption => {
        const newOpt = document.createElement('option')
        newOpt.value = caption
        newOpt.innerText = caption

        captionDropdown.append(newOpt)
    })
}

function swapCaptions() {
    const pinRT = Array.from(document.querySelectorAll('rt'));

    console.log(captionDropdown.value, capBool, (captionDropdown.value == 'false'), (captionDropdown.value && capBool == false))
    if (
        captionDropdown.value == 'false' && capBool == true ||
        captionDropdown.value && capBool == false
    ) {
        toggleRT()
    }

    pinRT.forEach(element => {
        
        element.innerText = parseAndCaption(
            element.dataset.word,
            captionDropdown.value,
            targetLang,
            element
        )
    })
}

function populateSynthVoices(voices) {
    voiceSelect.innerHTML = ''

    voices.forEach((voice, i) => {

        const newOpt = document.createElement('option')
        newOpt.value = i
        newOpt.innerText = voice.name + " (" + voice.lang + ")"
        voiceSelect.append(newOpt)
    });
}


// FUNCTIONS FOR CREATING COMPLETION OBJECTS

function genCompletionObj(textArrs) {
    
    // fetch the text arrays and generate a new 
    const newCompletionMap = genBlankCompMap(textArrs)

    let newObj = {
        'status': 'incomplete',
        'startTime': 0,
        'endTime': 0,
        'text': textArrs,
        'completionMap': newCompletionMap
    }

    return newObj
}

function genPresetObj(sectData) {
    
    const textArrs = queueToArr(sectData.text, targetLang)

    return genCompletionObj(textArrs)
}

function genFreefObj(arr) {
    
    const textArrs = queueToArr(arr, targetLang)

    return genCompletionObj(textArrs)
}

export function toggRecogAndElem(bool) {
    
    stopRecLoop()
    
    let recogSet = isRecog
    
    if(bool === true || bool === false) {
        recogSet = !bool
    }

    if (!recogSet) {

        isRecog = true
        //document.body.classList.add('active-mic')
        micBtn.classList.add('active')
        startRecLoop(1, 1, 0, targetLang)

    } else {

        isRecog = false
        //document.body.classList.remove('active-mic')
        micBtn.classList.remove('active')

    }
}

micBtn.addEventListener('click', toggRecogAndElem);

function nextFragment() {
  
    // check for the next incomplete word,
    // then check for any previous incomplete word
    // TO DO: this is broken, fix
    const thisMap = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']].completionMap[0]
    const nextIncomp = checkMapForZero(thisMap, parseInt(globCurrents['sent']) + 1)
    const prevIncomp = checkMapForZero(thisMap, 0)

    if (nextIncomp) {

        loadFrag(nextIncomp[0])

    } else if (prevIncomp) {

        loadFrag(prevIncomp[0])

    } 
}

function endQueue() {
    
    // enable language dropdown
    ffLang.disabled = false

    // turn off captions
    capBool = false
    capBtn.classList.remove('active')

    // stop speech recognition
    toggRecogAndElem(false)

    // stop the timer
    stopTimer()

    // return view to the menu
    shiftContentBlocks('menu')

    // uncheck all checkboxes for story parts
    const checkboxes = sectDiv.querySelectorAll('input[type="checkbox"]');

    checkboxes.forEach(box => {
      box.checked = false
    })

    // clear all target and utterance elements after small delay
    setTimeout(() => {
        targetColumn.innerHTML = ''
        utterTexts.innerHTML = ''
        progBtns.innerHTML = ''
    }, 275)

    // TO DO: log user progress in local storage
    // eventually transition to using backend database
}

function loadFrag(sentN){
    
    prevResult = null
    globCurrents['attempt'] = 1

    const thisCompletionObj = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']]
    const thisSentMap = thisCompletionObj.completionMap[0][sentN]
    setGlobalCurrents(null, sentN, null)
    const arr = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']].text[sentN]
    
    targetColumn.innerHTML = ''

    for (let n = 0; n < arr.length; n++){

        const targWrap = document.createElement('div')
        targWrap.classList.add('word-wrap')
        targWrap.dataset.score = thisSentMap[n]

        const newSpan = document.createElement('span')
        newSpan.id = 'target' + n
        newSpan.classList = 'one-word target'

        if (thisSentMap[n] > 0) {
            targWrap.style.background = "hsl(120, 100%, " + (100 - 75 * thisSentMap[n]) + "%)"

            if (thisSentMap[n] == 1) {
                targWrap.classList.add('correct')
            }
        }

        const text = arr[n]
        const newContent = document.createElement('ruby')
        newContent.innerText = text

        const newCaption = document.createElement('rt')
        // something weird about the boolean here, TODO: fix it idk
        if (!(captionDropdown.value == 'false')) {
            newCaption.innerText = parseAndCaption(text, captionDropdown.value, targetLang, newCaption)
        }
        if (!capBool){
            newCaption.classList.add('hide')
        }
        newCaption.dataset.word = text

        newContent.append(newCaption)
        
        // if (monocharLangs.includes(targetLang)) {

        //     const thisPin = charToPin(text)
        //     let pinWithTone = ''

        //     if (thisPin) {
        //         pinWithTone = pinNumToDiacritic(thisPin)
        //     }

        //     newContent = constructPinRT(
        //         text, pinWithTone, 'under'
        //     )

        //     if ( ! (pinyinDropdown.value == 'pinyin') ) {
        //         newContent.children[0].children[0].classList.add('hide')
        //     }

        // } else {
        //     newContent = document.createTextNode(text)
        // }
        
        newSpan.append(newContent)
        
        newSpan.addEventListener('click', synthSpeakClosure(
            text
        ))

        targWrap.append(newSpan)
        targetColumn.appendChild(targWrap)
    }
}

function loadSect(idStr) {

    // for now, the ID string will be sourceIdx_sectIndex
    // in the future, it will be a UUID
    
    const idArr = idStr.split('*')
    globCurrents['sect'] = idArr[0]
    globCurrents['sent'] = 0
    globCurrents['iter'] = idArr[1]

    const thisCompletionObj = complObjs[idStr]
    let thisSentArr = thisCompletionObj.text

    if (shuffleBool) {
        thisSentArr = myShuffle(thisSentArr)
    }

    const thisCompData = thisCompletionObj.completionMap

    populateProgressBtns(thisCompData)
    updateArrow(thisCompData[0])

    loadFrag(globCurrents['sent'])
}

function updateTargVisual(arr, delay) {
    
    const thisCompletionObj = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']]
    // highlight correct words
    const allTargs = Array.from(targetColumn.children)

    let scoreChord = extendSteps(defaultSteps['majorChordSteps'], arr.length)

    for (let i = 0; i < arr.length; i++) {

        console.log(allTargs[i].dataset.score)

        setTimeout(() => {
            switch(arr[i]) {
                case -1:
                    allTargs[i].classList.add('grayed-out')
                    break;

                case 0:
                    allTargs[i].classList = 'word-wrap'
                    break;

                default:
                    
                    if (allTargs[i].dataset.score < arr[i]) {
                        allTargs[i].style.background = "hsl(120, 100%, " + (100 - 75 * arr[i]) + "%)"

                        // TO DO: chordify oscillator beeps
                        switch(oscType.value){
                            case 'random':
                                oscBeep(200 + Math.floor(Math.random() * 300), 0.01, 0.3, 'square')
                                break;
                            case 'chord':
                                oscBeep(halfStepToHz(scoreChord[i] - ((1 - arr[i]) * 4 * Math.random()), -1), 0.01, 0.3, 'square')
                                break;
                        }

                        if (!allTargs[i].classList.contains('correct') && arr[i] == 1) {
                            allTargs[i].classList.add('correct')
                        }

                        allTargs[i].dataset.score = arr[i]
                    }
            }
        }, delay * i)
    }
}

function updateArrow(map) {

    let finishedBool = false

    const freqsNow = mapToFreqs(map)
    const percentNow = findPercent(freqsNow[0][1], freqsNow[1])
    const heightStr = 
        "calc(" + 
        (percentNow) +
        "% + " + 
        (.6 * (100 - percentNow)) +
        "px)"

    greenArrow.style.height = heightStr

    arrowPerc.innerText = Math.round(percentNow, 1) + "%"

    if (percentNow >= 100) {
        finishedBool = true
    }

    return finishedBool
}

function updateScore(n) {
    score += n
    topAwards.innerText = score

    if(!(currentUserIndex == null)) {
        userInfo[currentUserIndex].user_score = score
        saveUserDataLocally()
    }
}

function awardProgElem(awardID, awardEmote) {
    
    // create surrounding circle progress marker
    const gradCirc = document.createElement('div');
    gradCirc.classList.add('award-circle');
    gradCirc.classList.add('shadow');
    gradCirc.style.background = genStepConicGrad(['gray']);
    gradCirc.id = awardID

    // create a delete button
    const circDelete = document.createElement('div');
    circDelete.classList.add('circle-delete');
    circDelete.innerText = 'x';

    // add award emoji and delete button
    gradCirc.append(awardEmote);
    gradCirc.append(circDelete);

    // a click navigates to partially-completed round
    gradCirc.addEventListener('click', e => {

        if (e.target.classList.contains('circle-delete')) {
            console.log('attempt to delete section')

            // delete data from browser
            const parentCirc = e.target.parentElement;
            const thisDataId = parentCirc.id;
            
            console.log(`Deleting ${thisDataId} from complObjs.`);
            delete complObjs[thisDataId];

            // delete this element
            parentCirc.remove()

            // switch to different speaking practice or back to menu
            const keysCheck = Object.keys(complObjs);

            if (keysCheck.length > 0) {
                // check for different section
                loadSect(keysCheck[0]);

            } else {
                // back to menu if none
                shiftContentBlocks('menu');
            }
            
        } else {
            loadSect(gradCirc.id)
            shiftContentBlocks('game')
        }
    })

    return gradCirc
}

function togSources(str) {

    if (str == 'preset') {
        presetBool = false
    } else if (str == 'freeform') {
        presetBool = true
    }

    if (presetBool) {

        presetBtn.innerHTML = 'Preset'
        presetBool = false;
        createOpt.classList.remove('disappear');

    } else {
    
        presetBtn.innerHTML = 'Create'
        presetBool = true;
        createOpt.classList.add('disappear');

    }
}

function toggleShuffle() {
  if (shuffleBool) {
    shuffleBool = false;
    shuffleBtn.classList.remove('flip');
  } else {
    shuffleBool = true
    shuffleBtn.classList.add('flip');
  }
}

function toggleLoop() {
  if (loopBool) {
    loopBool = false;
    loopBtn.classList.remove('flip');
  } else {
    loopBool = true
    loopBtn.classList.add('flip');
  }
}

function changeTimerMode() {
  
    nextTimerMode()

    if (timerMode == 0) {

        timerBtn.classList.remove('flip')
      
        timerBtn.children[0].classList.remove('up-arrow')
        timerBtn.children[0].classList.remove('down-arrow')
        timerBtn.children[0].classList.add('x')

    } else {
        timerBtn.classList.add('flip')

        if (timerMode == 1) {
            timerBtn.children[0].classList.remove('x')
            timerBtn.children[0].classList.remove('down-arrow')
            timerBtn.children[0].classList.add('up-arrow')
        } else {
            timerBtn.children[0].classList.remove('up-arrow')
            timerBtn.children[0].classList.remove('x')
            timerBtn.children[0].classList.add('down-arrow')
        }
    }
}

function toggleFullscreen(bool) {
    if (bool) {
        fullscreenBool != bool
    }
    
    if (fullscreenBool) {
        document.exitFullscreen()
        fullscreenBool = false
    } else {
        document.documentElement.requestFullscreen()
        fullscreenBool = true
    }
}

function toggleQRTray() {
    if (!qrTrayBool) {
        qrTray.style.paddingTop = "10px"
        qrTray.style.height = "70px"
        qrTrayBool = true
    } else {
        qrTray.style.paddingTop = "0px"
        qrTray.style.height = "0px"
        qrTrayBool = false
    }
}

async function populateSources(data) {
    sourceDiv.innerHTML = ''
    sectDiv.innerHTML = ''

    data.forEach((entry) => {
        const newTitle = document.createElement('div')
        newTitle.innerText = entry.title

        newTitle.classList.add('preset-line')
        newTitle.classList.add('one-title')

        newTitle.addEventListener('click', (e) => {
            console.log('get sections for: ' + entry.id)
            populateSections(entry.id, e.target)
        })
        sourceDiv.appendChild(newTitle)
    });
}

function synthSpeakClosure(str) {
    
    return function executeOnEvent(event) {
        
        let thisSent = str
        
        if (str == 'fullSent') {
            const currArr = complObjs[globCurrents['sect'] + "*" + globCurrents['iter']].text[globCurrents['sent']]
            thisSent = currArr.join(' ')
        } 
        
        console.log(voiceSelect.value)
        synthSpeak(thisSent, synthVoices[voiceSelect.value], synthSpeed.value, synthVol.value)
        
        const prevRecog = isRecog;
        micBtn.disabled = true;
        toggRecogAndElem(false);

        synthEvent.addEventListener("end", (event) => {
            console.log(
                `Finished synthesizing utterance after ${Math.round(event.elapsedTime / 10) / 100} seconds.`,
            )

            micBtn.disabled = false

            if (prevRecog) {
                toggRecogAndElem(true)
            }
        })
    }
}

async function populateSections(id, clickedElem) {
      
    sectDiv.innerHTML = '';

    const partsData = await getSourceParts(id);
    console.log(partsData);

    partsData.forEach(entry => {
        buildSectCheckbox(entry.id, entry.text, entry.award);
    })
    
    
    const clearHighlight = document.querySelector('.title-highlight');

    if(clearHighlight) {
        clearHighlight.classList.remove('title-highlight');
    }

    if (clickedElem) {
        clickedElem.classList.add('title-highlight');
    }
}

function populateProgressBtns([arr, total]) {

    let rowTempStr = '';
    progBtns.innerHTML = '';

    for (let i = 0; i < arr.length; i++) {

        const progPart = document.createElement('div');
        progPart.classList.add('prog');
        progPart.id = globCurrents['sect'] + "*" + globCurrents['iter'] + "." + i;
        
        progPart.style.background = genCompGrad(complObjs[globCurrents['sect'] + "*" + globCurrents['iter']].completionMap[0][i]);
        progPart.addEventListener('pointerdown', e => {
            
            // on click, switch to the selected section
            // first get an array from the part's id
            const idArr = e.target.id.split('.');
            const sentId = idArr[1];

            loadFrag(sentId);

        })
        progBtns.append(progPart);

        rowTempStr += 100 * arr[i].length / total + "fr ";
    }

    progBtns.style.gridTemplateColumns = rowTempStr;
}

function buildSectCheckbox(sectId, textArr, awardStr) {

    const thisSect = sectId;
    // TO DO: add indeces to the parts and place the index number in the preview
    const preview = "- " + textArr[0];

    let preset = document.createElement('input');
    preset.classList.add('preset-check');
    preset.type = 'checkbox';
    preset.id = thisSect;

    let preLabel = document.createElement('label');
    preLabel.classList.add('preset-label');
    preLabel.htmlFor = thisSect;
    preLabel.innerText = awardStr + preview;

    let divWrap = document.createElement('div');
    divWrap.appendChild(preset);
    divWrap.appendChild(preLabel);

    divWrap.classList.add('one-part');
    divWrap.classList.add('preset-line');

    sectDiv.appendChild(divWrap);
}

function updateSpeed() {
    speedReader.innerText = synthSpeed.value;
}

function updateVol() {
    volReader.innerText = synthVol.value;
}

function showUserPage() {
    shiftContentBlocks('user');
}

function shiftContentBlocks(str) {
    playBtn.disabled = true;
    micBtn.disabled = true;
    toggRecogAndElem(false)
    
    if (str == 'user') {
        contentBlocks.style.left = "0%"
    } else if (str == 'game') {
        contentBlocks.style.left = "-200%"
        playBtn.disabled = false;
        micBtn.disabled = false;
        toggRecogAndElem(true)
    } else if (str == 'menu') {
        contentBlocks.style.left = "-100%"
    }
}

let currentUser = null
let currentUserIndex = null
let userInfo = []
if (localStorage.getItem("user_info")) {
    userInfo = JSON.parse(localStorage.getItem("user_info"))
}

function createUser() {
    inputName = userEntry.value

    // check variable to see if entered name already exists

    overwriteCheck = true
    userInfo.forEach(entry => {
        if (entry.user_name == inputName) {
            overwriteCheck = confirm("This name already exists. Would you like to overwrite? Doing so will erase all existing information on the user")
        }
    })

    // append new user info
    // TO DO: fix this code
    if (overwriteCheck) {
        userInfo.push({
            "user_name": inputName, 
            "user_score": 0, 
            "user_awards": [], 
            "user_completions": []
        })

        saveUserDataLocally()
    }
}

function saveUserDataLocally() {
    userDataString = JSON.stringify(userInfo)
    localStorage.setItem("user_info", userDataString)
}

function reloadAwards(index) {
    console.log('reconstruct Awards functions')
    //checkLength = userInfo[index].user_awards.length
}

function toggleSettings() {
    
    if (settingsMenu.classList.contains('show')) {
        settingsMenu.classList.remove('show')
        createChord(null, 1, 30, 'down')
    } else {
        settingsMenu.classList.add('show')
        createChord(null, 1, 30)
    }
}

function inchUpSound(n) {
    oscBeep(defaultFreq, 0.01, 0.3, 'square')
    defaultFreq += n
}

async function processQueries(data) {
    const fullWordlist = data

    if (urlConfigs) {
        // if (urlConfigs.fs == 'true') {
        //     createFSInteractor()
        // }
        
        if (urlConfigs.p) {
            
            togSources('preset')
            const pArr = urlConfigs.p.split('+')

            startQueue(pArr)
        }
    
        // if (urlConfigs.go == 'true') {
        //     startQueue()
        // }
    }
}

function createFSInteractor() {
    const FSdiv = document.createElement('div');
    FSdiv.classList.add('fullscreen-interaction');
    FSdiv.innerText = 'click to continue';
    FSdiv.addEventListener('click', FSwrapper(true))

    document.body.append(FSdiv);
}

function FSwrapper(bool) {
    return function executeOnEvent(e) {
        toggleFullscreen(bool);
        e.target.remove()
    }
}