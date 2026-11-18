---
id: "0001"
title: health-version
status: accepted
tier: B
originator: "on-call (Sara)"
product_owner: "Ali"
source_of_truth: repo
---

# Intent: health-version

> Reference example of a finished work item. Read 0001's three files in order to see the chain.

## Problem
"During last week's incident we couldn't tell which version was running in staging vs prod.
We had to dig through the deploy logs. Took 20 minutes we didn't have." (on-call)

## Proposed outcome
Anyone (human, monitor, agent) can see the running version of the service with one HTTP call.

## Affected users and systems
On-call engineers, the monitoring stack (synthetic checks), the rollback runbook, Claude Tag in #incidents.

## Constraints
- `/health` stays public and cheap (load balancer hits it every 5s).
- No build metadata that leaks infrastructure details (hostnames, commit authors).

## Success criteria
- Version visible in under 5 seconds during an incident.
- Rollback runbook can assert "version after rollback == previous tag".

## Open questions
- Q1: Semver from package.json or git SHA?
- Q2: Do we need build time too?
