---
id: JM-102
title: Feature with stale evidence
status: In Progress
---

## Description

Fixture task for read-only completion triage.

## Completion evidence

<!-- secondjudge-completion:v1 -->
```json
{
  "input": {
    "id": "JM-102",
    "taskId": "JM-102",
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
      "head": "cb79f46771618c711af6edbe53cab3c680d64d2341b5ee81e8ec2e4029bc9ea5",
      "diffDigest": "7bba1a59f6ce3198d962442c91ad7a1b698c664a1985a5bd83098f14cb3ea07d"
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
        "exitCode": 0,
        "skipped": false,
        "revision": {
          "head": "cb79f46771618c711af6edbe53cab3c680d64d2341b5ee81e8ec2e4029bc9ea5",
          "diffDigest": "a8a110b31abf454cacea9d6a8468763c7b3b3e276575a4313c11e0128ff16712"
        },
        "provenance": "trusted-runner",
        "resultDigest": "3c28be462b2385d327cdecbb809430f5a9842f6bbca43f810f1f23dc43eff9a4"
      }
    ],
    "evidence": [
      {
        "id": "test:unit",
        "kind": "test",
        "revision": {
          "head": "cb79f46771618c711af6edbe53cab3c680d64d2341b5ee81e8ec2e4029bc9ea5",
          "diffDigest": "a8a110b31abf454cacea9d6a8468763c7b3b3e276575a4313c11e0128ff16712"
        },
        "digest": "9e24bb88bb7c569b4be32df9fea63c358d2fe65d3ef2f15f7fcc8b6cd83d701f"
      },
      {
        "id": "artifact:review",
        "kind": "artifact",
        "revision": {
          "head": "cb79f46771618c711af6edbe53cab3c680d64d2341b5ee81e8ec2e4029bc9ea5",
          "diffDigest": "7bba1a59f6ce3198d962442c91ad7a1b698c664a1985a5bd83098f14cb3ea07d"
        },
        "digest": "e44dc8aeb6e07085d3ddda626ad8a7522c03a1c06cd42f0b6911a8defce9bcae"
      }
    ],
    "criteria": [
      {
        "id": "c1",
        "requirementId": "r1",
        "required": true,
        "method": "deterministic",
        "status": "unknown",
        "evidenceIds": [
          "test:unit"
        ]
      },
      {
        "id": "c2",
        "requirementId": "r2",
        "required": true,
        "method": "judgment",
        "status": "unknown",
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
        "status": "unresolved",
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
