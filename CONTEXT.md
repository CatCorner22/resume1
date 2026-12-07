# Plainline context

Plainline drafts a one-column resume and a short cover letter from a job posting and a record the candidate can explain. It also keeps an application tracker that ChatGPT can fill.

## Matching

Coverage is a hit list, not a weighted score. One mention in a role title, the skills line, or a bullet covers a requirement. A repeat does not raise it. Education and employer names do not count. A phrase denied with "no", "not", or "without" does not. The review names the field that matched.

A synonym may stand in for a posting term only when it is the same work. The draft does not rename one product as another, and it does not invent an employer, a tool, a degree, a metric, or a year count.

## Strict pair

The Record and Review steps check each role the way a strict extractor pairs jobs. Bullets count only when the organization, the title, the start year, and the end year can all match. Present stays open. The check never writes the current year in its place. Draft bullets stay in the order they were written. After six in one role, later bullets stay in the record.

## Tracker

On the Tracker step, copy the ChatGPT instructions and paste the JSON it returns. Merge adds rows and updates a row when the company and title match. A blank field in the paste does not erase a note, a posting, or a draft already stored on that card.

## Files

`Download` saves a text or JSON file when Plainline is open in its own browser tab. The chat preview blocks that save. In the preview, Download opens an export page that holds the full text so it can be copied. The Codex plugin button does the same for the plugin zip: copy the link if the preview will not save the file.

## What this app does not do

It does not send a Content-Security-Policy header. A policy would not make the preview save a file, and a sandbox policy would not apply inside a frame the parent page already sandboxes. There is no HTML injection sink, so Trusted Types and DOMPurify are not wired in.
