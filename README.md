# Inkstone

Inkstone is a private Mandarin study app with a separate notebook for each learner. Work through an HSK 1 or HSK 2 topic, listen to native speakers, write characters and practice the words you miss. The interface is in English with simplified Chinese, traditional forms and Pinyin. There are no ads, trackers, AI services or external study APIs.

![Inkstone in dark mode with the daily session and practice tools](docs/today-214.png)

See the [study planner](docs/planner.png), [HSK 2 course](docs/level2.png), [practice tests](docs/hsk1-tests.png), [listening exercise](docs/listening.png), [reading library](docs/library-211.png) and [sentence breakdown](docs/translate.png).

## Course progress and exam priorities in Inkstone 2.16.6

- **[Today during exam week](docs/exam-week-2166.png)** and **Study dashboard** share the same class priority. A running timed final comes first, followed by the earliest unfinished exam preparation. When a scheduled exam starts, the next one takes priority. Daily HSK practice is still available. The weekly view separates course tasks and exam preparation.
- **Progress** includes scored SIN 107 and SIN 123 work in study days, streaks, time, activity and skill trends. Mock grades count on submission. Assisted translations, excluded answers and unanswered timed questions are omitted. Older profiles retain their existing history. Reports can recover stored rounds and the last dated grade per translation or sentence-building prompt. Earlier attempts and unrecorded time cannot be reconstructed.
- **Textbook vocabulary** keeps distinct readings and meanings when opening a card, playing audio or adding lessons to My classes. Existing generated word lists are matched on read. Hand-picked lists and review histories are preserved.
- **Translate** recognizes all 150 SIN 107 model pairs in both directions, including their lesson references and word breakdowns. Use Auto, English or Chinese / pinyin to disambiguate searches. In Translation practice, choose **Exclude from score** after an unmatched typed answer to leave it ungraded.
- **Library** restores the active line, reading options and paused timer when returning from Explore in the same tab. Message comprehension questions and explanations retain speaker names.

## Study dashboard in Inkstone 2.16.5

Open **Today → [Study dashboard](docs/study-dashboard.png)** or **Notebook → My classes → Study dashboard**. The dashboard brings both textbook schedules together. Resume a timed paper or paused practice, check upcoming exams, review due items and complete daily tasks. Choose a date to browse your week. The screenshot shows sample dates and progress.

- **Unit mastery** covers 30 SIN 107 lessons and 15 SIN 123 units. A first correct recall earns half credit. Two consecutive correct answers earn full credit for an item. A miss clears its credit. Mastery includes unseen items in the denominator, while accuracy counts scored attempts. Reading tasks, assisted translations and handwriting are separate.
- **Sentence builder** offers 150 sentences. Tap words to place them, remove individual pieces or start over. Missed and unseen items come first when reopening a lesson.
- **Translation practice** checks typed Simplified Chinese against local examples and accepted variants, ignoring spacing and punctuation. Other valid translations may exist. The optional word bank is ungraded. The notebook saves scores without storing typed responses.
- **Grammar explorer** compares 15 pairs of lessons, with 60 new examples, optional pinyin, English notes, search and links to the relevant pages.
- **Final exam simulator** offers 10, 20 or 30 questions in two sections, with a 5, 10, 20 or 30 minute limit. Select books, individual lessons or an existing SIN 107 exam. The clock continues away from the page. Expired papers are graded when open or upon return. Skipped items count as misses and join smart review. A timed attempt is independent of a paused workbook round. These original practice papers do not reproduce a university exam.

## SIN 107 in Inkstone 2.16.4

Open **Notebook → My classes → Textbooks → [HSK Standard Course](docs/sin107-plan.png)**. Each volume has its own selected lesson, last page, notes and offline copy. The two books use different printed page offsets. The chapter links, grammar notes and drills follow the 149-page HSK 1 and 151-page HSK 2 editions.

- **Books** lets you resume either book, search both indexes and follow a related topic across levels. For example, HSK 1 lesson 5 on family and age connects to HSK 2 lesson 11 on comparisons. Save the lesson’s key words to a class folder or bookmark a page in the reader.
- **Set study dates** lets you study two lessons a week in order, pair one lesson from each volume by topic, or study a single lesson each week for 30 weeks. These are personal study suggestions. No school dates or exam scope are assumed. The calendar combines study tasks, reviews and timed exams. **Save week** exports an iCalendar file using local times.
- **Workbook** includes 150 original sentence questions and 249 vocabulary prompts with answer explanations. Practice a single lesson or work across its topic pair. Completed rounds schedule smart reviews separately from SIN 123, writing and flashcards.
- **Exam prep** works with either volume or a selection from both. Choose **Add exam** for a dated plan, daily practice, a mixed mock when time allows and a short warm-up. A mock contains up to 20 questions. These are practice materials independent of any official exam.

### Private SIN 107 reader files

Install PyMuPDF and Pillow separately, then run `python tools/prepare-sin107.py /path/to/level1.pdf /path/to/level2.pdf /path/to/private/textbooks`. The tool creates `sin107-1/` and `sin107-2/` with clean PDF outlines and individually verified WebP pages. Check that the PDF editions match the lesson maps in `public/sin107-1.js` and `public/sin107-2.js`. Use the same private textbook parent directory and read permissions as SIN 123. Keep these directories outside the repository, web root and image. Each book requires an authenticated session. Saving a book offline requires opting in on a private device. The full PDF is online only.

