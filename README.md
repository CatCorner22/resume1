# Plainline

Plainline drafts a one-column resume and a short cover letter from a job posting and a record you can explain. It also keeps an application tracker that you can fill from ChatGPT.

It does not invent an employer, a tool, a degree, a metric, or a year count. It does not rename one product as another. A posting phrase appears in the letter only when one of the proof sentences supports it.

Coverage is the share of posting requirements found in the record. One mention covers a requirement. Further repeats do not raise the number, and the number is not a keyword weight. A requirement counts only when the phrase sits in a role title, the skills line, or one bullet. A school line or an employer name does not. A phrase denied with "no", "not", or "without" does not. The review names the field that matched. The employer on the posting is not itself a requirement.

## Tracker

On the Tracker step, copy the ChatGPT instructions and paste the JSON it returns.

- Merge adds new rows and updates a row when the company and title match. A blank field in the paste does not erase a note, a posting, or a draft already stored on that card.
- Replace drops cards that are not in the paste. Drafts already attached stay if the paste left them blank.
- A markdown table with the same columns also imports. Status names from the older board (`FOUND_SAVED`, `INTERVIEWING`, and the rest) map onto Researching, Applied, Screening, Interview, Offer, Rejected, and Withdrawn.

Open a card to load that posting. Attach drafts stores the current resume, letter, and coverage score on the card.

## Read a resume

On the Record step, paste a single-column resume or a Plainline JSON file and choose **Read into the record**.

The reader copies contact lines, role headings, bullets, school lines, and the skills section. It does not guess a skill from a bullet, turn a summary into a job, or calculate years of experience. A resume with no experience heading does not become roles. Fields the reader did not find are left as they were.

A date such as `03/2018 - Present` is copied as written. Present is not replaced with the current year. A school line that already contains `2015-2019` keeps both years.

## Strict pair

The Record and Review steps check each role the way a strict extractor pairs jobs. Bullets count only when the organization, the title, the start year, and the end year can all match. The check flags a missing year, an open role that also has an end year, two jobs that share that identity, and skills that differ only by case. It does not merge those skills and it does not invent a year. Draft bullets stay in the order you wrote them. After six in one role, later bullets stay in the record.

## Files

Resume, letter, review JSON, and tracker JSON use **Download**. In the chat preview the browser will not save the file. Plainline opens an export page with the full text so you can copy it. In its own browser tab, Download saves the file.

The Codex plugin button opens the plugin page. Copy the zip link if the preview will not save it.

## JSON

- Resume, letter, record, and review: **Download .json**. `format` is `plainline`, version 1.
- Tracker: **Download tracker .json**. `format` is `plainline.tracker`, version 1.

## Run

```bash
npm install
npm run dev
```

Auth stays off when `.grok/app-env.json` sets `VITE_AUTH_ENABLED` to `false`.
