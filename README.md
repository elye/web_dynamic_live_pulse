# Pulse

A real-time audience app for live word clouds, multiple-choice polls, quizzes, true-or-false questions, two-truths-and-a-lie rounds, peer praise prompts, ranking exercises, slider estimates, many-option grids, live Q&A, 100-point allocations, 2x2 grid placements, open responses, and title-and-description slides. Built with React, TypeScript, Vite, Express, and Socket.IO.

## Run Locally

Requires Node.js 22.18+ and npm (the tests use native TypeScript stripping). Tested on Node.js 24.

```sh
npm install
npm run dev
```

Open http://localhost:5173. The command starts Vite and the live server together. If 5173 is occupied, use the next port printed by Vite. The API and WebSocket server use port 3001; stop any conflicting process or change the backend port and Vite proxy together.

## Host a Session

1. The app opens on **My sessions**. Open the editable four-question check-in to enter the studio, or create a session from the template library.
2. Edit questions, answer choices, and correct quiz answers. In a question's **More settings**, enable **Required question** to require an answer from anyone who has not responded, including late joiners. After a non-scoring required question has been presented, late joiners answer it before returning to the current live question; multiple required questions are answered in presentation order. The presenter and participants see a **Required** indicator above the question; players who have not answered must complete it before continuing. Marking a scoring question as required automatically switches it to **Don't show** with a warning to prevent answer leaks to late joiners. Selecting another show mode clears Required. This does not change the presenter's slide. Duplicate, reorder, or delete questions and select a slide mood. Reorder by dragging a question's card in the question rail to a new position (drag handle on the right), or use the up/down arrows in the question details panel. Reordering is disabled while a session is live.
3. Select **Present live** to open the welcome screen. The QR code, room code, and selectable participant URL are always visible beside the live participant roster. Use the copy icon to copy the URL, or select the field to copy it manually.
   Select **Start questions** when everyone is ready. Participants wait in the welcome lobby until then. During the session, use **Copy link** beneath the slide's QR code, or open **Invite audience**, to share the participant URL. A brief toast confirms when a link is copied; if clipboard access is blocked, select the displayed link to copy it manually.
   Before presenting, switch **Ask for names** to **Nameless session** in the studio toolbar if you want Pulse to assign each participant a unique name-like label. The welcome lobby then shows only the number of people who have joined.
4. Participants visit `/join`, enter the room code, and submit one response per question. Named sessions ask for a display name; nameless sessions assign a unique generated name automatically. The participant console shows `✨` beside an assigned name, and the player can click it to replace the generated name once at any time while the session is active.
5. Pause or reopen voting, **Reset question** to clear its responses and let players answer again (other questions and scores from them are untouched), reveal results, and advance questions. After **End session**, the Results page has **Restart session**, which hosts the same questions again in a new room with a new code. Each correct quiz or true-or-false answer earns up to 1,000 points: the faster the answer, the more points. Multi-answer quizzes award partial credit (see below).
6. End the session to view the summary and leaderboard. Each question shows how many distinct participants responded out of those who had access to it, including late arrivals who can catch up on required questions. Export aggregated responses to CSV before stopping the server or starting another room.

While a session is live, select **Invite audience**, then **Generate co-host link** to invite a backup presenter. The link is copied automatically; if clipboard access fails, copy it from the displayed field. The co-host opens the special link in presenter mode and can use the session controls at the same time as the main host. The host studio shows a **Co-host joined** indicator while the co-host is connected. Generate the invite from **Invite co-host** on the initial check-in screen or from **Invite audience** later. Co-hosts can also enter full-screen presentation mode. In full screen, this status sits in the slide's footer beside the Pulse branding, without covering content or reducing the slide size. Only one co-host can be connected at once; generating a replacement link is disabled while one is connected. Keep the link private because it grants presenter controls. If the main host leaves, the connected co-host can continue the session and receives the same results report when the session ends. Ending the session invalidates the invite link; reopening it shows **No session active**.

### Slide look: dark mode and background image

Use the studio toolbar above the slide preview and the footer under it to style the slides. The look applies to the live presentation, the welcome lobby, and full screen.

- **Dark mode:** select the moon icon (**Switch slides to dark mode**) in the toolbar; the sun icon switches back. The choice is saved with the session and included in JSON exports (`"dark": true`), so imports restore it.
- **Slide mood:** pick one of the colored swatches in the footer.
- **Background image:** select **Image** in the footer and choose a picture. The image replaces the mood color on the question slides and on the welcome lobby, so people see it while they join. Select **Change image** to swap it, or the **x** button to remove it. The image is kept only until you reload the page and is not included in JSON exports, so the wash level is not saved either.
- **Wash:** once an image is set, the **Wash** slider (0 to 100) controls how strongly a light or dark veil covers it. Raise it if text is hard to read; lower it to show more of the picture.
- **First screen / Last screen:** once an image is set, turn on **First screen** to open the live session with the picture alone, with no wash and no text. Select **Next** (or press the right arrow in full screen) and it fades into the welcome lobby, where people join. Turn on **Last screen** to add one more step after the podium (or after the last question when nothing is scored): **Show closing image** fades to the unwashed picture, and the next step is **Finish session**. Going back to a previous question hides it again. These choices are kept only until you reload the page, like the image.
- **Music:** select **Music** in the footer and choose an audio file. It loops while the session is live: it fades in from silence to the set volume over 2 seconds when you present live, and fades out over 2 seconds when you end the session. Use the volume slider (and mute button) beside the file name to set the level; during a session the same control is in the top bar, and in full screen it is in the bottom panel that appears when you move the mouse. The file is kept only until you reload the page and is not included in JSON exports; the volume is remembered in this browser.