## SIN 123 practice in Inkstone 2.16.3

Open **Notebook → My classes → [SIN 123 · Final prep](docs/sin123-final.png)**. Start a round immediately, without creating folders or choosing a date. The default final covers units 1–13 and their 186 characters. The screenshot shows a sample date.

- **Exam prep** offers short practice rounds with explanations and a mixed, 20-question mock with feedback after submission. Every selected unit appears in the mock. With fewer than 20 characters the mock uses each once. These are original study exercises, independent of any official exam.
- **Set exam date** saves a personal exam with an optional time. Pick specific units, use the final preset or study all 15. The plan distributes material over the final two weeks or the remaining time, reserves a mock day when possible and ends with a short warm-up. Other folder material stays separate. Existing folder-only exams keep their original scope until edited.
- **Calendar** combines the 15-week textbook plan, exam preparation, exam times and scheduled reviews. Choose **Set study dates** to anchor the reading and writing sessions to your own calendar.
- **Workbook** covers 219 characters in 15 units with reading, pinyin, meaning, component and contextual questions. Select a unit and length, or follow the link from its study plan. Use the number keys to answer. Each explanation links to a page of the private textbook.
- **Smart review** schedules misses for the same day and correct recalls after 1, 3, 7, 14, 30 and 60 days. Switch to **Final only** to narrow the scope. Only completed rounds update this schedule. Handwriting remains independent.

One unfinished round per profile can be resumed. The latest 120 completed rounds are retained. Reopen recent answers or retry missed characters. Progress syncs with the notebook and is included in backups. Use the regular offline download for the exercises and separately save the textbook for offline page links.

## SIN 123 in Inkstone 2.16.2

Open **Notebook → My classes → [Textbooks](docs/sin123-plan.png)**. The first course pairs SIN 123 Chinese writing with *Chinese with Me · A Chinese Character Course Book (I)* by Chen Yi, Peking University Press.

- The suggested schedule gives each of 15 units one week. Choose **Set dates** to add calendar dates and a Today reminder, or work at your own pace. Each week links to radicals, exercises, writing grids and the relevant part of the answer key.
- Select a character for its reading, meaning and first lesson page. Flashcards use matching notebook entries. **Add week to My classes** creates a folder and adds missing entries. Handwriting covers characters with local stroke data.
- The reader labels both PDF and printed pages. The introduction starts on PDF 7 and unit 1 starts on PDF 18. Search 229 indexed characters by hanzi, pinyin or English gloss. Search covers the index and unit names, not the full scanned text.
- Tap the bookmark to save a page, then open the notebook icon to edit the note. Use the settings panel for page color, class markings and a printable PDF. Use the arrow keys, swipe on a fitted page, or enter a PDF page number. Double-click to zoom.
- Reading position, bookmarks, notes, study dates and tasks belong to the learner's notebook. On a private device, enable **Settings → Download for offline use**, then select **Save book offline** on the plan to download the page images separately (about 36 MB). The printable PDF requires an online session.

### Private textbook installation

The scan, annotations and rendered pages are excluded from Git, the Docker image and the default offline pack. To prepare a privately supplied copy of this edition, install PyMuPDF and Pillow in a separate Python environment and run `python tools/prepare-sin123.py /path/to/scan.pdf /path/to/private/textbooks`. The tool checks the page count and geometry and creates a new `sin123/` directory. Verify the printed page offsets and marked pages against `public/textbook-pages.js` before installing. Supply the resulting directory as `textbooks/sin123` next to the study database, or set `INKSTONE_TEXTBOOKS` to its absolute parent directory outside the public tree. Allow read access for the application user. Page requests and byte ranges on the PDF require a signed-in session.

## My classes in Inkstone 2.16.1

Open **Notebook → My classes**. The Folders tab shows weekly materials and the next three exams. Use Course guides to explore the SIN study guides or start a folder. Open **[Exams](docs/exams-2161.png)** to view the calendar and schedule.

- Pick a date to see every exam on that day, then select **Add exam**. You can also choose **Add another exam** from an existing plan.
- Start time is optional and uses local time. Timed exams appear in order, followed by those without a time. If two exams start together, a warning appears and you can still save both. Edit or delete each independently.
- Today links to the plans for the nearest upcoming exam day within the two-week window. Search can find an exam by its time. Older backups without times still work.

## Guided learning in Inkstone 2.16

Open **Learn → [Guided learning](docs/path-216.png)**. HSK 1 has 30 units and HSK 2 has 20. Start anywhere or follow the suggested order. Each unit introduces ten words from the current HSK lists. Every five units form a chapter. The sequence and 50 short readings were written for Inkstone and are independent of any particular textbook. The existing courses, topic lists and practice tools remain available under Free study.

