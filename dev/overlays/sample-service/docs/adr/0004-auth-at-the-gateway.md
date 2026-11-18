---
id: "ADR-0004"
title: Authentication happens at the API gateway
status: accepted
date: 2026-11-18
deciders: [security lead, tech lead]
---

# ADR-0004: Authentication happens at the API gateway

## Context
Every service parsing JWTs means every service can get token validation wrong.

## Decision
The gateway verifies the JWT and forwards the subject as `x-gateway-user`. Services trust only that
header, never parse tokens, and enforce authorization (who may do what to which resource) themselves.

## Alternatives considered
- JWT validation in each service: duplicated, inconsistent.
- mTLS between services only: does not carry the end-user identity.

## Consequences
Services must never be reachable except through the gateway (network policy). Authorization is still
the service's job: authenticated is not the same as allowed.

## Reconsider when
A service must be reachable without the gateway.