### Full screen

Select **Present full screen** in the studio toolbar (or **Full screen** in the top bar while live) to show only the slide, using as much of the screen as possible. The question, QR code, and results all sit inside the slide, and long titles shrink to fit within two lines.

- **Controls:** move the mouse to show the control bar at the bottom; it fades away when the mouse is still, so it never covers the content. Press `Esc` or select the exit icon in the bar to leave.
- **Keyboard:** `→` or `Page Down` follows the same steps as the main button (show results, then ranking, then podium, then the next question or finish). `←` or `Page Up` returns to the previous question. The `‹` `›` buttons in the bar move between questions without those steps.

### Two truths and a lie

Add a **Two truths and a lie** question from the **Quiz** group. The question is fixed ("Pick the one that is not true."); you write three statements and select which one is the lie. Statements can be up to 200 characters and are always shown in a single column. Players pick the statement they think is the lie, and it scores like a quiz (speed scoring applies unless you turn it off). On reveal, the lie is highlighted. In player-made sessions, each player writes their own two truths and a lie.

### Peer praise

Add a **Peer praise** question and write the prompt participants should answer, such as **Write a good word about this person.** When the question starts, each participant privately sees another player's name. No one is assigned themself when more than one person is playing; a solo participant sees their own name. It works best with 3 to 10 people. Responses are hidden by default until the host reveals them, and the results show each response alongside the name it was written about.

### Player-made questions

Instead of building the questions yourself, select **New session**, then **Players write the questions**, and pick a question type (any type that collects a response, such as multiple choice, quiz, word cloud, or slider). Before choosing a type, the host can optionally select one shared background image and music track for the whole player-made session. The image appears on the host presentation stage; music loops on the host device while the room is live. Neither is shown or played on participants' phones, included in JSON exports, or kept after reloading the page. Then:

1. Players join the lobby as usual.
2. Select **Ask players to write questions**. Every player's screen switches to a form for that question type (the quiz form includes the correct answer, the slider form the range, and so on). Players can edit their question until the game starts.
3. The host sees how many questions are in and who is still writing. Select **Start game** once at least one question is in. Players who have not submitted are skipped.
4. The submitted questions play in random order, like a normal session, with everyone answering. Each question shows the name of the player who wrote it on the stage, on participants' screens, and in the results. The host's usual controls (reveal, ranking, podium) all apply.

A quiz or true-or-false author does not earn points for their own question. Player-made rooms are not drawn from the saved session: the studio questions are ignored, and JSON backups are unaffected.