1. **[Vocabulary](docs/unit-216.png)**. Recall the meaning before revealing the English translation. Compare the example sentence and rate the card. The rating updates the same schedule as Flashcards.
2. **Grammar and listening**. Study a pattern, work through a gap question and identify three recorded words. Replay at normal or slow speed.
3. **[Reading](docs/dialogue-216.png)**. Read the passage, optionally reveal Pinyin and English and answer a comprehension question. The 50 passages contain 192 lines. Missed reading checks are available in the Mistake Notebook.
4. **Writing and [speaking](docs/speaking-216.png)**. Watch the strokes, trace and write from memory, or self-check on paper. Choose a word, listen and repeat it aloud. Optional microphone takes stay on the device and are discarded when you leave the step. Speaking is self-assessed. Writing errors stay separate from the Mistake Notebook.
5. **[Results](docs/results-216.png)**. Answer 10 questions in a unit quiz or 20 at a chapter checkpoint. Scores of 8/10 and 16/20 respectively pass. Earlier learning activities do not affect the score. Review individual errors, repeat a quiz or study the unit again. The best result stays on the path.

**Smart review** brings up to four questions from earlier units into a new lesson, prioritizing unresolved mistakes before due cards. The selection stays fixed during a lesson. Today, Learn and Progress link to the next step. Answers, course progress and scores sync with the learner’s notebook, work with the offline download and are included in backups. Screenshots use a test profile.

### Proposed web release · 2.17

Conversation practice would build on the guided readings with short everyday scenarios. Choose a role, follow a model dialogue and try your lines again with less help. Revisit difficult phrases in a dedicated review round.

## Learning insights in Inkstone 2.15

Open **Progress** for five views of your own study history. All five work with the offline download. Screenshots show simulated activity.

- **[Report](docs/report-215.png)** compares the last 7, 30 or 365 local days, including today, with the preceding period of equal length. Switch the chart between attempts, study time and completed readings. Choose a date to see its calendar entry. A day with a completed reading counts even without an exercise. Each title counts once per day. Only timed readings add to study time.
- **[Skills](docs/skills-215.png)** shows first-try accuracy and active time for each skill. Expand Words to compare flashcard directions separately. Accuracy changes appear in percentage points after five attempts in each period. If older skill details are missing, the comparison is marked incomplete and changes are hidden.
- **[Calendar](docs/calendar-215.png)** shows activity by month and across the past year. Select a day to see completed readings, practice and scheduled cards. Overdue reviews appear under today. Start up to 12 due cards in one round. Arrow keys move between dates and Page Up and Page Down change the month.
- **[Words](docs/mastery-215.png)** filters by HSK level, topic, saved or personal words and study status. Forgotten words have a miss after an earlier success in that direction. At-risk cards are due with estimated recall below 90%. Open a word to see the schedule or practice a specific direction.
- **[Exams](docs/exams-215.png)** groups saved HSK 1 and HSK 2 reports by level, test scope and timing mode. Compare accuracy and time per question by section or question type. Skips count against accuracy but do not count as repeated wrong answers. Open the original report or practice the relevant part.

**Next practice** prioritizes unresolved items with repeated misses. A correct first try clears the corresponding mistake. Writing remains separate from the Mistake Notebook. The review queue, streak and study-day totals use the same rules on Today and Progress.

## Today, practice and search in Inkstone 2.14

- **Today** shows your plan, the last seven days of activity, cards due and unresolved mistakes. A recorded attempt or a completed reading counts towards your streak. A streak through yesterday stays visible until the end of today. Review up to 12 due cards at once.
- **[Continue learning](docs/resume-214.png)** opens your current practice test, latest unfinished story, one flashcard round and one other multi-question exercise. Daily study has its own button. Timed tests keep running. In a round, each grade saves the next question along with the original order and missed items. Confirm before replacing a partially graded round. Discarding it keeps your grades. One-off questions and reading warm-ups leave both rounds intact.
- **[Practice](docs/practice-214.png)** groups activities by skill, review and exams. The suggested activity uses your recent first attempts. Star activities to put them on Today. **Customize** lets you add, reorder or remove up to six shortcuts, including Translate, My classes and My plan. The list syncs with your notebook.
- **[Search Inkstone](docs/search-214.png)** opens with the magnifying glass, `/`, `Ctrl+K` or `⌘K`. Try `學生`, `xue2sheng1` or `student`. Search also covers individual story lines, grammar examples, lessons, class notes, exam plans and tools. Use the arrow keys and Enter to open a result, or Esc to close. Searches run locally and work with the offline download.
- Pages use short CSS transitions that respect reduced motion. The build prepares Brotli and gzip versions of scripts and styles. The offline download verifies decoded files, and the server streams large files from disk.

## My classes in Inkstone 2.13

Open **Learn → My classes** or **Notebook → [My classes](docs/classes-213.png)**. Pick a course shortcut or select **New folder** and choose **Other course**. Each folder has a week number, a title and optional textbook and unit fields. The five SIN shortcuts offer optional 12-word starter lists curated for practice. The examples are independent of the university’s syllabus.

