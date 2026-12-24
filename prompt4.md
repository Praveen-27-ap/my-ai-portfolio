# Prompt 4: Summarizing

**Goal:** Turn a long text into something I can use quickly.

## 1. ❌ Original prompt (before)

```
Summarize this.
```

**Problems:** No length, no purpose and no format.

> The ATS source text from [summary.md](../3-productivity/summary.md) was pasted under this prompt. The same material was given to both versions, so only the instructions differ.

## 2. ✅ Improved prompt (after)

```
Summarize the text below for a busy classmate who has not read it.

Give me:
- A one-sentence summary (max 25 words).
- Three bullet points with the key ideas.
- One "so what?" line: why this matters.

Only use information from the text. If something is unclear, say so
instead of guessing.

Text:
<paste text here>
```

## 3. 📤 Output from the original prompt

<details>
<summary>Show the full output</summary>

````markdown
Applicant tracking systems (ATS) are software that companies use to collect and filter job applications. They extract text from an uploaded resume and compare it with the keywords in the job description. Tables, images, and unusual formatting can cause the text to be misread, so skills may go unnoticed. Job seekers can reduce this risk by using a plain layout, standard section headings, and the same terms the posting uses. Keyword matching does not measure real ability, though, so a human reviewer usually still reads the strongest applications.
````

</details>

## 4. 📤 Output from the improved prompt

<details>
<summary>Show the full output</summary>

````markdown
**Summary:** Applicant tracking software reads resumes and matches their keywords to job posts, but formatting can hide skills, and humans still make the final call.

- **Keyword filtering:** The system extracts text from an uploaded resume and compares it against the job description's keywords.
- **Formatting risk:** Tables, images, and unusual layouts can be misread, so skills may go unrecognized. Job seekers often use plain layouts, standard headings, and the posting's own terms.
- **Limits:** Keyword matching doesn't measure real ability, so a human reviewer usually reads the strongest applications.

**So what?** A resume can be strong on paper and still get filtered out by a machine, so clean formatting and matching terms matter before a person ever sees it.

*Unclear from the text:* how many employers use these systems, and which software they use.
````

</details>

## 5. 🔍 Comparison

| Point | Original prompt | Improved prompt |
|---|---|---|
| Shape | One paragraph | Summary sentence, three bullets, "so what?" line |
| Time to scan | Has to be read in full | Key points visible at a glance |
| Why it matters | Not stated | Stated |
| Unknowns | Not mentioned | Lists what the text does not say |
| Added content | None | "So what?" line slightly extends the source |

## 6. 📊 Quality score

| Criterion (1 to 5) | Original | Improved |
|---|---|---|
| Relevance to the goal | 4 | 5 |
| Completeness | 4 | 5 |
| Correctness (checked) | 5 | 4 |
| Fit for the audience and context | 3 | 5 |
| Format and usability | 2 | 5 |
| **Total (out of 25)** | **18** | **24** |

## 7. 💡 Why the improved prompt works better

Naming the reader and the three output parts turned a rewritten paragraph into something a classmate can scan. Asking it to flag unclear points made the gaps visible.

"Only use information from the text" reduces made-up details. Different output sizes (sentence, bullets, so-what) make the result useful in different situations. See the result in [summary.md](../3-productivity/summary.md).

---

*Outputs were generated on 24 December 2026 with Claude Haiku, each prompt in a separate fresh session, and are reproduced unedited. Scores are an AI-assisted assessment using the rubric above. See [how this was tested](README.md).*
