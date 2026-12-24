# Prompt 5: Planning and writing a message

**Goal:** Write a polite, clear email.

## 1. ❌ Original prompt (before)

```
Write an email to my teacher.
```

**Problems:** No purpose, no tone and no details, so the AI has to guess.

## 2. ✅ Improved prompt (after)

```
Write a professional email from a college student to a faculty guide.

Purpose: ask for a 15-minute meeting to review my project demo.
Details to include:
- Project name: ResumeMatch AI
- I would like feedback on the demo flow and the testing section
- I am available on [days/times]
Tone: polite, respectful, concise (under 150 words).
Format: subject line, greeting, short body, closing.
Leave [placeholders] for names and dates I need to fill in.
```

## 3. 📤 Output from the original prompt

<details>
<summary>Show the full output</summary>

````markdown
Here's a general draft. Replace the bracketed parts with your details:

**Subject:** [Course Code/Name] - [Brief Topic, e.g., Request for Extension on Assignment]

Dear [Professor/Teacher's Name],

I hope you are doing well. I am [Your Full Name], a student in your [Course Name] class [on Day/Time, if applicable].

[State the purpose of the email in one or two sentences, e.g., "I am writing to ask whether I could have an extension on the assignment due on [date]," or "I wanted to clarify the requirements for the project on [topic]."]

[Add any relevant context in a sentence or two, e.g., "I have been dealing with [reason], which has affected my progress," or "I reviewed the lecture notes and the textbook but am still unsure about [specific point]."]

[Optional: say what you plan to do next or what you would appreciate, e.g., "Would it be possible to meet during your office hours this week to discuss this?"]

Thank you for your time and guidance. I look forward to hearing from you.

Best regards,
[Your Full Name]
[Student ID, if needed]
[Program/Department]

---

If you tell me the teacher's name, the course, and what the email is about, I can write a version that is ready to send.
````

</details>

## 4. 📤 Output from the improved prompt

<details>
<summary>Show the full output</summary>

````markdown
Subject: Request for a 15-minute meeting to review ResumeMatch AI demo

Dear [Professor's Name],

I hope you are doing well. I am writing to request a 15-minute meeting to review the demo of my project, ResumeMatch AI.

I would particularly value your feedback on two areas: the flow of the demo and the testing section of my project report. Your guidance would help me refine both before the final presentation.

I am available on [Day(s)] between [Start Time] and [End Time]. Please let me know which slot suits you best, and I will adjust my schedule accordingly.

Thank you for your time and support.

Warm regards,
[Your Full Name]
[Roll Number / Department]
[Contact Number]
````

</details>

## 5. 🔍 Comparison

| Point | Original prompt | Improved prompt |
|---|---|---|
| Purpose | Unknown; a blank template with example reasons | A 15-minute demo review meeting |
| Ready to send | No, most of the body must be written | Yes, after filling placeholders |
| Length and tone | Long template with optional parts | 115 words, polite and focused |
| Invented details | None, but nothing specific either | Mentions a "final presentation" that was not in the prompt, so remove or confirm it |

## 6. 📊 Quality score

| Criterion (1 to 5) | Original | Improved |
|---|---|---|
| Relevance to the goal | 2 | 5 |
| Completeness | 2 | 5 |
| Correctness (checked) | 5 | 4 |
| Fit for the audience and context | 2 | 5 |
| Format and usability | 3 | 5 |
| **Total (out of 25)** | **14** | **24** |

## 7. 💡 Why the improved prompt works better

With a purpose, recipient, details and word limit, the AI could write the actual message instead of a form. Placeholders kept it from inventing names and dates.

It states purpose, audience, tone, length and structure. Asking for placeholders stops the AI from inventing names or dates. See the result in [professional-email.md](../3-productivity/professional-email.md).

---

### ✨ Pattern across all five prompts

**Role + Task + Context + Constraints + Output format.** Adding even three of these usually improves the answer a lot.

---

*Outputs were generated on 24 December 2026 with Claude Haiku, each prompt in a separate fresh session, and are reproduced unedited. Scores are an AI-assisted assessment using the rubric above. See [how this was tested](README.md).*
