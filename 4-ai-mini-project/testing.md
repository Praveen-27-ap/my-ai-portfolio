# ResumeMatch AI: Testing Report

## 1. Manual Test Cases

| ID | Test | Expected Result | Result | Notes |
|---|---|---|---|---|
| T1 | Sign Up | Account created and user signed in. | Pass | New account created successfully. |
| T2 | Sign In | Dashboard or upload page opens. | Pass | Login completed successfully. |
| T3 | Wrong Password | Error message appears and access is denied. | Pass | Invalid login was rejected. |
| T4 | Upload Valid Resume | Resume text extracted without error. | Pass | Supported resume uploaded successfully. |
| T5 | Upload Unsupported File | Friendly error message displayed. | Pass | Unsupported file was rejected. |
| T6 | Empty Job Description | Validation message appears without crashing. | Pass | Empty input validation worked. |
| T7 | Full Match Flow | Results dashboard displays a match score. | Pass | Resume matching completed successfully. |
| T8 | Demo Mode | Results appear with Demo Mode label. | Pass | Demo result displayed correctly. |
| T9 | Live LLM Mode | Results generated using the configured LLM. | Pass | Live LLM response verified. |
| T10 | Mobile Layout | Layout remains readable and usable. | Pass | Mobile layout displayed correctly. |

## 2. Automated Testing

- Sample matching function tested manually.
- Automated tests for the complete application have not yet been added.
- Suggested tools: Pytest for FastAPI and Vitest for React.

## 3. Bugs Found

| Bug Description | How It Was Found | Fixed? |
|---|---|---|
| Case-sensitive keyword matching | Compared uppercase and lowercase keywords. | Yes |
| Punctuation handling | Tested words containing commas and colons. | Yes |
| Stop words affecting score | Checked unnecessary common words. | Yes |
| Repeated keywords counted multiple times | Tested repeated job description keywords. | Yes |

## 4. Testing Summary

- Total test cases: 10
- Tests run: 10 / 10
- Passed: 10
- Failed: 0
- Not tested: 0
- Known issues: None observed during testing.

## 5. Conclusion

ResumeMatch AI was evaluated using ten manual test cases covering authentication, resume uploads, input validation, resume matching, demo mode, live LLM mode and mobile responsiveness.

All ten test cases passed during the reported testing process. Automated testing for the complete application remains a future improvement.
