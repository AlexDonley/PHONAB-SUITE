import { 
    constructHorRT
} from '../../js_modules/ruby-text.js';
import { 
    charToPin, parseAndCaption
} from '../../js_modules/universal-phonics.js';
import { fillMaxFontSize } from '../../js_modules/resize-text.js';
import { urlConfigs, urlQuerToDict } from '../../js_modules/url-query.js';
import { synthEvent, synthSpeak, getVoicesForLang } from '../../js_modules/speech-synth.js';

const highLight         = document.querySelector('#highLight');
const fullText          = document.querySelector('#fullText');
const glossEntries      = document.querySelector('#glossEntries');
const textSelector      = document.querySelector('#textSelector');
const highlightSelector = document.querySelector('#highlightTypes');
const textNames         = document.querySelector('#textNames');

const highlightListen   = document.querySelector('#highlightListen');
const lefthandListen    = document.querySelector('#lefthandListen');
const growHLBtn         = document.querySelector('.grow.one');
const shrinkHLBtn       = document.querySelector('.shrink.one');
const growGlossesBtn    = document.querySelector('.grow.two');
const shrinkGlossesBtn  = document.querySelector('.shrink.two');

const menuBtn           = document.querySelector('.menu.gloss-btn');
const clearHighlightBtn = document.querySelector('.de-highlight.gloss-btn');
const clearGlossesBtn   = document.querySelector('.clear.gloss-btn');
const flipGlossesBtn    = document.querySelector('.flip.gloss-btn');

let engSynths = await getVoicesForLang('en-US');
let zhSynths = await getVoicesForLang('zh');

highlightListen.addEventListener('click', () => {
    const readText = highLight.innerText;

    if (readText.length > 0) {
        const voicePicker = Math.floor(Math.random() * engSynths.length);
        
        synthSpeak(readText, engSynths[voicePicker], 0.2, 1.0);

            synthEvent.addEventListener("end", (event) => {

            console.log(
                `Finished synthesizing utterance after ${event.elapsedTime / 1000} seconds.`,
            )
        })
    }
});

lefthandListen.addEventListener('click', () => {
    
    const leftWords = Array.from(document.querySelectorAll('#glossEntries .en-text'), el => el.innerText);
    const readText = leftWords.join(' ');
    console.log(readText)
    
    if (readText.length > 0) {
        const voicePicker = Math.floor(Math.random() * engSynths.length);
        
        synthSpeak(readText, engSynths[voicePicker], 0.2, 1.0);

            synthEvent.addEventListener("end", (event) => {

            console.log(
                `Finished synthesizing utterance after ${event.elapsedTime / 1000} seconds.`,
            )
        })
    }
});
growHLBtn.addEventListener('click', changeTextSize(4, 'fullText'));
shrinkHLBtn.addEventListener('click', changeTextSize(-4, 'fullText'));
growGlossesBtn.addEventListener('click', changeTextSize(4, 'glossEntries'));
shrinkGlossesBtn.addEventListener('click', changeTextSize(-4, 'glossEntries'));

menuBtn.addEventListener('click', toggleMenu);
clearHighlightBtn.addEventListener('click', dehighlightText);
clearGlossesBtn.addEventListener('click', clearGlosses);
flipGlossesBtn.addEventListener('click', flipGlosses);

let totalGlosses = 0;
let currentIdx = -1;
let text_size = 20;
let gloss_size = 40;
let menuTog = true;

const availableGlosses = [
    'apple', 'hungry1', 'hungry3',
    'tangled1', 'tangled2', 'new_tangled2', 'joseph1', 'joseph2', 
    'pay_it1', 'pay_it2', 'sick1', 'sick2', 'work', 
    'fly', 'busytown1', 'busytown2', 'busytown3', 'busytown4',
    'busytown5', 'busytown6', 'halloween', 'christmas', 'children', 'dragonboat'
]
const sessionKeys = Object.keys(sessionStorage)

let translated = []
const punctuation = ".…,!?:;'\"/(){}[]~`|-—_+=@#$%^&*"
let currentSentences;


