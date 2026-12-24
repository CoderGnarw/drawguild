# Draw Guild

**Everybody deserves a right on being creative.**

Draw Guild is a free school of drawing and painting that runs in the browser. It starts with buying a pencil (one is enough) and goes on through lines, form, perspective, and light. Every lesson makes you draw something.

Everything is free: no paywall, no ads, no tracking, no account for learning. The code is MIT, the lessons are CC BY-SA 4.0.

[drawguild.com](https://drawguild.com)

## What's in it

- **55 lessons.** Parts Zero to Three are complete: getting started, basics, construction, form and light. Part Four (figure), Part Five (composition) and the six style tracks have their first lessons.
- **Three doors.** *Classic Art* for pencil, ink, charcoal and paint, *Digital Art* for layers, brushes and clean line art, and *Both Methods* for everything.
- **Pictures in every lesson.** Drawings and paintings by Leonardo, Dürer, Hokusai, Turner and many others, next to diagrams of our own. All of them are free to use.
- **The same structure every time.** The idea, a demonstration, something to think about, practice, a quiz, and homework with a list to check it yourself.
- **Drills that look at your line.** Line and ellipse drills measure wobble and aim. In the labs you turn boxes, move lamps, and repair a broken perspective.
- **A canvas** with layers, pen pressure, guides for exercises, undo, and PNG export. It keeps your sheet when you close the page.
- **Inkwell, the tutor.** Strict, kind, and made of rules, not a language model. It gives hints before answers and runs on your device.
- **10 equipment guides,** from zero cost to professional, and a list of what not to buy.
- **A path that fits you.** Five questions, all of them optional. Nothing is ever locked.
- **A community** with questions, a wall of drawings, structured feedback, and lesson ideas. No likes, no rankings.
- **Works offline.** After the first visit, lessons, drills, canvas, tutor, and progress need no connection. Videos and the community do.

## Run it

You need Node.js 20.9 or newer.

```sh
git clone https://github.com/CoderGnarw/drawguild.git
cd drawguild
npm install
npm run dev
```

Open <http://localhost:3000>. No settings needed. To write in the community locally, start with `AUTH_ALLOW_NAMES=1 npm run dev`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build, and running it. Offline use only works here |
| `npm run check` | Linting, types, and all tests |
| `npm run check:content` | Only checks lessons and guides |

## Put it online

**Vercel, free plan.** Import the repository and deploy. There is nothing to configure: `vercel.json` names the framework, and the school works without any environment variables.

The community needs a few extra steps, because Vercel has no permanent disk. There, posts are kept as GitHub issues.

1. Set the repository in [`lib/config/site.ts`](lib/config/site.ts) if you use a fork, and run `sh scripts/setup-labels.sh` once. It creates the labels, using the [GitHub CLI](https://cli.github.com). Now the site shows posts and links to GitHub's forms for new ones.
2. To let people post on the site itself, create a [GitHub OAuth app](https://github.com/settings/developers) with the callback `https://your-address/api/auth/github/callback`, and set `AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `GITHUB_COMMUNITY_TOKEN`.
3. Name your editors in `EDITORS`. They can answer lesson ideas with a status, and delete posts.

Pictures can't be uploaded to GitHub through its API, so on Vercel drawings are shared through GitHub's form.

**Your own server.** `npm run build && npm start`. Posts and pictures go into `.data/community`; back that folder up. All settings are explained in [`.env.example`](.env.example).

## How it's built

Next.js (App Router), TypeScript, Tailwind CSS, and MDX. No database, no paid services.

```
app/                 pages, the community's server actions, API routes
components/          interface, drills, canvas, diagrams
content/             lessons, equipment guides, glossary, and pictures.yaml with every picture's source
  fundamentals/      Parts Zero to Five
  tracks/            classic art, digital art, manga, comic, illustration, concept art, realism, color and painting
  advanced/          professional track (Phase 2)
  community/         lessons written by the community
  equipment/         classic, digital, what not to buy
docs/                lesson template, notes on the tutor
lib/
  config/            name, address, tutor name, parts, tracks, milestones
  content/           reads and checks everything in content/
  storage/           saves things on the device, or anywhere else later
  progress/          what is saved, and what is derived from it
  tutor/             TutorEngine interface and the rule-based tutor
  canvas/ geometry/  drawing engine and perspective math, without React
  community/ auth/   posts and sign-in
public/              pictures, icons and the service worker
```

Where to change things:

- **Rename the tutor or the site:** `lib/config/site.ts`.
- **Sync progress to a server:** implement `SyncAdapter` in `lib/storage/types.ts`. Today it exports and imports a file.
- **Another tutor:** implement `TutorEngine`, see [docs/tutor.md](docs/tutor.md).
- **Native apps:** `lib/canvas`, `lib/geometry`, `lib/progress`, `lib/path` and `lib/tutor` don't depend on Next.js.

## Privacy

Progress, homework, and drawings stay in the browser. There are no analytics and no third-party scripts, and the content security policy enforces that. YouTube is contacted only after someone presses play on a video, through its privacy-enhanced player. Cookies are only used to sign in to the community. The full text is on the site under *Privacy*.

An account is free forever, and only needed for the community. Later it may also be used for optional sync.

## Roadmap

**Phase 1, done.** Everything above.

**Phase 2**
- Complete professional track: portfolio, briefs, critique in a team
- More depth for classic materials: colored pencils, gouache, acrylic, and oil
- Original videos. `<Video src="…">` already plays files of our own
- More lessons for figure, composition, and every style track. The planned topics are in `lib/config/curriculum.ts` and are shown on the site as upcoming
- Optional progress sync

**Phase 3**
- Native apps for tablets and phones

Never: a paid tier, ads, tracking, or a leaderboard.

## Contribute

Fixing a typo helps. So does a whole lesson. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

Found a security problem? Please don't describe it in public. Open an issue that only says you found something, and we'll arrange a private way to talk.

## License

- **Code:** [MIT](LICENSE)
- **Lessons, guides, glossary, and diagrams** (`content/`, `components/diagrams/`): [CC BY-SA 4.0](LICENSE-CONTENT)
- **Fonts:** Atkinson Hyperlegible Next and Grenze, [SIL Open Font License](app/fonts/LICENSE-OFL.txt)
- **Pictures, icons and logo:** see [public/LICENSES.md](public/LICENSES.md). The old drawings and paintings are in the public domain
- **Embedded videos and linked pages** belong to their authors, who are named next to them.

Drawings and posts in the community belong to the people who made them.
