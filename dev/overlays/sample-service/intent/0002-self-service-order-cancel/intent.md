---
id: "0002"
title: self-service-order-cancel
status: draft
tier: C
originator: "customer support lead"
product_owner: ""
source_of_truth: repo
---

# Intent: self-service-order-cancel

> Tutorial item. Walk it through the loop with the README "Try the loop" section.

## Problem
"Around 300 tickets a week are just 'please cancel my order'. Customers can't do it themselves,
so support does it by hand. It's the single biggest ticket category and it's pure toil." (support lead)

## Proposed outcome
Customers cancel their own order while it is still cancellable, without contacting support.

## Affected users and systems
Customers (web and app), support agents, the orders service, the audit log, warehouse picking (downstream).

## Constraints
- Cannot cancel once the order is picked in the warehouse.
- Every cancellation must be auditable (who, when, which order).
- Must work with keyboard and screen readers (accessibility policy).

## Success criteria
- "Cancel my order" tickets drop by 70% within 6 weeks of launch.
- Zero cancellations of already-picked orders.

## Open questions
- Q1: Partial cancellation (one line item) or whole order only?
- Q2: Is there a cancellation window in hours, or only "not yet picked"?
- Q3: Does cancellation trigger a refund here or in the payments service?