Add a **Title & description** question when you just need to show participants a title and a longer description without collecting any response, such as a welcome slide or a break announcement. Participants see only the title and description text and cannot submit anything; hosts see **Next question**/**Finish session** but no pause or reveal controls, since there is nothing to collect. Slide questions are skipped in the results summary.

**Word cloud** questions let each participant submit a short word or phrase. In the question editor, set **Submissions per participant** from 1 to 5 (default 1). Participants see a clear hint telling them they can contribute up to that number of times, with the remaining count after each contribution. Exported JSON stores this as `"maxSubmissions": 1` to `5`; missing values default to 1.

**Many options** questions offer 2 to 30 short options (at most 30 characters each) and are shown on the stage as a grid of boxes: at most 6 columns by 5 rows, with the column count equal to the row count or one more (12 options make 4 columns by 3 rows, and a short last row is centred). Each box shows how many participants picked it. Box colours follow the vote count: by default red at 0 and green from 1 vote, and the editor lets the host add colour steps (stored as `"voteColors": [{"min": 0, "color": "#e5484d"}, {"min": 1, "color": "#30a46c"}]`, first step at 0, strictly rising, up to 8 steps). Tick **Add an "Others" option** to add an always-visible extra box (`"others": true`), and **Allow multiple answers** (`"multiple": true`) to let participants pick several. Participants get a search box that filters the options (Others always stays), their selection is shown above it, and the options flow in at most 2 columns on a phone. Many options questions cannot be written by players.

**Multiple choice** questions have an **Allow multiple answers** checkbox in the question editor (and in the player-made question form). It is off by default. When on, participants see "Select all that apply", can toggle any number of options, and submit once. Each option's percentage is the share of participants who picked it, so the percentages can add up to more than 100%. Poll results can use the current response display, a pie chart, a single stack horizontal bar, or vertical bars; choose this with **Response display** in the editor or the simulator. The selected visualization is stored as `"pollDisplay": "list"`, `"pie"`, `"stacked"`, or `"bar"` in exported JSON. It is stored as `"multiple": true` in exported JSON (valid on `poll` and `multi-choice-quiz` questions; a missing value means off).

**Multiple choice quiz** questions have the same **Allow multiple answers** checkbox. When on, the editor's correct-answer radio buttons become checkboxes so you can tick every correct option, and players select as many options as they like. A player earns points in proportion to the correct options they selected (for example 2 of 3 correct options earns 67% of the points, rounded to the nearest whole point; speed scoring still applies if enabled). Selecting **any** wrong option scores 0. On reveal, every correct option is highlighted, and each option's percentage counts every player who picked it, whether it was right or wrong. In JSON this is `"multiple": true` plus `"corrects": [0, 2]` (zero-based indexes, at least one), with `correct` set to the smallest of them.

Add a **True or false** question for a quick binary call. It behaves like a quiz with exactly two fixed options ("True"/"False", editable), a correct answer, and up to 1,000 points for a correct response (faster answers score more).

Add a **Match** question for a scored matching quiz, such as people with birth years, animals with types, or countries with capitals. Enter 2 to 6 pairs in the editor, each already matched (item A beside its item B, with every B different). When the question runs, the app jumbles list B so that no item starts beside its own match, and participants drag (or use the up/down buttons on) the B items until each sits beside its A item. Each correct pair earns an equal share of the question's points, including the speed bonus when enabled. Results list the A items in order with the percentage of participants who matched each one correctly. JSON stores list A in `options` and list B in `matchOptions`, where `matchOptions[i]` is the correct partner of `options[i]`; `correct` is `null` because there is no single correct option. The jumbled order is chosen by the server and is kept from participants until the results are revealed.

Add a **Ranking** question to have participants drag (or use the up/down controls) to sort 2 to 6 items from most to least important. Each participant submits a full ordering; results are aggregated with Borda-count scoring (an item earns more points the higher it's ranked) and shown sorted from highest to lowest. Ranking has no single correct answer, so it does not award leaderboard points.

Add a **Slider** question to have participants estimate a numeric value on a sliding scale. Set the minimum, maximum, and step in the question editor; participants drag a slider between those bounds and submit one value. You can optionally add 1 to 3 alternative answers, such as “I don't know” or “More than 10”; participants can select one instead of a slider value. Results show the average and histogram for numeric answers, plus a count for each alternative answer. Slider has no single correct answer, so it does not award leaderboard points.

Add a **Q&A** question to let participants submit and upvote live questions, such as for an open floor or office hours. Submitting is optional: participants can vote on existing questions without adding one. Each participant sees their own posts highlighted and labelled **Your question** on their device. Posts do not show participant names by default; enable **Show participant names** in the question settings to display names to everyone, including participants. Participants are informed before they submit. By default, each participant can submit up to 3 questions (configurable from 1 to 10); participants see how many questions they have remaining. In **Vote per question** mode, participants can assign up to 1 vote per entry (configurable from 1 to 3). In **Limit votes across all questions** mode, participants get 3 votes to distribute across entries in that Q&A slide (configurable from 1 to 5); votes can be stacked on one entry. The vote controls let participants add or remove votes, including on their own questions, and show the remaining total in shared-budget mode. Voting remains available while the host pauses new submissions. Unlike every other question type, Q&A results are visible to participants immediately as entries and votes arrive, not just after the host reveals them, so the host's **Reveal results** control does not apply to Q&A. Q&A has no single correct answer, so it does not award leaderboard points.

Add a **100 Points** question to have participants allocate 100 points across 2 to 6 options to show relative priorities. Each participant distributes exactly 100 points across the options (using a slider or a number field per option) and submits once their total reaches 100. Results show the summed points per option, sorted from highest to lowest. 100 Points has no single correct answer, so it does not award leaderboard points.

Add a **2x2 Grid** question to have participants rate something across two axes at once, such as urgency versus impact. Set 4 axis labels in the question editor (x-axis low/high and y-axis low/high); participants tap anywhere on the grid to place a point and submit. Results show the average point plus every individual response plotted as a dot on the same grid. 2x2 Grid has no single correct answer, so it does not award leaderboard points.

### Heart reactions

Every participant has a heart button next to the room status. Each tap sends a heart to the host: a heart shape pops up on the live dashboard, floats toward the top of the stage, and slowly fades away. Hearts work on every question type, including slides (the button appears once the host starts the questions), and are shown to the host only (participants see just a small tap animation). The server limits each participant to about five hearts per second, and hearts never count toward votes, scores, or exported results. Hearts are not part of the session JSON. With reduced-motion settings, floating hearts are not shown.

### Competition mode

Multiple choice quiz, True or False, and Match questions have a **Faster answers score more** checkbox in the question editor. It is **on by default** and is stored per question as `"competitive": true` or `false` in exported JSON; a missing value counts as on.

- A competitive question scores **500 points for the right answer plus up to 500 for speed**. The speed bonus falls linearly to zero over 20 seconds, measured from when the question first opened to answers (pausing and resuming does not restart the clock). Wrong or missing answers score 0.
- If the box is unticked, the question awards a flat 1,000 points for a correct answer regardless of speed.
- Scores are calculated on the server and appear on the leaderboard only after the host reveals results.
- Response times are kept in memory for the live room only; they are never exported.
- **Final podium:** when the session has at least one question with an answer and someone scored, the host's last step before **Finish session** is **Show podium**: a Kahoot-style podium of the top 3 players (gold, silver, and bronze medals, names, and points) with large names, revealed one place at a time (3rd, then 2nd, then 1st) before the confetti bursts, shown on the host stage and every participant's screen. It also appears on the wrap-up screen and at the top of the host's **Results** page, above the full leaderboard. Sessions with no answered questions keep the plain leaderboard and no confetti. With reduced-motion settings, the confetti and podium animations are turned off.

### Question groups

The question picker and the editor's type menu group question types by purpose:

1. **Survey** (questions without a right answer): gather opinions and ideas; responses are not scored. Most default to **Show on the fly**; Peer praise questions default to **Hide then Show**.
2. **Quiz** (questions with a correct answer): Multiple choice quiz, True or False, Two truths and a lie, and Match. Responses default to **Hide then Show**, players are scored, and after **Show results** the host can click **Show ranking** to show the top 10 players to everyone before the next question. Untick **Show the top 10 ranking** in the editor to skip that step for a question (stored as `showRanking` in exported JSON; the ranking is never shown after the final question, which goes to the podium instead).
3. **Presentation** (information only): Title & description. It collects no responses; add more presentation-only types here as they are introduced.

The host's main button therefore steps through: **Show results** → **Show ranking** → **Next question**, and at the end **Show podium** → **Finish session**. Steps that don't apply to a question are skipped.

### Reveal mode

Every question that collects responses (everything except title-and-description slides and Q&A, which is always live) has a **When should responses show?** setting in the question editor. The presenter slide displays the configured style as **No results**, **Wait for results**, or **Live results**.

- **Hide then Show** (default for scored questions: Multiple choice quiz, True or False, Two truths and a lie, and Match, plus Peer praise): the host dashboard and participants see only how many people have responded. On the host slide, the answer options stay visible (for choice-based questions) but without percentages, bars, or counts. Click **Reveal results** to show the answers.
- **Show on the fly** (default for every other type): responses appear live as people answer, for both the host and the audience. Correct answers and leaderboard scores for quizzes still wait for **Reveal results**.
- **Don't show**: responses stay hidden from both the presenter and participants throughout the session. After the presenter ends it, results are available only on the presenter's **Results** page; participants never receive those results or the correct answer. Required scored questions can use any reveal mode; choose a mode that matches whether late joiners may see answers.

While a question's results are still hidden, the host's main button reads **Show results**: the first click reveals them, and only then does it become **Next question** (or **Finish session** on the last question). This prevents skipping past a question before the audience has seen the answers. Presentation slides, Q&A, questions set to **Show on the fly**, and questions set to **Don't show** go straight to the next question. Multiple choice quiz, True or False, Two truths and a lie, and Match still require **Show results** to reveal their answers and scores in the other modes. The small arrow in the slide controls still jumps directly.

The choice is stored per question as `revealMode` (`"live"`, `"onDone"` or `"afterSession"`) in exported JSON.

### What players see after answering

Once a player submits, their own answer stays on their screen in a **Your answer** card (**Your answers** when several options were chosen). It appears on the waiting screen, the live results, and the final results, for every question type: the chosen option, their ranking order, their 100 Points split, their slider value or grid position, or the text they sent. It survives a refresh or rejoin.

For Multiple choice quiz, True or False, Two truths and a lie, and Match, the reveal also shows a result banner above the answer card:

- **Green, "You got it right!"**: the correct answer, or for a multi-answer quiz every correct option and nothing else.
- **Yellow, "Partly right!"**: a multi-answer quiz where the player picked only correct options but not all of them (for example 2 of 3).
- **Red, "Not quite"**: a wrong answer, or a multi-answer pick that included any wrong option (no points).
- **Grey, "No answer this time"**: the player did not respond.

Authors of a player-made question do not see a banner on their own question, since it does not score for them.

The editor's sample responses are labeled and never become live submissions. Live sessions always start empty. Multiple choice quiz answers and audience results stay hidden from participants until the host reveals them. Participants and hosts can refresh and reconnect to their existing session.

Word clouds use WordCloud2's canvas glyph-occupancy layout: frequent responses appear larger, smaller words pack around them with occasional vertical rotations, and the finished cloud is centered in its frame. The renderer adapts to screen size and high-DPI displays, uses a bundled Manrope font to keep measurement and drawing consistent, and provides hover counts plus an accessible text list.

Each word reserves an invisible margin around its letters, with extra spacing for small clouds. Dense mobile clouds use a taller drawing area to preserve readable gaps. This relies on the tracked WordCloud2 patch in `patches/`, applied automatically by `npm install` via `patch-package`; installations that skip lifecycle scripts must run `npm run postinstall` before building.

### Present with Simulation

Click the flask icon next to **Present live** to rehearse with a simulated audience. Choose 1 to 300 simulated players. They join at random moments during the first 10 seconds, then answer every question you open (and wait while responses are paused). On Q&A questions, they also upvote a sample of submitted questions within the configured voting limit. The Q&A vote policy lives in `src/questions/types/qna/simulation.ts`; `server/simulation.mjs` handles shared bot timing and applies the policy's actions through the public room functions, so normal room logic is unchanged. Real players can join and answer alongside simulated players. Simulation is not available for player-made sessions.

### Quick Word Cloud Simulation

Select a word-cloud question in the studio and click the flask icon (**Simulate word cloud**) above the slide preview. The simulator opens with 60 sample words. Adjust **Distinct words** from 10 to 60, choose popular or equal frequencies, and use **Regenerate sample** to try another mix. It uses the real cloud renderer but never creates a live room, adds votes, or modifies saved questions. Close the dialog to return to the usual preview.

## Back Up, Restore, and Delete Sessions

- **Export:** Select the download icon on a session in **My sessions**, or **Export session JSON** in the studio. This downloads a `.pulse.json` file containing the session title, theme, dark mode, QR visibility, questions, choices, and correct quiz answers. Keep this file private if quiz answers are sensitive.
- **Import:** In **My sessions**, select **Import JSON**, choose an exported file or paste its contents, then select **Import session**. Each import creates a new editable draft with new IDs, without replacing existing sessions. Import is disabled while hosting a live session. To have an AI write the JSON for you, see [Generate a Session with AI](#generate-a-session-with-ai).
- **Delete:** Select the trash icon on a session card or **Delete session** in the studio. The confirmation includes an **Export JSON** button for making a backup first. To delete several sessions, choose **Select sessions**, select individual sessions or **Select all visible**, then choose **Delete selected**. Select all applies to the current search results; selections remain when the search changes. Export any backups before bulk deletion. Confirming deletes all questions and linked hosted rooms, including live or ended rooms and their responses. Participants in deleted rooms are notified and can no longer submit or rejoin. Deleting the last session leaves an empty library, including after refresh.
- Deleting a hosted session requires a connection to the server; if deletion fails, the local session is kept. Already expired or missing rooms do not prevent deletion. Draft-only sessions can be deleted without a server connection.

JSON backups contain reusable content, including the session's `nameless` setting, but not participant identities, responses, scores, room codes, host tokens, or internal IDs. Use **Export CSV** separately for response data before deleting. Import accepts files up to 128 KB and validates every question before creating a session.

The versioned format is:

```json
{
  "format": "pulse-session",
  "version": 1,
  "title": "Team check-in",
  "theme": "mint",
  "showQr": true,
  "dark": false,
  "nameless": false,
  "questions": [
    {
      "type": "cloud",
      "title": "Describe this sprint in one word.",
      "options": [],
      "correct": null,
      "maxSubmissions": 3,
      "revealMode": "live"
    },
    {
      "type": "multi-choice-quiz",
      "title": "Which planet has the most moons?",
      "options": ["Jupiter", "Saturn", "Neptune", "Mars"],
      "correct": 1,
      "competitive": true,
      "revealMode": "onDone"
    },
    {
      "type": "match",
      "title": "Match each person with their birth year",
      "options": [
        "Ada Lovelace",
        "Albert Einstein",
        "Katherine Johnson",
        "Alan Turing"
      ],
      "correct": null,
      "matchOptions": ["1815", "1879", "1918", "1912"],
      "competitive": true,
      "revealMode": "onDone"
    },
    {
      "type": "truefalse",
      "title": "The sky is blue.",
      "options": ["True", "False"],
      "correct": 0,
      "competitive": false
    },
    {
      "type": "ranking",
      "title": "Rank these from most to least important",
      "options": ["Speed", "Quality", "Cost", "Communication"],
      "correct": null
    },
    {
      "type": "slider",
      "title": "How many hours a day do you spend in meetings?",
      "options": [],
      "correct": null,
      "sliderMin": 0,
      "sliderMax": 10,
      "sliderStep": 1
    },
    {
      "type": "qna",
      "title": "Ask us anything",
      "options": [],
      "correct": null
    },
    {
      "type": "points100",
      "title": "Allocate 100 points across what matters most to you",
      "options": ["Design", "Performance", "Reliability", "Cost"],
      "correct": null
    },
    {
      "type": "grid2x2",
      "title": "Place your priority on the grid",
      "options": ["Low urgency", "High urgency", "Low impact", "High impact"],
      "correct": null
    },
    {
      "type": "peerpraise",
      "title": "Write a good word about this person.",
      "options": [],
      "correct": null,
      "revealMode": "onDone"
    }
  ]
}
```

Supported types are `slide`, `cloud`, `poll`, `multi-choice-quiz`, `match`, `truefalse`, `twotruths`, `ranking`, `slider`, `qna`, `points100`, `grid2x2`, `peerpraise`, and `text`; supported themes are `mint`, `peach`, `lilac`, and `sky`. The previous `quiz` question type identifier is no longer accepted; update older exports to use `multi-choice-quiz` before importing. `showQr` (show the join QR code on slides) and `dark` (dark slides) are optional booleans that default to `true` and `false`; any other value is rejected. `correct` is a zero-based option index for quizzes, true-or-false questions, and two-truths-and-a-lie questions (where it points at the lie), and `null` otherwise (including for Match, ranking, slider, Q&A, Peer praise, 100 Points, and 2x2 Grid, which have no single correct answer). Match questions use `options` for list A and `matchOptions` for list B, where `matchOptions[i]` is the correct match for `options[i]`; both lists contain 2 to 6 items, and every item in list B is different. Word clouds, open responses, Q&A, Peer praise questions, and slides use an empty `options` array; true-or-false questions require exactly 2 options; two-truths-and-a-lie questions require exactly 3 statements (up to 200 characters each) and always use the title "Pick the one that is not true.", whatever title is supplied; polls, quizzes, ranking, and 100 Points require 2 to 6; 2x2 Grid questions require exactly 4 options, used as axis labels in a fixed order (x-axis low, x-axis high, y-axis low, y-axis high) up to 40 characters each rather than selectable choices; slider questions also use an empty `options` array and instead require `sliderMin`, `sliderMax`, and `sliderStep` (`sliderMax` must exceed `sliderMin`, `sliderStep` must be positive, and the range must divide into at most 1000 steps); they may also include `sliderChoices`, an optional array of 1 to 3 unique alternative answer labels of up to 80 characters each. Slide questions require a non-empty `description` (up to 2000 characters, rendered as Markdown); other types omit it. `poll` questions also accept an optional `pollDisplay` value (`"list"`, `"pie"`, `"stacked"`, or `"bar"`; default `"list"`) to choose the results visualization. `poll` and `multi-choice-quiz` questions also accept an optional boolean `multiple` (default `false`); when `true`, participants may select more than one option. A `multi-choice-quiz` with `multiple: true` must also have `corrects`, a non-empty array of unique zero-based option indexes, and `correct` is set to the smallest of them. Every type except `slide` and `qna` carries `revealMode`: `"onDone"` hides results (showing only the response count) until the host clicks Reveal results, `"live"` shows responses as they arrive, and `"afterSession"` keeps results hidden during the session then makes them available only to the presenter after it ends. Participants never receive results or correct answers for `"afterSession"` questions. It is optional on import and defaults to `"onDone"` for quiz, true-or-false, two-truths-and-a-lie, and Peer praise questions, and `"live"` otherwise; any other value is rejected. Existing question and option limits apply to imports.

Any answer-collecting question may set `required: true` to mark it as **Required**, including scoring questions in any reveal mode. For a scored question using another reveal mode, enabling Required prompts whether to switch to **Don't show**; choosing No keeps the current reveal mode while still marking the question Required. Required questions remain in presentation order for late joiners and anyone who has not answered, who must complete them before continuing. The reveal mode still controls whether results or answers can be seen, so choose a mode that matches whether late joiners may see answers from an earlier question. The default is `false` when omitted.

Word cloud questions also accept optional `maxSubmissions`, an integer from 1 to 5. It defaults to 1 when missing and controls how many separate words or short phrases each participant may contribute. Q&A questions accept optional `showSubmitterNames` (boolean, default `false`), `maxSubmissions` (1–10, default 3), `upvoteMode` (`"perQuestion"` or `"total"`; default `"perQuestion"` when missing), `upvoteLimit` (1–3, default 1 for per-question mode), and `totalUpvoteLimit` (1–5, default 3 for total mode). Total-mode votes are shared across all submissions on that Q&A slide and may be stacked on one entry.

Newly hosted rooms are tracked with their source session, even across multiple runs. For sessions hosted before this feature, the currently recoverable host room is linked when its title and questions match the draft; older rooms whose host credentials were not retained cannot be recovered or deleted through the library and expire normally.

## Generate a Session with AI

Instead of building every question by hand, let any AI assistant write the session JSON for you. Pulse never calls an AI service itself: it only prepares the prompt, so there are no API keys, accounts, or costs inside the app.

1. In **My sessions**, select **Generate with AI** (next to **Import JSON**). It is disabled while hosting a live session.
2. Describe the session, or click an example to start from: **Survey**, **Quiz**, **Survey + quiz**, or **Peer praise**.
   - A **survey** has no right answers and collects opinions, feelings, or ideas (word cloud, multiple choice, slider, ranking, Q&A, 100 Points, 2x2 Grid, Peer praise, open response).

- A **quiz** has correct answers, is scored, and feeds the leaderboard (Multiple choice quiz, True or False, Two truths and a lie, Match).
- A **presentation** shares information only; Title & description is the only presentation type so far.
- You can combine these in one session, for example an onboarding presentation, survey, and short knowledge-check quiz.

3. Select **Copy AI prompt**. The clipboard now holds a system prompt followed by your request. If the browser blocks clipboard access (for example on a plain-HTTP LAN address), the prompt appears in a read-only box to copy by hand.
4. Paste it into any AI assistant (ChatGPT, Gemini, Claude, Google AI Studio, and so on). It should reply with only JSON.
5. Copy that JSON, then select **Import JSON** (also linked from the confirmation message), paste it, and select **Import session**. The usual import validation applies, so a malformed reply shows an error instead of creating a session. If it fails, paste the error message back into the AI and ask it to fix the JSON.

The generated JSON is an ordinary draft. Review and edit it in the studio before presenting.

### How the prompt stays current

The prompt is built in `src/aiPrompt.ts` and always lists every slide type the app supports, with its purpose, field rules, and an example JSON document containing one question of each type (generated from `newQuestion()`, so it follows the app's real defaults).

When you add a new slide type:

1. Use the [question scaffold](#add-a-question-type), then complete the type's definition and UI seams. `Kind`, labels, creation, import validation and serialization derive from the registered definition; do not add branches to `model.ts` or the session codecs.
2. Describe the purpose, accepted fields and exact validation rules in the definition's `prompt` metadata. `src/aiPrompt.ts` builds its type descriptions and example JSON from the definitions. Review its hand-written general guidance and starter requests when the type introduces a new use case.

The survey, quiz, and presentation groups in the prompt come from `kindsByCategory()` and each type's declared traits. `server/ai-prompt.test.mjs` checks that every type appears in the prompt, that every type is classified exactly once, that the embedded example imports successfully, and that the user's request is appended.

## Join From Phones

Devices must be on the same Wi-Fi, with network access to the host computer. The share dialog automatically uses the computer's LAN address when opened through localhost. Use that link or its QR code on a phone. A room code alone does not discover the host computer: participants must first open this app on that computer's network URL.

Local HTTP hosting works without `crypto.randomUUID`. Clipboard access may require HTTPS; the share-link field remains selectable for manual copying. Firewalls or Wi-Fi client isolation can block device-to-device connections.

## Build and Serve

```sh
npm run build
npm start
```

Open http://localhost:3001. Express serves the production build, API, and Socket.IO from the same origin. `PORT` changes the production listening port. `npm run preview` previews only the frontend; it is not the complete live app.

## Project Structure

```text
src/
  main.tsx, App.tsx, Pulse.tsx   Entry points; Pulse picks Host or Participant by URL
  model.ts, live.ts              Compatibility facades for session and live-client imports
  aiPrompt.ts                    Definition-driven AI prompt text
  sessions/                      Session/room DTOs, templates, JSON backup and CSV serialization
  services/
    storage/                     Browser storage and download effects
    live/                        Typed commands, singleton socket, subscriptions and role recovery
  questions/                     Question platform plus one folder per question type (see below)
  components/                    Small UI pieces used by several features
  constants/                     Static data (question kinds, hints, reactions)
  hooks/                         Reusable hooks
  features/
    host/                        Host app: useHostController, layout/, studio/, library/, modals/
    participant/                 Participant app: useParticipantController, pages, question/, inputs/
    editor/                      Question editor form; one file per form section
    results/ stage/ lobby/       Result visuals, question stage, welcome lobby
    scoring/ crowd/ share/       Leaderboard and podium, player-made questions, join and share
    sessions/                    Results page and import / AI prompt dialogs
  styles/                        Plain CSS split by feature; index.css fixes the import order
server/                          Express and Socket.IO server (rooms.mjs holds the domain)
e2e/                             Playwright specs by feature; helpers/ holds shared utilities
```

Conventions:

- Each file has one job and stays under about 400 lines.
- `Host` and `Participant` each build one controller hook (state, derived values, actions) and share it through context. Screens and sections read what they need with `useHost()` or `useParticipant()`.
- Dependencies point downward: `features/*` may import `components/`, `constants/`, `hooks/`, `sessions/` and `services/`. Those shared folders never import from `features/`. `model.ts` and `live.ts` keep existing imports compatible during the staged migration. Features import each other only for shared visuals such as `results/` and `lobby/`.
- `sessions/` contains data contracts and serialization, with no browser storage or download effects. `services/storage/` owns those effects, not persistence scheduling: the host controller remains the single owner of session-library writes. Session IDs and live room codes are distinct identities; Survey, Quiz and Presentation remain derived categories, not separate saved schemas.
- `services/live/` keeps one socket, event-specific command/ack contracts and listener-specific cleanup. Recovery keeps the existing role credentials and invite precedence. Do not retry mutations after the 6000ms timeout: their outcome may be unknown. Never share personalized room snapshots across roles or participants.
- Files that export components export only components. Keep constants and helpers in separate `.ts` files so fast refresh keeps working.
- Stylesheets are plain global CSS. Feature rules live with their owning surface; shared tokens and opt-in `ui-*` primitives live in `styles/tokens.css` and `styles/ui/`. `styles/index.css` fixes the cascade: tokens, existing feature styles, motion, dark slides, then scoped UI primitives/adapters. Later files win ties with equal specificity. New UI styles must preserve reduced-motion behavior and must not restyle audience projection accidentally.
- E2E specs import `test` and `expect` from `e2e/helpers/test.ts`. That `test` installs the cloud canvas probe on every page. Host specs call `gotoStudio(page)` from `e2e/helpers/studio.ts`, because the app opens on **My sessions** rather than inside a session.

The [architecture and UI restructure plan](docs/restructure/plan.md) tracks the staged work and validation. The first [shared UI foundation and pilot](docs/restructure/design-system.md) improves the Edit question dialog and participant choice controls; the broader shell/controller restructure remains planned. All stages preserve the question architecture below.

## Question Architecture

Rule: **a question type is one folder.** Adding a type never lengthens an existing function, switch, or list. Everything the type needs lives beside it, and anything it forgets fails the build or a test. The original plan and what was built are in [docs/question-architecture-plan.md](docs/question-architecture-plan.md).

```text
src/questions/
  platform/          Shared by all types; never names a specific kind
    types.ts           QuestionDefinition contract, QuestionRecord, traits
    define.ts          defineQuestion(): checks a definition is complete
    operations.ts      parseQuestion, serializeQuestion, createQuestion, results, scoring, simulation
    choice.ts          Helpers shared by choice-style answers
    samples.ts         Shared sample content
  registry.ts        Lists every definition; Kind is derived from it
  index.ts           Public API (what the rest of the app imports)
  ui/                Browser-side contracts and one registry per seam
  types/<kind>/
    definition.ts      Logic shared by browser and server (no React, no DOM)
    simulation.ts      Optional type-specific simulated interactions
    ui.tsx             Meta: icon, thumbnail, subtitle, optional simulator
    results.tsx        How responses are shown on the stage and in results
    input.tsx          How a participant answers
    editor.tsx         Host editor sections and validation
    author.tsx         Player-made (crowd) question form
```

```mermaid
flowchart LR
  subgraph Platform["Platform layer (shared by every type)"]
    Rooms["Rooms, participants, scoring, leaderboard"]
    Session["Session envelope, import / export, limits"]
    Shell["Host and participant shells, stage, rail, submit button"]
  end
  Registry["registry.ts + ui/*Registry.ts"]
  subgraph Types["types/&lt;kind&gt;/"]
    Def["definition.ts (shared logic)"]
    Seams["ui, results, input, editor, author (React)"]
  end
  Rooms --> Registry
  Session --> Registry
  Shell --> Registry
  Registry --> Def
  Registry --> Seams
```

### What the platform owns

Room and session lifecycle, participants and tokens, one answer per question (or `answer.limit` for Q&A and word clouds), timing, leaderboard and podium, reactions, the export / import envelope, crowd sessions, and the host and participant screens that frame a question. The platform reaches a type only through the registry, and asks about **traits** (for example `collectsAnswers`, `scored`, `resultsAlwaysVisible`, `playerAuthorable`, `upvotes`, `optionsVisibleWhenHidden`) instead of comparing type names.

### What a type owns

| Piece                                                                                      | File                              |
| ------------------------------------------------------------------------------------------ | --------------------------------- |
| Label, hint, tagline, group, traits                                                        | `definition.ts`                   |
| `create()` sample question                                                                 | `definition.ts`                   |
| `parse()` validate and normalise an import; `serialize()` export                           | `definition.ts`                   |
| `answer.parse()`, `describe()`, `simulate()`                                               | `definition.ts`                   |
| `results.aggregate()`, `preview()`, optional `score()`                                     | `definition.ts`                   |
| Optional `simulateUpvotes()` interaction policy                                            | `simulation.ts` + `definition.ts` |
| `prompt` fields and example for AI generation                                              | `definition.ts`                   |
| Icon, `Thumbnail`, eyebrow, subtitle, optional response simulator                          | `ui.tsx` (`QuestionMeta`)         |
| `Results`, optional `Concealed` view, preview and blank rows                               | `results.tsx`                     |
| `Input` or full `Screen`, optional `resolve` / `isReady` / `remember` for the answer draft | `input.tsx`                       |
| Title field, settings and fields sections, `isValid`                                       | `editor.tsx`                      |
| Blank draft, title label, fields, `isValid` for player authoring                           | `author.tsx`                      |

Type-specific settings (such as `pollDisplay` or `sliderMin`) are read and written only by that type's own files. Shared helpers live beside the families that use them: `features/results/pollFamily.tsx`, `features/results/TextResults.tsx`, `features/crowd/authorFields.tsx`.

Participant `Input` components may receive optional controlled `bindings` from `questions/ui/bindings/participant.ts`: the displayed question, raw touched answer and update callback. The feature adapter keeps question-ID/reset-round ownership in the participant controller; resolving answers, readiness, remembered defaults and custom `Screen` behavior stay unchanged. Choice-family inputs use the context-free `questions/ui/components/ChoiceOptions.tsx`; other families retain their context bridge until migrated. Optional bindings keep existing types and scaffold templates compatible.

`questions/ui/components/OptionRow.tsx` shares the native text field and row layout between host and player authoring. Callers still own option limits, correct-answer controls, removal/reindexing and validation. Shared presentation must not absorb type policy or import feature controllers.

### Shared code rules

- `definition.ts` and `platform/` are plain erasable TypeScript with no React or DOM, so `server/*.mjs` imports them directly. This needs Node 22.18+ or 24 (`engines.node` in `package.json`).
- The UI seam files may import `components/`, `constants/`, `hooks/` and `src/questions`. Fast-refresh linting is relaxed for the per-type folders, which export both components and config.
- Outside `src/questions/`, never compare a question's `type` to a literal such as `"poll"` and never list kinds. Ask the registry or a trait. `server/questions.contract.test.mjs` enforces this.
- Never rename stored fields. Saved sessions and `pulse-session` v1 exports must keep loading. `server/questions.golden.test.mjs` pins the behaviour recorded before the migration.

### Add a question type

New types are meant to be added by an AI agent following [AGENTS.md](AGENTS.md), which has the full checklist.

```sh
npm run new:question -- <kind> --label "Name" --template text    # free-text answers
npm run new:question -- <kind> --label "Name" --template choice  # single choice from options
```

The scaffold creates `src/questions/types/<kind>/` (`definition.ts`, `ui.tsx`, `results.tsx`, `input.tsx`, `editor.tsx`, `author.tsx`) and registers the kind in `registry.ts` and the five UI registries. Every decision left to the author is marked `TODO(new-question)`.

`npm test` fails until every marker is resolved, and the contract tests then check the new type automatically: the six files exist, the sample question validates, export and import round-trip, answers and results work, the AI prompt describes the type and each field it exports, and the AI example JSON still imports.

Add a Playwright spec only for behaviour unique to the type. No file outside `src/questions/` should change, except `QuestionRecord` in `platform/types.ts` when the type adds fields. If anything else must change, the platform is missing a hook or trait: add it to `platform/` rather than a branch for your type.

## Checks

```sh
npm test
npm run build
npm run lint
npx playwright install chromium
npm run test:e2e
```

Server tests cover authorization, hidden answers, private peer praise assignments, input validation, duplicate votes, stale question IDs, scoring, case-insensitive word aggregation, real WebSocket traffic, room deletion, JSON backup validation, and the question contract (every registered type is checked for its files, create, parse, export and import, answers, results, simulation and AI prompt coverage, and no code outside `src/questions` may branch on a type name). Browser tests exercise editing, two independent participants, every question type, pause/reveal controls, refresh recovery, CSV and JSON downloads, file/paste restoration, draft/live/ended session deletion, invalid codes, and 390/768/1440px layouts. Browser screenshots and failure traces are written to the ignored `test-results` directory. The browser suite can start the development servers automatically.

`npm run format` formats source and documentation.

## Storage and Limits

- Draft sessions are saved in this browser's local storage. There is no account, cloud sync, or cross-device draft recovery.
- Live rooms and responses are held in server memory. They expire after 24 hours and are lost when the server restarts, including development-server restarts after backend edits.
- The results view shows the most recently hosted room. Export it before creating another room.
- Each room supports at most 30 questions and 500 participant identities. A participant token permits one response per question, except for Q&A and word clouds, which use their configured submission limits. Clearing browser storage creates a new identity; this is not a verified-person voting system.
- Word clouds accept up to 30 characters per contribution, allow 1 to 5 contributions per participant, and display the 60 most frequent distinct responses. Open responses and Q&A questions accept up to 280 characters; slide descriptions accept up to 2000 characters and render Markdown. Polls, quizzes, ranking, and 100 Points questions support 2 to 6 options. 2x2 Grid questions require exactly 4 axis labels, up to 40 characters each, and each submitted point is constrained to -100 to 100 on both axes. Slider questions use a configurable numeric range (minimum, maximum, and step) with at most 1000 steps, and can optionally include up to 3 alternative answer labels.
- Host controls require a server-generated bearer token. Keep host browser storage private. All visitors can create their own rooms; room codes are invitation codes, not confidential access controls.

## Before Public Deployment

This is a working single-server prototype for trusted groups, not a production-hardened hosted service. Public deployment needs HTTPS, account authentication, persistent storage and retention rules, origin restrictions, per-IP rate limiting and abuse controls, moderation, and appropriate privacy policies. Multi-instance deployment also needs shared room state and a Socket.IO adapter. The existing per-socket event limit and payload limits do not replace those protections.

Fonts are loaded from Google Fonts, with local sans-serif fallbacks. The included workshop image is from [Unsplash](https://images.unsplash.com/photo-1522071820081-009f0129c71c).
