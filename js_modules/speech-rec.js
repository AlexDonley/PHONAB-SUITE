// import {targetLang, speechRec, setLanguage} from './speech-rec.js'

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

var audiocount = 1;

export let targetLang = 'en'

export const speechRec = new SpeechRecognition();
speechRec.interimResults = true;
speechRec.continuous = false;

export let willLoop = true

let isRecognizing = false;

speechRec.onstart = () => {
    isRecognizing = true;
};

speechRec.onend = () => {
    isRecognizing = false;
};


export function setLanguage(str) {
    targetLang = str
    speechRec.lang = targetLang

    console.log("Speech recognition set to: " + speechRec.lang)

    return str
}

export function startRecLoop(loopBool, interBool, contBool) {
    willLoop = loopBool
    
    speechRec.interimResults = interBool;
    speechRec.continous = contBool;

    // TO DO: decide later how to handle TTS punctuation
    //speechRec.unspokenPunctuation = true;
    
    if (!isRecognizing) {
        speechRec.start();
    };
}

speechRec.addEventListener("audiostart", () => {
    console.log('audio bite ' + audiocount + ' has started')
})

speechRec.addEventListener("audioend", () => {
    console.log('audio bite ' + audiocount + ' has ended')
    audiocount++
})

speechRec.addEventListener("end", () => {
    if(willLoop){
        speechRec.start();
    }
});

export function stopRecLoop() {
    willLoop = false
    
    speechRec.abort();
}