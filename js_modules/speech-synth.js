// import { synthEvent, synthSpeak, getVoicesForLang } from './js/speech-synth.js'

export const synth = window.speechSynthesis
export let synthEvent = new SpeechSynthesisUtterance('hello');

export function synthSpeak(str, voice, speed, vol = 1.0) {
    
    synthEvent = new SpeechSynthesisUtterance(str)

    synthEvent.voice = voice;
    synthEvent.lang = voice.lang;
    synthEvent.rate = speed;
    synthEvent.volume = vol;

    // SpeechSyn is currently synthSpeaking, cancel the current synthEvent(s)
    if (synth.speaking) { 
        synth.cancel();
    }
  
    synth.speak(synthEvent);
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