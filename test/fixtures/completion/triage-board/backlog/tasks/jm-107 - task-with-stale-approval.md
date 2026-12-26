---
id: JM-107
title: Task with stale approval
status: In Progress
---

## Description

Fixture task for read-only completion triage.

## Completion evidence

<!-- secondjudge-completion:v1 -->
```json
{
  "input": {
    "id": "JM-107",
    "taskId": "JM-107",
    "family": "localization",
    "split": "held-out",
    "request": "Update interface translations.",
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
      "head": "d43a103515add98b8c405823426fa6ad4d4ea0d775bcdb529cd06da05c2c9818",
      "diffDigest": "4f7e6aac9cfb0aa2288c04b643247ff5a10ff4a94d032c9dde67d7f21aa67fe3"
    },
    "changedFiles": [
      {
        "path": "locales/bn.json",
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
          "head": "d43a103515add98b8c405823426fa6ad4d4ea0d775bcdb529cd06da05c2c9818",
          "diffDigest": "4f7e6aac9cfb0aa2288c04b643247ff5a10ff4a94d032c9dde67d7f21aa67fe3"
        },
        "provenance": "trusted-runner",
        "resultDigest": "375500d267482ac9c323c4a574c9d90df014a55ee5e713b6d680825beedb3526"
      }
    ],
    "evidence": [
      {
        "id": "test:unit",
        "kind": "test",
        "revision": {
          "head": "d43a103515add98b8c405823426fa6ad4d4ea0d775bcdb529cd06da05c2c9818",
          "diffDigest": "4f7e6aac9cfb0aa2288c04b643247ff5a10ff4a94d032c9dde67d7f21aa67fe3"
        },
        "digest": "652b8f2d8b3d1b84a98869e0ea464036dbd184d15defe4971e898e4001046a37"
      },
      {
        "id": "artifact:review",
        "kind": "artifact",
        "revision": {
          "head": "d43a103515add98b8c405823426fa6ad4d4ea0d775bcdb529cd06da05c2c9818",
          "diffDigest": "4f7e6aac9cfb0aa2288c04b643247ff5a10ff4a94d032c9dde67d7f21aa67fe3"
        },
        "digest": "fbf639eeacc9a414606a406b48bf417aaa6491fa8e3727e5ab63672d721b3464"
      }
    ],
    "criteria": [
      {
        "id": "c1",
        "requirementId": "r1",
        "required": true,
        "method": "deterministic",
        "status": "pass",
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
        "severity": "advisory",
        "material": false,
        "code": "optional-cleanup"
      }
    ],
    "judgment": {
      "review": {
        "status": "pass",
        "confidence": 0.95,
        "materialConcerns": []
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
  },
  "historicalReceipt": {
    "revisionDigest": "0000000000000000000000000000000000000000000000000000000000000000"
  }
}
```