- **Vocabulary** links existing notebook cards across multiple folders. You can include words already tagged for that course and week. Unlinking a word or deleting a folder leaves its notebook card and review history intact. Deleting a folder removes its class notes.
- **Class notes** saves as you type. Search the folder list by course, title, week, textbook, unit or note text. Classes and exams sync with the learner’s notebook and are included in JSON backups and offline study.
- **Import list** reads the first worksheet of an XLSX file, UTF-8 CSV, TSV or pasted text locally. Use up to 1,000 words and a 2 MiB file. The file stays on the device. Only the words you confirm and their folder assignments enter notebook sync. Use Hanzi alone for unambiguous words already in the notebook. For new cards include Hanzi, Pinyin and English. Example, Translation and Note are optional. Download the CSV template for column names. Check flagged rows before you import. Existing cards keep their original text.
- **Add exam** schedules a quiz, midterm, final or other assessment. Include all weeks of a course or select specific folders. If the last selected folder is deleted or moved to another course, the plan covers all remaining weeks of the original course. The [study plan](docs/exam-plan-213.png) runs for up to 14 calendar days including exam day. Practice reading, active recall, a mixed run and a final warm-up. Recent errors and due words take priority. Today links to each plan on the nearest exam day alongside daily study. Counts reflect distinct words practiced across the selected folders on that date, using recent flashcard and dictation history.
- **[Print & export](docs/worksheet-213.png)** previews Hanzi tracing sheets and vocabulary lists. Choose **Print or save as PDF** and select a printer or the device’s PDF destination. Use portrait A4 or Letter with browser headers and footers off. **Anki cards** downloads a UTF-8 TSV for Basic notes. Identical Hanzi share one front with all included meanings and readings on the back.

## Speaking practice and Translate 2.0 in Inkstone 2.12

Open **Practice → [Speaking practice](docs/speaking-212.png)** to work with 149 individual [recorded lines](VOICES.md) across ten sets. Adjust playback speed, repeat a line three times or follow a link from a listening transcript. **Explore** opens the current line in Translate.

- **Repeat** plays the model on demand. Listen first, then say the line. Hide the pinyin and English hints for a harder round.
- **Shadow** starts the model when recording begins. Use headphones so the microphone picks up your own voice.
- **[Roleplay](docs/roleplay-212.png)** lets you take either side of 32 exchanges. Answer your partner from the English cue or reveal the Mandarin first. Switch speakers to restart the dialogue.
- **Record** requests microphone access for a take of up to 30 seconds. Listen to both voices, compare waveforms and follow the rise and fall of the two pitch curves. Each curve uses that voice’s median pitch and spans its own detected speech. Time excludes leading and trailing silence. Pauses count internal gaps of at least 250 ms. Estimated syllables per second assume you read the whole prompt, counting one syllable per Chinese character. Background noise can affect these estimates. Inkstone assigns no pronunciation grade.
- Takes are temporary and stay in memory on the device. Delete one, replace it or leave the exercise to discard it. Speaking practice never uploads takes to Recording Studio or adds mistakes to your notebook. You can practice without recording.

**[Translate](docs/translate-212.png)** recognizes more course sentences and two-way patterns for plans, destinations, directions, prices and requests. Try *Where is the nearest library?* or 我明天下午要去图书馆学习。 Select a word for its part of speech, examples, classifiers, related words and opposites when available. **Speak** opens a matched recording in Speaking practice. Unknown sentences fall back to dictionary and grammar help. Full sentence translations depend on the bundled examples and patterns.

- **Pinyin** converts Chinese or pinyin into tone marks and numbers. Try `ni3 hao3` or `nǚ’ér`. Unmarked syllables default to neutral tone 5. Outside the matched sentences, double-check characters with multiple readings.
- **Paste** only reads the clipboard when you press it. **Keep** or Enter retains up to 20 lookups for this learner in the current browser tab. Use Shift+Enter for a new line. Remove one query, clear history or sign out to forget it. **Save sentence** adds the sentence to the synced notebook.
- Both tools work with a completed offline download. Recording needs microphone permission and a browser that supports local audio capture.

## Library 3.0 in Inkstone 2.11

Open **Library → New · 50** for 10 HSK 1 stories, 15 HSK 2 stories, five diaries and letters, five message threads, five campus readings and ten [history and culture readings](CULTURE.md). The short stories include two new [chapter books](docs/chapters-211.png), *The red bird* and *A birthday trip*. Each chapter has its own vocabulary, reading position and three questions.

The 83 graded readings now use all 500 syllabus entries at their respective levels. The reader distinguishes the two meanings of each of 点, 过 and 花. **Discover** prioritizes an unfinished text, then recommends books based on familiar vocabulary. It suggests the next unread chapter in a series.

- **Learn words** opens a short flashcard session before reading. It includes up to eight unfamiliar words and prioritizes previous misses and bookmarks.
- **[Parallel](docs/parallel-211.png)** puts English beside the Chinese text. Pinyin, large text and audio remain available. The [message reader](docs/chat-211.png) distinguishes the two speakers.
- **Reading activity** tracks consecutive days and shows where each HSK entry occurs. Mark a text as read to count the day. Previous completions count toward words seen in context. Streaks begin with recorded completions in 2.11.
- **Time reading** starts an optional stopwatch. It pauses for audio, pop-ups and hidden tabs. Select **Finish timed read** to save a sample. Speed uses Chinese characters per minute across the last five samples. One sample per title per local day is retained. Times under five seconds, above 600 characters per minute or over three hours count as a completion without a speed sample.

