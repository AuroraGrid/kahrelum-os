# KAHRELUM first-buyer fixes — deployment handoff (Dec 11, 2026)

Status: **Source prepared on a review branch; NOT deployed.** These edits are not evidence that live Firebase Hosting has changed. 

## Issue A: buyer inquiry conversion
- `pilot.html` now provides a direct preaddressed email CTA plus the existing detailed email-draft fallback. Both require a buyer to press Send in their own email app. The public site still **does not** automatically receive, store or log a lead. Both `PILOT.md` and `pilot-page.md` disclose this truth.
- A real server-side lead receiver remains **BLOCKED** pending an authorized, privacy-reviewed intake service, secure notification and retention policy, anti-spam controls, and real delivery verification. Do not invent a backend, write unauthenticated Firestore records, or send visitor details to an undisclosed third party. Do not claim conversion events for draft/copy clicks.
- After a verified receiver exists, reproduce that the public form fails to create a verified lead now (RED), then implement a single explicit-consent POST with submission ID, abuse protection, no confidential attachments, bounded retention, and both success/failure readback (GREEN). Test manual fallback and privacy policy before shipping.

## Issue B: sample/offer mismatch
- `sample.html` is a standalone, clearly **100% synthetic** retrospective example showing exactly 3 fictional closed decisions in one approval workflow, with cutoff evidence, invented policy, challenge, FIT/NO FIT and limitations.
- `pilot.html` now points its buyer-facing sample links to `/sample`, while preserving broader five-case gallery at `/decision-assurance-samples`.
- The previously live `/sample` can differ. Its existing hosted bytes, other pages, data, assets and host configuration **must** be preserved unless individually verified and approved for change.

## Production release gate — must complete on authenticated Firebase workstation
1. Fetch the currently finalized live `kahrelum-public-hosting` version, verified SHA/Hosting configuration, and current branch status.
2. Add a dedicated guarded `buyer-first-sale` profile to the existing publisher wrapper to overlay *only* `/sample.html` and apply pinned unique-string surgical updates to *only* `/pilot.html`, with explicit allowlist and route readback. Do not use the broad `full` or `publishing` profile.
3. Reproduce baseline: live `/sample` shows the mismatched prospective case and live `/pilot` lacks the direct CTA. If baseline differs, STOP and reconcile rather than clobber.
4. Run targeted tests (including duplicate anchors, idempotency, safe manual-send wording, and diff allowlist), then repository's full test suite.
5. Run `scripts/deploy-unified-firebase.ps1 -Plan -Profile buyer-first-sale` and `-Preview` on authenticated workstation after script has been safely updated. Inspect responsive preview and /sample/ /pilot/ links; verify form never reports an unsent email as submitted.
6. Promote **only** the exact preview after live-state compare-and-swap holds. Read back /sample and /pilot with expected contents and verify the production-only files/hashes remain unchanged. Record deployment ID and SHA.
7. Only then mark the sample/CTA source as *live*. Do not mark actual server-side lead capture fixed until a secure receiving endpoint has been demonstrated.

Commercial outreach: Systems Limited and tkxel outreach were accepted by Gmail on Dec 11 from `hr185882@gmail.com` as assistant to Hasan Raza Kazmi. Preserve separate receipts, do not duplicate emails or treat accepted send as human delivery.
