# ResumeMatch AI: testing

> **Honesty note:** The table below is a test plan. The **Result** column is empty on purpose. Run each test on your own copy of the app and fill in what actually happened (Pass / Fail / Not tested). Do not record a result you did not observe.

## 🧪 Manual test cases

| ID | Test | Steps | Expected result | Result | Notes |
|---|---|---|---|---|---|
| T1 | Sign up | Create an account with a new email | Account is created, user is signed in | | |
| T2 | Sign in | Sign in with correct details | Dashboard or upload page opens | | |
| T3 | Wrong password | Sign in with a wrong password | Clear error message, no access | | |
| T4 | Upload valid resume | Upload a supported resume file | Text is extracted without error | | |
| T5 | Upload unsupported file | Upload a file type that is not supported | Friendly error message | | |
| T6 | Empty job description | Click Analyze with empty job text | Validation message, no crash | | |
| T7 | Full match flow | Upload resume + paste job description + Analyze | Results dashboard appears with a score | | |
| T8 | Demo mode | Run with no API key | Result appears and is **labelled as demo** | | |
| T9 | Live LLM mode | Run with a valid API key | Result comes from the LLM | | |
| T10 | Mobile layout | Open the app on a narrow screen | Layout stays readable | | |

## 🤖 Automated tests

The sample function from [2-ai-coding](../2-ai-coding/bug-fixing.md) was run manually with the examples in that file. Automated tests for the full app: **not yet added**. Suggested tools: `pytest` for FastAPI, Vitest for React.

## 🐞 Bugs found

| Bug | How found | Fixed? |
|---|---|---|
| _(add real bugs here)_ | | |

## 📋 Summary (fill in after testing)

- Tests run: __ of 10
- Passed: __
- Failed: __
- Known issues: __
