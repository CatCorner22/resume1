# Plainline

Plainline drafts a one-column resume and a short cover letter from a job posting and a record you can explain. It also keeps an application tracker that you can fill from ChatGPT.

It does not invent an employer, a tool, a degree, a metric, or a year count. It does not rename one product as another. A posting phrase appears in the letter only when one of the proof sentences supports it.

## Tracker

On the Tracker step, copy the ChatGPT instructions and paste the JSON it returns.

- Merge adds new rows and updates a row when the company and title match. A blank field in the paste does not erase a note, a posting, or a draft already stored on that card.
- Replace drops cards that are not in the paste. Drafts already attached stay if the paste left them blank.
- A markdown table with the same columns also imports. Status names from the older board (`FOUND_SAVED`, `INTERVIEWING`, and the rest) map onto Researching, Applied, Screening, Interview, Offer, Rejected, and Withdrawn.

Open a card to load that posting. Attach drafts stores the current resume, letter, and coverage score on the card.

## JSON

- Resume, letter, record, and review: **Download .json**. `format` is `plainline`, version 1.
- Tracker: **Download tracker .json**. `format` is `plainline.tracker`, version 1.

## Run

```bash
npm install
npm run dev
```

Auth stays off when `.grok/app-env.json` sets `VITE_AUTH_ENABLED` to `false`.
