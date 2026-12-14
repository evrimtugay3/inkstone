# Inkstone

A personal Mandarin notebook for the first semester of Sinology. Learn a few words from class, listen for their tones and practice writing the characters from memory.

![Inkstone home screen with a daily study session and practice options](docs/inkstone.png)

## Studying

- **Today** picks up to five words and adds a listening question, a sentence and a writing exercise. A session can continue on another signed-in device.
- **Courses** introduces phonetics, handwriting, syntax, sentence patterns and Sinology through short guided examples.
- **Practice** offers flashcards, four-tone listening rounds, guided stroke order and sentence building. Try Again keeps a separate list of missed skills.
- **Notebook** supports Hanzi, English and pinyin search. Add a word or attach a course, week number and class notes to an existing one.
- **Progress** shows first attempts, a seven-day activity chart and vocabulary coverage. Export or import a JSON backup from Data & account.

The starter selection includes 72 words, 20 sentences to build, eight Sinology concepts and 106 characters with stroke data. The [HSK 3.0 syllabus](https://www.chinesetest.cn/hsk) tags cover 59 level-one words and 12 level-two words. The measure word 杯 is also included. These are independent study examples, not a complete exam syllabus or an official university course.

Inkstone has no ads, analytics, AI features or external learning services. All starter vocabulary has local recordings. Unrecorded personal entries can use a Mandarin voice installed on the device. The web app can be added to the home screen. An internet connection is required for sign-in, lessons and sync.

## Running a private instance

Use Node.js 24 for the React and TypeScript client and Python 3.13 for the HTTP service. Production uses Docker Compose behind an HTTPS reverse proxy. Set the origin to the exact public origin without a trailing slash, and preserve the Host header.

1. Run `python create_key.py` once. On Linux, run it as the deployment user with permission to make the digest readable by container UID 10001. Store the contents of `private/access.txt` in a password manager, then remove that plaintext file. Only the digest is mounted into the container.
2. Put `INKSTONE_ORIGIN=https://study.example` and `PROXY_NETWORK=your_proxy_network` on separate lines in `.env`. Replace both examples. The network must already exist and include the reverse proxy.
3. Run `docker compose up -d --build`. Proxy the study hostname to `inkstone-study:8080`. No host port is published.
4. Open the site and paste the private key. Anyone with the key can access the same notebook. There is no public sign-up.

SQLite persists in the `study` volume. Updates check the last saved revision. If two devices edit the same version, the app offers to export the unsaved changes before loading the server copy. Login sessions expire after 30 days or when the container restarts. To revoke access, replace the digest with a newly generated one and recreate the container. Keep backups and keys outside git.

## Local development

Install the dependencies and build the client from the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm test
python -B -m unittest -v test_server
python create_key.py
python preview.py
```

Open [localhost](http://localhost:8080/) and use the key from the private directory. Run the build again after client edits. The preview stores its own local database. It does not connect to a production service.

## Sources and credits

- The [course timetable](https://www.dtcf.ankara.edu.tr/wp-content/uploads/sites/356/2026/09/Sinoloji-2026-2027-Egitim-Ogretim-Yili-Guz-Yariyili-1.pdf) and open course outlines informed the five course topics.
- The vocabulary and interaction design draw on [Awesome Chinese Learning](https://github.com/thomashirtz/awesome-chinese-learning), [Namaste China](https://github.com/oshriyaa/Chinese_Language_Learning_Frontend_Flutter) and [HanziGuide](https://github.com/yorickreum/hanziguide).
- [Hanzi Writer](https://github.com/chanind/hanzi-writer) is provided with its MIT notice. The local adaptation includes event cleanup, touch cancellation and an ES module export. [Stroke data](https://github.com/chanind/hanzi-writer-data) is a subset of the Make Me a Hanzi data, distributed with [the Arphic licence](public/vendor/ARPHICPL.TXT).
- [Recording credits and licences](AUDIO.md) and [illustration provenance](ARTWORK.md). The fonts and Lucide icons have notices under [public/vendor](public/vendor).