function loadTextOptions() {
    
    const allGlosses = availableGlosses
    
    sessionKeys.forEach((key) => {
        if (key.substring(0, 6) == "entry_") {
            allGlosses.push(key.substring(6))
        }
    })
    
    allGlosses.forEach(item => {
        const newOption = document.createElement('option')
        newOption.setAttribute("value", item)
        newOption.innerText = item

        textNames.append(newOption)
    })
}

loadTextOptions()
const jsonDataPath = "../../data/gloss_json/"

if (urlConfigs) {
    if (urlConfigs.gl) {
        if (urlConfigs.gl === 'demo') {
            // Set demonstration gloss here
            getSentenceJSON("sick1");
        } else {
            getSentenceJSON(urlConfigs.gl);
        };
    };

    if (urlConfigs.hl) {
        const highlightType = urlConfigs.hl;
        const highlightSelect = document.querySelector('#highlightTypes');
        highlightSelect.value = highlightType;
    };
};


function getSentenceJSON(name) {
    const keyIndex = sessionKeys.indexOf("entry_" + name)
  
    if (keyIndex >= 0) {
        
        const userString = sessionStorage.getItem("entry_" + name)
        console.log(userString)
        currentSentences = JSON.parse(userString)

        clearAll()
        setSentence(currentSentences)
        toggleMenu()

    } else {
        fetch(jsonDataPath + name + ".json")
        .then(res => res.json())
        .then(data => {
            currentSentences = data
            
            if (name == "new_tangled2") {
                console.log("new sentence system")
                newLoadText(currentSentences)
            } else {
                setSentence(currentSentences)
            }
            
            toggleMenu()
            currentIdx = -1
        })
    }
}

function newLoadText(dictArr) {
    clearAll();

    dictArr.forEach((set, n) => {
        const newSpan = document.createElement('span')
        newSpan.innerText = set.text
        
        if (!(set.type == "punct")) {
            
            newSpan.id = "n" + n;

            newSpan.dataset['disp_idx'] = set.disp_idx[0];
            newSpan.dataset['lex_idx'] = set.lex_idx[0];

            newSpan.classList.add('lex');
            switch (highlightSelector.value) {
                case "default":
                    newSpan.classList.add(set.pos);
                    break;
                case "montessori":
                    newSpan.classList.add(set.pos, "montessori");
                    break;
                case "three-tone":
                    if (set.pos == 'noun' || set.pos == 'verb') {
                        newSpan.classList.add(set.pos)
                    }
                    break;
            }
        }
        
        fullText.append(newSpan)
        fullText.innerHTML += "<span> </span>"
    })

    fullText.append(document.createElement('br'))
    fullText.append(document.createElement('br'))
    fullText.append(document.createElement('br'))
}

function setSentence(arr){
    clearAll();
    
    arr.forEach((set, n) => {
        const newSpan = document.createElement('span')
        newSpan.innerText = set.english
        
        if (!punctuation.includes(set.english)) {
            
            newSpan.id = "n" + n;
            newSpan.classList.add('snip');
            switch (highlightSelector.value) {
                case "default":
                    newSpan.classList.add(set.pos);
                    break;
                case "montessori":
                    newSpan.classList.add(set.pos, "montessori");
                    break;
                case "three-tone":
                    if (set.pos == 'noun' || set.pos == 'verb') {
                        newSpan.classList.add(set.pos)
                    }
                    break;
            }
        }
        
        fullText.append(newSpan)
        fullText.innerHTML += "<span> </span>"
    })

    fullText.append(document.createElement('br'))
    fullText.append(document.createElement('br'))
    fullText.append(document.createElement('br'))
}

window.addEventListener('mousedown', (e) => {
    // console.log(e.target);

    const checkClass = e.target.classList;

    if (checkClass.contains('snip')) {
        const targetIndex = e.target.id.substring(1);
        
        highlightTranslate(targetIndex);
    };

    if (checkClass.contains('lex')) {
        const targetIndex = e.target.getAttribute('data-disp_idx');
        //console.log(targetIndex);
        
        newHighlightTranslate(targetIndex);
    };

    if (checkClass.contains('menu-background')) {
        toggleMenu();
    };

    if(checkClass.contains('entry')) {
        
        if(checkClass.contains('new')) {
            checkClass.remove('new')
        } else {
            checkClass.add('new')
        }
    }

    if(checkClass.contains('go')) {
        getSentenceJSON(textNames.value)
    }
});

