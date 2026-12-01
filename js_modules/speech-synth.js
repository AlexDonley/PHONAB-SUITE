// import { synthSpeak } from './js/speech-synth.js'
import { toggRecogAndElem } from "../pages/speak_up/speak_up.js";

export function synthSpeak(str, voice, speed, vol = 1.0, micBtn, isRecog) {
    
    const synth = window.speechSynthesis
    const synthUtter = new SpeechSynthesisUtterance(str);
    micBtn.disabled = true;

    synthUtter.voice = voice;
    synthUtter.lang = voice.lang;
    synthUtter.rate = speed;
    synthUtter.volume = vol;

    // SpeechSyn is currently synthSpeaking, cancel the current synthUtter(s)
    if (synth.speaking) { 
        synth.cancel();
    }
  
    synth.speak(synthUtter);
  
    synthUtter.addEventListener("end", (event) => {
        console.log(
            `Finished synthesizing utterance after ${event.elapsedTime / 1000} seconds.`,
        )

        micBtn.disabled = false

        // TO DO: this solution is a clunky, can it be handled without imports?
        if (isRecog) {
            toggRecogAndElem(true)
        }
    })
}

export function getVoicesForLang(langTag) {
    // Some platforms (e.g. Android) report tags like "en_US", so normalize them
    const normalize = (tag) => tag.toLowerCase().replace(/_/g, "-");
    const target = normalize(langTag);

    const filterVoices = (voices) =>
        voices.filter((voice) => {
        const lang = normalize(voice.lang);
            // "en" matches "en-US", "en-GB", etc.; "en-US" matches only "en-US"
            return lang === target || lang.startsWith(target + "-");
        });

    return new Promise((resolve) => {
        const synth = window.speechSynthesis;
        const voices = synth.getVoices();

        if (voices.length > 0) {
            resolve(filterVoices(voices));
        } else {
            synth.addEventListener(
                "voiceschanged",
                () => resolve(filterVoices(synth.getVoices())),
                { once: true }
            );
        }
    });
}