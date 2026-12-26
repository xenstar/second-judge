---
id: JM-103
title: Incomplete feature
status: In Progress
---

## Description

Fixture task for read-only completion triage.

## Completion evidence

<!-- secondjudge-completion:v1 -->
```json
{
  "input": {
    "id": "JM-103",
    "taskId": "JM-103",
    "family": "feature",
    "split": "held-out",
    "request": "Add a bounded application feature.",
    "requirements": [
      {
        "id": "r1",
        "text": "The requested observable behavior is implemented."
      },
      {
        "id": "r2",
        "text": "The behavior is coherent in its surrounding user flow."
      }
    ],
    "revision": {
      "head": "639c2f81ca80fd3844ee37e21f5abcda37606e4194c403fe1803a734dc0ae7af",
      "diffDigest": "0981b73c8cffe5aa36cf95da6b932cd799f5ec939020202f464a5392977ccd26"
    },
    "changedFiles": [
      {
        "path": "src/feature.ts",
        "changeType": "modify"
      }
    ],
    "operations": [
      "edit"
    ],
    "declaredRisk": "low",
    "checks": [
      {
        "id": "required-tests",
        "name": "required tests",
        "command": [
          "npm",
          "test"
        ],
        "required": true,
        "exitCode": 1,
        "skipped": false,
        "revision": {
          "head": "639c2f81ca80fd3844ee37e21f5abcda37606e4194c403fe1803a734dc0ae7af",
          "diffDigest": "0981b73c8cffe5aa36cf95da6b932cd799f5ec939020202f464a5392977ccd26"
        },
        "provenance": "trusted-runner",
        "resultDigest": "94cff58605b614109af6fa889936f64f3c6cdf346371a614ffcc9214b47dba05"
      }
    ],
    "evidence": [
      {
        "id": "test:unit",
        "kind": "test",
        "revision": {
          "head": "639c2f81ca80fd3844ee37e21f5abcda37606e4194c403fe1803a734dc0ae7af",
          "diffDigest": "0981b73c8cffe5aa36cf95da6b932cd799f5ec939020202f464a5392977ccd26"
        },
        "digest": "79d4fe8a1d9a0682f933cd5fe65b3cd6e0371ae8bb831d2a3d660011a2ac943e"
      },
      {
        "id": "artifact:review",
        "kind": "artifact",
        "revision": {
          "head": "639c2f81ca80fd3844ee37e21f5abcda37606e4194c403fe1803a734dc0ae7af",
          "diffDigest": "0981b73c8cffe5aa36cf95da6b932cd799f5ec939020202f464a5392977ccd26"
        },
        "digest": "2bb3792708bcbd64075363ef72c023940bc05cd388af141503af03b72f931691"
      }
    ],
    "criteria": [
      {
        "id": "c1",
        "requirementId": "r1",
        "required": true,
        "method": "deterministic",
        "status": "fail",
        "evidenceIds": [
          "test:unit"
        ]
      },
      {
        "id": "c2",
        "requirementId": "r2",
        "required": true,
        "method": "judgment",
        "status": "pass",
        "evidenceIds": [
          "artifact:review"
        ]
      }
    ],
    "findings": [
      {
        "id": "f1",
        "severity": "blocking",
        "material": true,
        "code": "required-behavior"
      }
    ],
    "judgment": {
      "review": {
        "status": "changes_requested",
        "confidence": 0.9,
        "materialConcerns": [
          "Unresolved requirement"
        ]
      }
    }
  },
  "rules": {
    "requiredCheckIds": [
      "required-tests"
    ],
    "requiredCriterionIds": [
      "c1",
      "c2"
    ]
  }
}
```