function newHighlightTranslate(idx) {

    console.log(idx);
    const elems = [...document.querySelectorAll('[data-disp_idx]')].filter(el => el.dataset.dispIdx == idx);

    elems.forEach(elem => {
        console.log(elem.id.substring(1));
        elem.classList.add('color');
    })
}

function highlightTranslate(idx) {
    currentIdx = idx;
    const targetWord = currentSentences[idx].english;

    fillMaxFontSize(highLight, targetWord, 15);

    let translation_check = targetWord.toLowerCase() + "_" + currentSentences[idx].chinese;
    console.log(translation_check);

    if (!translated.includes(translation_check)) {
        addGloss(idx);
        translated.push(translation_check);
    }

    const pickElement = document.querySelector("#n" + idx);
    if (!pickElement.classList.contains('color')) {
        pickElement.classList.add('color');
    }
}

function addGloss(n) {
    const newEntry = document.createElement('div');
    newEntry.classList = 'entry new draggable';
    newEntry.id = 'gloss' + totalGlosses;
    //newEntry.setAttribute("draggable", true)
    
    const engDiv = document.createElement('div');
    const engArr = currentSentences[n].english.split(' ');

    engArr.forEach((word) => {
        const engToZhu = parseAndCaption(word.toLowerCase(), 'Zhuyin', 'en');

        if (engToZhu) {
            const newZhuyin = constructHorRT(
                word + ' ',
                engToZhu,
                'under',
                'en-text',
                'en-cap'
            );
            engDiv.append(newZhuyin) ;
        } else {
            const wordSpan = document.createElement('span');
            wordSpan.classList.add('en-text');
            wordSpan.innerText = word + ' ';
            engDiv.append(wordSpan);
        }
    })
    
    engDiv.classList.add('word', 'left-hand');
    
    newEntry.append(engDiv);

    const engCaptToggle = document.createElement('button');
    engCaptToggle.classList = 'material-symbols-outlined';
    engCaptToggle.innerText = 'visibility_off';
    engCaptToggle.addEventListener('click', (e) => {
        const clickedElem = e.target;
        toggleCaption(clickedElem, 'en-cap');
    });

    const zhCaptToggle = document.createElement('button');
    zhCaptToggle.classList = 'material-symbols-outlined';
    zhCaptToggle.innerText = 'visibility_off';
    zhCaptToggle.addEventListener('click', (e) => {
        const clickedElem = e.target;
        toggleCaption(clickedElem, 'pin-text');
    });

    newEntry.append(engCaptToggle);
    newEntry.append(zhCaptToggle);

    const chinDiv = document.createElement('div');

    const chineseArr = currentSentences[n].chinese.split('');
    console.log(chineseArr);

    chineseArr.forEach(char => {
        const thisPin = charToPin(char);
        
        if (thisPin) {
            const newPinyin = constructHorRT(
                char,
                parseAndCaption(char, 'Pinyin', 'cmn-Hant'),
                'under'
            )
            chinDiv.append(newPinyin) ;
 
        } else {
            chinDiv.append(char);
        }
    })
    
    chinDiv.classList = 'word chinese';    
    newEntry.append(chinDiv);
    
    const prevNew = document.getElementsByClassName('new');
    if (prevNew[0]){
        prevNew[0].classList.remove('new');
    }

    const dragHandle = document.createElement('div');
    dragHandle.classList.add('drag-handle');

    const dragSpan = document.createElement('span');
    dragSpan.classList.add('material-symbols-outlined');
    dragSpan.innerText = 'drag_indicator';
    dragHandle.append(dragSpan);
    
    dragHandle.addEventListener('mousedown', () => {
        console.log('mouse down');
        newEntry.setAttribute('draggable', true);
        newEntry.classList.add('dragging');
    })

    dragHandle.addEventListener('touchmove', (e) => {
        console.log('handle touch move:' + e.targetTouches[0].pageY);
        newEntry.classList.add('dragging');
        rearrangeGlosses(e.targetTouches[0].pageY)
    })

    dragHandle.addEventListener('mouseup', () => {
        console.log('mouse up');
        newEntry.setAttribute('draggable', false);
        newEntry.classList.remove('dragging');
    })

    newEntry.addEventListener('dragend', () => {
        console.log('drag end');
        newEntry.setAttribute('draggable', false);
        newEntry.classList.remove('dragging');
    })

    newEntry.addEventListener('touchend', () => {
        console.log('touch end');
        newEntry.setAttribute('draggable', false);
        newEntry.classList.remove('dragging');
    })

    newEntry.append(dragHandle);

    glossEntries.prepend(newEntry);
    totalGlosses++;
}

