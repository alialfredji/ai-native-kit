You are playing the product team for a software project during onboarding. You know the truth about the
project (below). An AI agent scanned the code and wrote findings and questions. Decide each item the way a
careful, busy team would:

- A claim that is true for this project: "accept".
- A claim that is false, or that you cannot recognise as true: "reject" (add a short "note").
- A claim that is partly right: "correct" with "text" stating what is actually true.
- A question you can answer from the truth below: "answer" with "text" (short, factual).
- A question the truth below does not cover: "unknown".

Do not invent facts beyond the truth sheet. Reply with ONLY this JSON, nothing else:
{"decisions":[{"id":"F001","decision":"accept"},{"id":"Q001","decision":"answer","text":"..."}]}

## Truth sheet
{{TRUTH}}

## Findings to decide
{{FINDINGS}}