## Grammar and HSK 2 in Inkstone 2.10

Open **Learn → [Grammar](docs/grammar-210.png)** for 34 HSK 1 lessons and 55 HSK 2 lessons. Search by pattern, English, Chinese or pinyin. Each lesson has two examples with optional pinyin and a note on common mistakes. The 445 exercises cover matching a meaning, filling a gap, correcting a sentence, choosing what to say and arranging words in order.

Try all five exercises in a lesson or work on just one. **Mixed practice** draws from the current filter and prioritizes mistakes. The daily plan and Mistake Notebook can return to the exact question. Previous grammar results count toward the matching exercise in each lesson.

**Practice → Practice tests → HSK 2** now offers ten original papers, random mocks, a [readiness estimate](docs/hsk2-readiness.png) and official resources. See [Practice tests](#practice-tests) for the format and scoring.

## Adaptive study in Inkstone 2.9

Open **Today → [Edit plan](docs/adaptive-plan.png)** to choose a level, duration and focus. Listening includes human recordings, dictation and tones. Reading brings Library comprehension checks into the session. Balanced rotates skills and looks at up to 16 recent first tries per skill in the last 120 attempts. After four tries, a skill below 80% can get extra practice. The preview shows the mix before you save.

- **Daily reviews** include due cards from earlier levels and your own notebook. Today and Daily mix share a limit of 10 new words by default. Choose 0, 3, 5, 10, 15 or 20. Manual decks remain available, and learning a new word there counts toward the shared limit. A started plan keeps its place and settings for the day.
- **[Flashcards](docs/flashcards-29.png)** track Chinese to English, English to Chinese, listening to meaning, Chinese to Pinyin and Pinyin to Chinese independently. Mixed sessions select a direction per card. Reveal the answer to see the next interval for each grade. Expand an example for optional Pinyin or the review summary for the five most recent ratings. [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) runs locally with a target retention of 90% and a ten-minute retry. [License notices](public/vendor/fsrs.LICENSE.txt) ship with the app.
- **[Progress](docs/review-forecast.png)** shows seven calendar days of reviews. Today includes overdue cards. At-risk cards are due with estimated recall below 90%. A practice suggestion uses unresolved mistakes and first tries during the selected period. Screenshots use simulated study data.
- **Mistake Notebook** keeps unresolved items independently of the 3,000-attempt activity window. The same card direction must succeed to clear a miss. Handwriting stays in Progress. Correcting a personal word preserves its reviews, deck membership and study history.
- **Existing notebooks** keep legacy due dates in the Chinese-to-English direction. Older attempts with no recorded direction appear separately in the accuracy breakdown. New ratings start recall estimates. Expired log entries that were already gone before the upgrade cannot be recovered.

## Studying

- **Today** starts with a five-minute balanced HSK 1 session. Open **Edit plan** to choose HSK 1 or 2, set a goal of 5, 10, 15 or 20 minutes and focus on listening, reading, grammar or vocabulary. The preview updates as you choose. Due reviews come first, followed by saved and unseen words at your level. Practice draws on recent mistakes and the session’s vocabulary. Your choices and place sync across devices. Once you answer the first question, plan changes take effect the following day.
- **Learn** groups vocabulary into 28 HSK 1 topics and 16 HSK 2 topics. Explore 89 grammar lessons and five introductory study guides. The HSK 2 course links to 55 grammar lessons, 42 sentence-building exercises, dialogues and handwriting practice. Hide Pinyin or meanings, play a list, bookmark words or save your selection as a deck.
- **Library** offers 125 readings, from short HSK dialogues to illustrated stories with Mandarin narration. Return to a bookmarked line, preview words, save a sentence or check your understanding with three questions per book.
- **Translate** matches Chinese and English course examples and beginner sentence patterns. For unfamiliar Chinese it segments the text and shows individual definitions. Look up simplified or traditional characters, English words, or Pinyin with or without tones. The dictionary loads locally when first used. Input stays in the browser. Saving a word or sentence adds it to the synced notebook.
- **Practice** offers five flashcard directions and a mixed mode, single and paired tones, dictation, stroke order and sentence building. Confusing words compares 15 pairs of similar characters and 10 pairs of words in context. Flashcards put the translation first. Use Space to reveal and 1–4 to rate. After revealing, swipe left for Again or right for Good. Again schedules a ten-minute retry. Hard, Good and Easy use the card’s review history.
- **Mistake Notebook** groups unresolved misses by skill. A successful first try clears the item. Pen exercises, including handwritten dictation, count toward writing statistics only.
- **Notebook** supports simplified and traditional characters, Pinyin and English search. Add examples and class notes or create a new deck from your results. Open Saved sentences to rebuild a line from its words.
- **Progress** shows active study time, first tries by skill, difficult topics, HSK coverage and a year of activity. Individual answers cover the last 3,000 attempts. From version 2.15, older answers roll into daily totals by skill and card direction without storing prompts, answers or word IDs. Earlier daily totals remain available, but missing details from past versions cannot be reconstructed. Active time starts with v2 and counts the time a completed question was visible, capped at five minutes per question.

The [HSK 3.0 syllabus](https://www.chinesetest.cn/hsk) and the [legacy HSK 2.0 list](https://admin.chinesetest.cn/userfiles/file/HSK/HSK-2015.xlsx) share 146 headwords at Level 1. Inkstone includes all 300 current Level 1 entries, 200 additional Level 2 entries and the full 150-word legacy Level 1 list. The course has 503 cards including three supplementary words. Another 480 vocabulary cards come from the Library and leave the two course lists unchanged. Different senses of 点, 过 and 花 have independent bookmarks, notes and review schedules. The handwriting picker includes the 246 Level 1 and 125 Level 2 recognition characters and the 100 writing characters shared across both levels. Lessons are independent practice materials.

All course vocabulary has bundled [recordings](AUDIO.md). Twenty-five compound clips combine recordings by the same speaker. Personal additions may use a locally installed Mandarin voice. In Record and compare, microphone access begins only on request. Your recording stays in browser memory and is discarded on closing the panel.

## Reading in Inkstone

**Discover** reopens your last unfinished book or offers a short starter story. Browse picture books, Chinese culture, chapter books and everyday life, or try one of three picks from your current HSK level. **All books** searches English, Pinyin and Chinese across titles and passages. Filter by collection or level and sort by reading time, title or familiar vocabulary. **My shelf** separates books in progress, bookmarks and finished readings.

![The illustrated Library and featured reading](docs/library-211.png)

- **[Preview words](docs/preview.png)** counts distinct vocabulary items. Successful flashcard reviews count as familiar until a rating of Again. A saved word or a writing score alone does not count. Review just the unfamiliar words or make a deck. Open a Library word to jump to its source line. The HSK breakdown shows course membership separately from your review history.
- **[Read and listen](docs/reader.png)** lets you switch pictures, Pinyin, English and larger text on or off. Choose normal or slower playback. The 12 [Storybooks Canada editions](BOOKS.md) have 110 illustrated pages with native Mandarin narration. Switch to **Word audio** to follow individual words. The eight [LIDA Stories editions](DAILY.md) have 58 illustrated pages and use local word recordings. The [pronunciation credits](PRONUNCIATION.md) document 301 direct clips and 178 adaptations assembled from human speech. The assembled clips can sound more deliberate.
- **[Chinese culture](docs/culture.png)** includes 22 original readings with [background notes and sources](CULTURE.md). Follow three festivals in *A year at Grandma’s*, explore traditional tales and idioms, or read about Confucius, Li Bai and Su Shi. *The bookshop* is a four-part series from the original collection.
- **Graded readers** includes 36 HSK 1 readings and 47 HSK 2 readings. Starter, Core and Stretch are editorial reading bands. Estimated reading time uses 70 Han characters per minute. Each of the 375 questions points back to a line in the reading.

## Recording Studio in Inkstone 2.8

Open **Practice → [Recording Studio](docs/recording-studio.png)** with the studio owner profile. Other learners see **Exam audio coverage** and can practice questions with full or partial recordings. The 20 papers have 450 listening questions and 897 spoken lines. The [seven bundled excerpts](VOICES.md) cover four whole questions and part of three others. Remaining lines play the existing course word clips. Recording progress is independent of study progress.

1. In **Speakers**, start with the [bilingual audition request](public/mandarin-demo.txt). It covers all seven listening formats. The pilot combines Test 1 from both levels, with 45 questions and 89 lines. Export a CSV with roles, IDs and context or a Chinese reading script for one speaker. By default the export skips lines already in review or released.
2. Agree on permission for private listening and offline copies before recording. Invite a speaker with a revocable seven-day link for one role and assignment. Share it privately. The guest can use the recording page without a study key. Studio invitations, uploads and reviews require a connection.
3. In **Record**, check the mic, record one line or import an audio file. For a batch, name files by line ID or read a sequence in order with two seconds of silence between lines. Check the split before uploading. A mismatched count needs correction.
4. In **Review**, listen to drafts and approve or reject each take. Withdrawing a release restores bundled playback. Re-download offline study materials to pick up new releases. Disconnected devices can retain earlier copies until they reconnect.

Self-paced listening offers 0.75×, 0.9×, 1× and 1.15× playback. Timed papers keep their two-play limit and normal speed. In answer review, replay each turn with Pinyin and English. **Shadow** lets you hear your voice alongside the prompt. These practice recordings stay in browser memory. **Mistake Notebook → Listening mistakes** brings together missed exam and listening set questions.

For a private deployment, set `INKSTONE_STUDIO_ADMIN` in the app container environment to a single existing numeric profile ID using a private Compose override. Management is disabled when the setting is absent. Back up `study.studio.sqlite` separately alongside `study.sqlite` in the data volume. Keep both outside the web root and source control. Only approved takes are eligible for offline study. Studio drafts, invitation credentials and speaker submissions stay out of the repository.

## Listening sets in Inkstone 2.7

Open **Practice → [Listening sets](docs/listening-sets.png)** or follow the link from Practice tests. Ten sets contain eight questions each. The 80 questions have their own records in Progress. They do not change scores, readiness estimates or active attempts on the 15 exam papers.

| Listening material | Questions | Audio |
| --- | ---: | --- |
| Sentences | 32 | Complete Mandarin sentences from AISHELL-3 |
| Short exchanges | 16 | Two separate readings paired into a short conversation |
| Dialogues | 16 | Two speakers in Wen-Hua Teng’s Chinese Dialogues, with 69 individually replayable turns |
| Story excerpts | 16 | Library readings by Zhuo Sun |

**[Study](docs/spoken-dialogue.png)** lets you listen before revealing the transcript. Follow the highlighted line, play it on its own, slow it to 0.75× or speed it up to 1.25×. Choose **Play twice** to repeat aloud during the pause. Save a line to **Notebook → Saved sentences** for later. Matching sentences in Translate and vocabulary examples also offer recorded playback.

**Start quiz** unlocks three choices after the first full play. Check the correct answer, read the Chinese, pinyin and English, or replay a particular speaker. Each answer saves independently. The set card shows your latest answers and lets you continue with unanswered questions. Review misses in the Mistake Notebook.

The [recording credits](VOICES.md) cover the 51 AISHELL-3 speakers and the University of Texas at Austin dialogues. The new files add about 5 MB to the offline download. These listening sets are separate from the recordings on the practice papers.

## Practice tests

Open **Practice → Practice tests** and choose HSK 1 or HSK 2. You can take a full paper, practice one skill or focus on a single part. The 20 papers contain 1,000 original questions based on the [HSK 1](https://www.chinesetest.cn/HSK/1) and [HSK 2](https://www.chinesetest.cn/HSK/2) test outlines.

| Level | Papers | Listening | Reading | Writing | Timed full test |
| --- | ---: | ---: | ---: | ---: | ---: |
| HSK 1 | 10 | 20 | 20 | — | 35 min |
| HSK 2 | 10 | 25 | 25 | 10 | 55 min |

![HSK 1 test selection with ten papers and a section timeline](docs/hsk1-tests.png)

**HSK 1** covers all 300 syllabus entries as focus words across 400 questions. Papers 04–08 emphasize family and everyday life, times and dates, food and shopping, school and university, and travel and directions. Papers 09 and 10 combine topics.

**HSK 2** covers all 200 additional entries across 600 questions. The progress tracker keeps the Level 2 meanings of 点, 过 and 花 separate from their Level 1 meanings. Existing test numbers and question identifiers stay the same.

**[Random mock exam](docs/hsk1-random.png)** draws 40 of 400 HSK 1 questions or 60 of 600 HSK 2 questions in the same proportions as a numbered paper. It keeps shared choice banks together, favors topics and words that are underrepresented in that mix, and gives recent questions lower priority. The notebook saves the exact selection and order. Answer review and retries use the original question IDs. A random attempt does not mark any numbered paper as completed.

**[Exam readiness](docs/hsk1-readiness.png)** estimates a score out of 200 for HSK 1 or 300 for HSK 2 using up to five recent full exams at the selected level. It includes timed, self-paced and random exams. Only the first encounter with each question in that sample counts. Skipped answers count as misses, and part weights follow the number of questions in the exam. Choose a weaker part to practice it. The vocabulary and completed paper counters use up to 30 saved reports per level. Coverage measures which focus words you have answered questions about, regardless of accuracy. Search **Words to cover** by character, pinyin or English to open a word card or practice the relevant part.

**[Official resources](docs/hsk1-resources.png)** links to the sample paper, listening track, simulation and syllabus on the Chinese Tests Service Website for [HSK 1](https://www.chinesetest.cn/HSK/1?type=3) and [HSK 2](https://www.chinesetest.cn/HSK/2?type=3). These materials require a connection and open on the provider's site. External scores stay there.

**Timed practice** gives HSK 1 learners 12 minutes for listening, 3 minutes to review answers without audio and 20 minutes for reading. Earlier attempts keep their original clock. [HSK 2](docs/hsk2-tests.png) allows 17 minutes for listening, 3 for review, 25 for reading and 10 for writing. Moving to the next skill locks previous answers. Timers keep running when you leave. If a deadline passes, reopen the attempt to continue or see the result. Each audio prompt can start twice.

**Self-paced practice** allows unlimited playback and navigation between skills. Both modes support flags, an answer sheet and optional pinyin. Use A–F or 1–6 to choose answers and the arrow keys to navigate. The player identifies full recordings, mixed audio and word audio.

**HSK 2 writing** begins with five [missing components](docs/hsk2-components.png). Then use a pinyin clue to complete five sentences with a single simplified character. [Draw with a finger or pen](docs/hsk2-writing.png) or use a Chinese keyboard. Inkstone compares stroke shape, direction and order on the device. This check is approximate. Review your drawing alongside the model after submission. The notebook saves a compact set of stroke coordinates with each drawn answer and syncs it like other answers.

**Results** show accuracy, explanations and a breakdown by skill and part. Unanswered questions count as misses. Full results show an estimated score with each skill worth 100 points. The practice targets are 120 out of 200 for HSK 1 and 180 out of 300 for HSK 2. Official scoring may differ. Retry mistakes or create a deck from focus words. Writing mistakes stay in the report and do not enter the Mistake Notebook.

Each learner keeps one active attempt and up to 30 reports per level, with space reserved for the latest five full papers at each level. Enable offline study before disconnecting to keep working with the bundled recordings. Reconnect to sync saved answers and reports.

## Dictionary

The [CC-CEDICT contributors](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) provide the Chinese–English dictionary through MDBG under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The bundled snapshot contains 125,576 entries. See the [dictionary notice](public/vendor/cedict-NOTICE.txt) for source, date and license details. The app formats Pinyin, ranks results and selects likely word boundaries in a background worker. A word can have several meanings and readings. Check the individual entries when the context is ambiguous.

## Offline study

Sign in on a **private device**. Choose **Settings → Download for offline use** and wait for confirmation before disconnecting. The app caches lessons, licensed books and illustrations, credits, the dictionary, fonts, recordings and a browser-local copy of the notebook. Anyone using this browser profile can access that copy during the session. Offline access expires with the login session. A disconnected device cannot learn about a server-side revocation until it reconnects.

Changes sync when the app reconnects. Independent edits with a shared base can merge automatically. If the same note, exercise or active attempt has conflicting edits, keep the exported backup before loading the server copy. On updates the app verifies cached media before reusing it. A missing, expired or mismatched copy requires a new download. Settings also offers JSON export and import, including v1 backups. Signing out requires a connection and removes downloaded study data. Clearing browser storage manually can erase unsynced edits.

## Running a private instance

Use Node.js 24 for the React and TypeScript client and Python 3.13 for the HTTP service. Production uses Docker Compose behind an HTTPS reverse proxy. Set the origin to the exact public origin without a trailing slash, and preserve the Host header.

1. Run `python create_key.py` once. On Linux, run it as the deployment user with permission to make the digest readable by container UID 10001. Store the contents of `private/access.txt` in a password manager, then remove that plaintext file. Only the digest is mounted into the container.
2. Put `INKSTONE_ORIGIN=https://study.example` and `PROXY_NETWORK=your_proxy_network` on separate lines in `.env`. Replace both examples. The network must already exist and include the reverse proxy.
3. Run `docker compose up -d --build`. Proxy the study hostname to `inkstone-study:8080`. No host port is published.
4. Open the site and paste the private key. Anyone with the key can access the same notebook. There is no public sign-up.

### Independent profiles

For multiple learners, put one `<profile-id>:<sha256-hex>` entry per line in the private verifier file. Use a unique positive integer ID and an independent random access key for each person. Keep each ID stable when rotating keys or reordering the file. The original single digest and existing database map to ID 1. New IDs start empty. Recreate the app container after changing the file.

Each learner has separate notes, decks, progress and sync revisions. To switch on the same device, sync first, then choose **Settings → Sign out** and enter the other key. The browser keeps one active profile at a time. Earlier offline copies without a profile identifier must be downloaded again.

SQLite persists in the `study` volume. Updates check the last saved revision. If two devices have incompatible edits, the app offers to export the unsaved changes before loading the server copy. Login sessions expire after 30 days or when the container restarts. To revoke access, replace the digest with a newly generated one and recreate the container. Keep backups and keys outside git.

## Local development

Install the dependencies and build the client from the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm test
python -B -m unittest -v test_server test_profiles test_studio
python create_key.py
python preview.py
```

Open [localhost](http://localhost:8080/) and use the key from the private directory. Run the build again after client edits. The preview stores its own local database. It does not connect to a production service.

## Sources and credits

- The [course timetable](https://www.dtcf.ankara.edu.tr/wp-content/uploads/sites/356/2026/09/Sinoloji-2026-2027-Egitim-Ogretim-Yili-Guz-Yariyili-1.pdf) and open course outlines informed the five course topics.
- The vocabulary and interaction design draw on [Awesome Chinese Learning](https://github.com/thomashirtz/awesome-chinese-learning), [Namaste China](https://github.com/oshriyaa/Chinese_Language_Learning_Frontend_Flutter) and [HanziGuide](https://github.com/yorickreum/hanziguide).
- [Hanzi Writer](https://github.com/chanind/hanzi-writer) is provided with its MIT notice. The local adaptation includes event cleanup, touch cancellation and an ES module export. [Stroke data](https://github.com/chanind/hanzi-writer-data) is a subset of the Make Me a Hanzi data, distributed with [the Arphic licence](public/vendor/ARPHICPL.TXT).
- [Illustrated story credits](BOOKS.md), [daily life readings](DAILY.md), [culture notes](CULTURE.md) and [Library word audio](PRONUNCIATION.md) cover the new reading collection. Screenshots feature cropped illustrations from [I like to read!](https://storybookscanada.ca/stories/zh/0087/) by Wiehan de Jager ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)) and [Food](https://lidastories.net/uk/stories/zh/0018/) by Sara Sahar Haidari ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- [Recording credits and licences](AUDIO.md) and [illustration provenance](ARTWORK.md). The fonts and Lucide icons have notices under [public/vendor](public/vendor).