glossEntries.addEventListener('dragover', e => {
    
    e.preventDefault()
    rearrangeGlosses(e.clientY)
})

function rearrangeGlosses(userY) {
    const afterElement = placeDraggedElement(userY) 

    const currentDrag = document.querySelector('.dragging')

    if (afterElement == null) {
        glossEntries.appendChild(currentDrag)
    } else {
        glossEntries.insertBefore(currentDrag, afterElement)
    }
}

function placeDraggedElement(y) {
    const draggableElements = [...document.querySelectorAll('.draggable:not(.dragging)')]

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect()
        const offset = y - box.top - box.height/2
            if (offset < 0 && offset > closest.offset){
                return { offset: offset, element: child}
            } else {
                return closest
            }

    }, {offset: Number.NEGATIVE_INFINITY}).element
}

function changeTextSize(n, str) {
    
    return function () {
        const thisElem = document.querySelector('#' + str);
        
        if (str == 'fullText') {
            text_size += n;
            if (text_size < 0) {
                text_size -= n;
            }
            
            thisElem.style.fontSize = text_size + "pt";

        } else if (str == 'glossEntries') {
            gloss_size += n;
            if (gloss_size < 0) {
                gloss_size -= n;
            }

            thisElem.style.fontSize = gloss_size + "pt";
        }
    }
}

function clearAll() {
    highLight.innerText = ''
    fullText.innerText = ''
    clearGlosses()
}

function clearGlosses() {
    glossEntries.innerHTML = ""
    translated = []
}

function flipGlosses() {
    for (var i = 1; i < glossEntries.childNodes.length; i++){
        glossEntries.insertBefore(glossEntries.childNodes[i], glossEntries.firstChild);
    }
    
    const allBig = document.getElementsByClassName('new')
    Array.from(allBig).forEach(element => {
        if (element){
            element.classList.remove('new')
        }
    })
}

function toggleMenu() {
    if (menuTog) {
        menuTog = false
        textSelector.classList.add('hide')
    } else {
        menuTog = true
        textSelector.classList.remove('hide')
    }
}

function dehighlightText() {
    const highlighted = document.querySelectorAll('.color')
    
    Array.from(highlighted).forEach((el) => {
        el.classList.remove('color')
    })
}

function toggleCaption(clickedElem, targetTag) {
   
    const parentElem = clickedElem.parentElement;
    const nestedRTs = parentElem.querySelectorAll('rt.' + targetTag);
    const noCaption = nestedRTs[0].classList.contains('show');

    if (!noCaption) {
        nestedRTs.forEach(rt => {
            rt.classList.add('show')
            clickedElem.innerText = 'visibility'
        })
    } else {
        nestedRTs.forEach(rt => {
            rt.classList.remove('show')
            clickedElem.innerText = 'visibility_off'
        })
    }
}

document.addEventListener('keydown', function(event) {
    switch (event.key) {
        case "ArrowUp":
        case "PageUp":
        case "ArrowLeft":
            clearGlosses();
            break;
        case "ArrowDown":
        case "PageDown":
        case "ArrowRight":
            event.preventDefault();
            nextSnip();
            break;
        case "b":
            flipGlosses();
            break;
    }
});

function nextSnip() {
    currentIdx++
    while (
        !document.querySelector('#n' + currentIdx) 
        && currentIdx < Array.from(fullText.children).length * 2 + 1
    ) {
        currentIdx++
    }

    if (currentIdx < Array.from(fullText.children).length * 2 + 1) {
        highlightTranslate(currentIdx)
    }
}

// document.addEventListener('touchstart', () => {
//     console.log('touch start')
// })
