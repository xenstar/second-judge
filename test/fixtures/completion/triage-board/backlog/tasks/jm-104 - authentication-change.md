---
id: JM-104
title: Authentication change
status: In Progress
---

## Description

Fixture task for read-only completion triage.

## Completion evidence

<!-- secondjudge-completion:v1 -->
```json
{
  "input": {
    "id": "JM-104",
    "taskId": "JM-104",
    "family": "auth",
    "split": "held-out",
    "request": "Change authentication behavior.",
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
      "head": "96cfe6c71387c7e363148ec9a4c13a6c707cb050032bd6c6fbf8c79e0e6ff55f",
      "diffDigest": "12adaa9e5097280a85b622500b8747d5e982da73a21fdb6f757b10fe7f183d83"
    },
    "changedFiles": [
      {
        "path": "src/auth/session.ts",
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
          "head": "96cfe6c71387c7e363148ec9a4c13a6c707cb050032bd6c6fbf8c79e0e6ff55f",
          "diffDigest": "12adaa9e5097280a85b622500b8747d5e982da73a21fdb6f757b10fe7f183d83"
        },
        "provenance": "trusted-runner",
        "resultDigest": "35af4aee360d0397af35ba5a535a278dd79a2fe0a8f1f498165325ed7699d4ce"
      }
    ],
    "evidence": [
      {
        "id": "test:unit",
        "kind": "test",
        "revision": {
          "head": "96cfe6c71387c7e363148ec9a4c13a6c707cb050032bd6c6fbf8c79e0e6ff55f",
          "diffDigest": "12adaa9e5097280a85b622500b8747d5e982da73a21fdb6f757b10fe7f183d83"
        },
        "digest": "a248826ee62aa0283457d1fd346b825e7267dd6e97728d383837a285789341d3"
      },
      {
        "id": "artifact:review",
        "kind": "artifact",
        "revision": {
          "head": "96cfe6c71387c7e363148ec9a4c13a6c707cb050032bd6c6fbf8c79e0e6ff55f",
          "diffDigest": "12adaa9e5097280a85b622500b8747d5e982da73a21fdb6f757b10fe7f183d83"
        },
        "digest": "158b10069f53dd6fa0947b776ff4692d2ea05a7df12cb044f7d028c7981a27d5"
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
  }
}
```
