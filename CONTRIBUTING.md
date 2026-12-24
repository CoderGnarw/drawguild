# Contributing

You don't have to be a master. One step ahead of somebody else is enough, and you still remember what was hard.

- [Fix something small](#fix-something-small)
- [Write a lesson](#write-a-lesson)
- [Write an equipment guide](#write-an-equipment-guide)
- [How we write](#how-we-write)
- [Code](#code)
- [Branches and pull requests](#branches-and-pull-requests)
- [Rights](#rights)

## Fix something small

Every lesson and guide has an "Edit" link at the bottom. It opens the text on GitHub, where you can suggest a change in the browser. You don't need to install anything, and you don't need to ask first.

## Write a lesson

**1. Pitch it.** Post the idea under [Suggest a lesson](https://drawguild.com/community/submit-lesson). What will people be able to do afterward, and what do they draw? An editor answers. This saves you from writing something that already exists.

**2. Copy the template.** Take the two files from [`docs/lesson-template`](docs/lesson-template) and put them into the right folder, named after the lesson:

| Folder | `track` |
| --- | --- |
| `content/community` | `community`, with your name in `author` |
| `content/tracks/<style>` | `manga`, `comic`, `illustration`, `concept-art`, `realism`, `color-painting` |
| `content/fundamentals/<part>` | `fundamentals`, with the folder name in `part` |
| `content/advanced` | `advanced` |

Start with a community lesson. They are labeled with your name, and good ones can move into the core later.

**3. Write it, and draw it.** Do your own homework on paper before you send it in. You'll find out that step four is missing.

**4. Check it.** `npm run check:content` names the file and tells you what's wrong. `npm run dev` shows the lesson at `/learn/<slug>`.

### What every lesson has

No lesson is only for reading. The order is fixed, and a test checks it.

| Section | In the file | What it does |
| --- | --- | --- |
| The idea | `<Concept>` | Why it matters, with at least one `<Why>` |
| Follow | `<Demonstration>` | Steps in writing, with a diagram or a video |
| Think | `<Think>` | One or two questions to answer *before* the solution |
| Practice | `<Practice>` | Something to draw, on the page or on paper |
| Quiz | `quiz:` | At least two questions |
| Homework | `homework:` | A drill and something of their own, with a list of three to seven points to check |
| Tutor | `tutor:` | Tips, typical mistakes, hints in three steps |
| Resources | `resources:` | Links to others, always with their source |

A lesson may take five minutes or an hour. If it needs more, make two.

### Frontmatter

| Field | |
| --- | --- |
| `title` | Up to 80 characters |
| `slug` | The address. Lowercase, with dashes, and never changed later |
| `description` | What people can do afterward, up to 220 characters |
| `track`, `part` | See above |
| `kind` | `lesson` (default) or `challenge` |
| `medium` | `digital`, `classic`, or `both` |
| `level` | `beginner`, `intermediate`, `advanced`, or `pro` |
| `duration` | Minutes without homework |
| `order` | Position within its part or track |
| `prerequisites` | Slugs of lessons that help. They are advice, never a lock |
| `skills` | At least one of `habits` `line` `ellipse` `form` `construction` `perspective` `texture` `observation` `value` `light` `figure` `composition` `design` `color` |
| `tags` | Extra words for the search |
| `gear` | Slugs of equipment guides that matter here |
| `picture` | The cover in the list of lessons, a name from [`content/pictures.yaml`](content/pictures.yaml) |
| `author` | Your name. Required for community lessons |
| `resources` | `type` (`video` `forum` `article` `book`), `title`, `url`, `source`, `license`, and a `note` if it helps |
| `quiz`, `homework`, `aiTutor` | `<file>.yaml#quiz`, `#homework`, and `#tutor` |

Unknown fields are rejected, so a typo can't go unnoticed.

### Tags you can use in the text

| Tag | |
| --- | --- |
| `<Fig name="box-faces">Caption</Fig>` | One of our diagrams. All names are in `components/diagrams` |
| `<Pic name="durer-hands">Caption</Pic>` | A drawing or painting. All names are in [`content/pictures.yaml`](content/pictures.yaml). The maker is shown on its own |
| `<Pics>` | Around two `<Pic>` tags, to compare them side by side |
| `<Video id="…" title="…" by="…" note="…" />` | A YouTube video. `src="/videos/…"` plays one of our own |
| `<Why q="…">` | A question with an answer to open |
| `<Predict q="…" options={["…", "…"]} answer={0}>` | Guess first, then see the explanation. Counting starts at 0, and the options are shuffled |
| `<Reflect q="…">` | An open question with our answer to compare |
| `<Term id="…">word</Term>` | Explains a word from `content/glossary.yaml` |
| `<Watch>` | A warning. At most one per lesson |
| `<Deeper title="…">` | Theory for people who want it, closed by default |
| `<PracticeCanvas guide="…" />` | A canvas. Guides: `lines` `ellipses` `boxes` `one-point` `two-point` `shading` `thirds` `grid` |
| `<LineDrill />` `<EllipseDrill />` `<BoxLab />` `<FixTheBox />` `<PerspectiveLab points={2} />` `<CylinderLab />` `<ContourLab />` `<IntersectionLab />` `<LightLab form="ball" />` `<ValueSort />` `<ValueMatch />` `<Timer title="…" steps={…} />` | The drills. Try them in the practice room |

Lines between an opening tag and its text stay empty, otherwise Markdown inside isn't recognized.

### Pictures and videos

- **Diagrams** are SVG in `components/diagrams`, so they stay sharp and work offline. Blue is construction, red is a correction or the thing to look at, dark is the drawing. If you can't draw SVG, attach a sketch to your pull request and somebody will help.
- **At least three pictures or diagrams per lesson,** outside of closed answers. A picture belongs next to the sentence that it proves. If a question is about a picture, the picture comes first.
- **Drawings and paintings** are in `public/art`. There are over a hundred, so look there first. To add one, follow the three steps in [`public/LICENSES.md`](public/LICENSES.md).
- **Captions say what to look at,** and only what is really there. "Look at the bent fingers" is good. "A masterpiece" isn't.
- **Videos** should be free to watch, calm, and made by the person who uploaded them. Watch them to the end.

### What editors look at

1. Can a beginner do this alone, with a pencil and printer paper?
2. Is each point of the list visible in the drawing? "The far edges come closer together" is. "It looks convincing" isn't.
3. Does the text say what goes wrong, and what to do then?
4. Is it true? Do captions and pictures match?
5. Is it yours, or is the source named and the license compatible?

Expect questions. They are about the lesson, not about you. A lesson usually needs one or two rounds.

## Write an equipment guide

Guides are single `.mdx` files in `content/equipment/classic`, `digital`, or `not-to-buy`. Take [`paper.mdx`](content/equipment/classic/paper.mdx) as a model.

- **Four tiers, always:** `zero`, `budget`, `mid`, `pro`. Each with `pick`, `why`, and `cost`. The first one has to work, honestly.
- **What lasts comes first.** Explain what makes a good eraser before you name one. Brands and prices belong in the tiers.
- **`reviewed`** is the day somebody last checked the parts that go out of date. Change it only if you did.
- **Say what not to buy,** and why. Bluntly, but about products, not about people who own them.
- **No affiliate links,** no free samples, no sponsors.
- **Any technique that needs paid software** also needs a way to do it with a free program.
- **Tips from the community** go into `communityTips` with `tip` and `by`. They are shown separately from our own advice. Only real tips from real people.

## How we write

Strict, warm, short. Like a good teacher who has twenty people in the room and likes all of them.

| Not like this | Like this |
| --- | --- |
| Great job! You're amazing! | The lines are straight. Now look at the ellipses, they're pointed at the ends. |
| As everybody knows, … | Leave it out |
| Simply draw a cube in perspective. | Draw a Y. Those are the three edges of the nearest corner. |
| You failed to converge the lines. | The far edges move apart. Extend them with a ruler, then you see which one is off. |
| It is important to note that ellipses … | Ellipses … |

- Say what's wrong, and then right away what to do. One without the other isn't feedback.
- Never make fun of a beginner. The jokes are about pencils.
- Don't say *just*, *simply*, *obviously*. If it were obvious, nobody would be reading.
- Talk to people as "you". Short sentences. Everyday words.
- Explain terms at first use, or put them into the glossary.
- Use numbers: "ten boxes, five minutes" instead of "practice a lot".
- Don't promise anything. No "in 30 days", no "secret".
- American spelling. Metric units.

This applies to feedback in the community, too: what works, then what to try next. About the drawing, never about the person. Editors remove insults, and people who keep insulting others.

## Code

```sh
npm install
npm run dev
npm run check   # before every pull request
```

The structure is described in the [README](README.md#how-its-built). A few rules:

- **No tracking, no external scripts, no paid services.** The content security policy blocks them anyway.
- **Everything for learning works offline and without an account.**
- **Nothing is locked, nobody is ranked.**
- **Only `lib/storage` saves things on the device,** so that sync can be added later.
- **Mouse, finger, pen, and keyboard.** Drawing itself needs a pointer. Everything else has to work from the keyboard, sliders included.
- **Fewer dependencies are better.** If twenty lines do it, write twenty lines.
- **Colors** are the few in `app/globals.css`. Check both light and dark.

Larger changes: please open an issue first.

## Branches and pull requests

`main` is what's online. Work on a branch and open a pull request:

| Branch | For |
| --- | --- |
| `lesson/<slug>` | A lesson |
| `guide/<slug>` | An equipment guide |
| `fix/<what>` | A correction |
| `feature/<what>` | Something new in the app |

- One topic per pull request.
- Commit messages say what changes: `Add lesson on drawing hands`.
- The check has to be green, and one editor has to agree.
- New lessons and visible changes get a line in [CHANGELOG.md](CHANGELOG.md).

## Rights

You keep the rights to your work. By contributing, you agree to publish lessons, guides, and diagrams under [CC BY-SA 4.0](LICENSE-CONTENT) and code under the [MIT License](LICENSE).

Only send in what you made yourself or what has a compatible license. Other courses may inspire you, but don't copy their texts, pictures, or exercise sheets. Name what inspired you under `resources`.
