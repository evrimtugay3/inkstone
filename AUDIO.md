# Mandarin audio credits

The 119 MP3 files cover 72 vocabulary items, seven additional words and characters, and 40 tone samples. The app includes full recordings of each word, including 你好.

## Audio-CMN

[Audio-CMN](https://github.com/hugolpz/audio-cmn/) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez.

The app includes a selection of MP3 files from the [64k directory at commit 3b48e38](https://github.com/hugolpz/audio-cmn/tree/3b48e380c5eb5d23c1d3d815d52c182a812c81c8/64k). We renamed the files and left the recordings unchanged.

- Chen Wang recorded the 40 isolated syllables in `syllabs/cmn-{syllable}{tone}.mp3`. The app stores them as `public/audio/{syllable}{tone}.mp3`. Original recordings © 2013 Wang Chen, Lopez Hugo and Vion Nicolas, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), as credited in the embedded SWAC metadata.
- Yue Tan recorded the 78 words and characters in `hsk/cmn-{text}.mp3`. Local filenames use the lowercase hexadecimal Unicode code points separated by hyphens. For example, 学生 is `public/audio/5b66-751f.mp3`. The greeting 你好 has a separate source below.

## 你好

[Zh nǐ hǎo.ogg](https://commons.wikimedia.org/wiki/File:Zh_n%C7%90_h%C7%8Eo.ogg) by Sjors Provoost, 2011, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). We use Wikimedia Commons’ [MP3 transcode](https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7d/Zh_n%C7%90_h%C7%8Eo.ogg/Zh_n%C7%90_h%C7%8Eo.ogg.mp3), renamed to `public/audio/4f60-597d.mp3` with no audio edits.

## Playback

The app serves these clips from its own origin. For Chinese text without a recording, it can use a local Mandarin speech voice when the device provides one. The app does not send text to a speech API. The licenses above apply to their respective recordings independently of the application code.
