---
id: JM-101
title: Ready docs change
status: In Progress
---

## Description

Fixture task for read-only completion triage.

## Completion evidence

<!-- secondjudge-completion:v1 -->
```json
{
  "input": {
    "id": "JM-101",
    "taskId": "JM-101",
    "family": "docs",
    "split": "calibration",
    "request": "Update documentation.",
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
      "head": "45cdb46162b66e6d4a3c9f38383ddae0af0e60daebd3ff88c4104d93778c5144",
      "diffDigest": "84a991a81dee00a24f5401889157b5ee780a4b53638e82ce05a0a9cb3c62b3c0"
    },
    "changedFiles": [
      {
        "path": "docs/guide.md",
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
          "head": "45cdb46162b66e6d4a3c9f38383ddae0af0e60daebd3ff88c4104d93778c5144",
          "diffDigest": "84a991a81dee00a24f5401889157b5ee780a4b53638e82ce05a0a9cb3c62b3c0"
        },
        "provenance": "trusted-runner",
        "resultDigest": "b91c703f01f7f408f20f53fb0403218e230cb23712e944cd4bf718e1fc2d4c92"
      }
    ],
    "evidence": [
      {
        "id": "test:unit",
        "kind": "test",
        "revision": {
          "head": "45cdb46162b66e6d4a3c9f38383ddae0af0e60daebd3ff88c4104d93778c5144",
          "diffDigest": "84a991a81dee00a24f5401889157b5ee780a4b53638e82ce05a0a9cb3c62b3c0"
        },
        "digest": "9075169c1153d2aa7277716089ef443c106142da6c099d1dcd3e24b295067ffb"
      },
      {
        "id": "artifact:review",
        "kind": "artifact",
        "revision": {
          "head": "45cdb46162b66e6d4a3c9f38383ddae0af0e60daebd3ff88c4104d93778c5144",
          "diffDigest": "84a991a81dee00a24f5401889157b5ee780a4b53638e82ce05a0a9cb3c62b3c0"
        },
        "digest": "7d28b80f035c947e4db47fc4ad9cdbe40b6045eefd5380492c003461f5d58b4f"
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
    "revisionDigest": "84a991a81dee00a24f5401889157b5ee780a4b53638e82ce05a0a9cb3c62b3c0",
    "note": "old strict approval"
  }
}
```
