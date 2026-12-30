# Night watch independent blind review, round 1

Catalog: edabaa852c16148313e44ca312b7bf40a245d548abc78e7317b3e32ca69ee8e5

## Built

Recorded the following choices from the ungraded export before reviewing sources or any additional claims. Letters follow the order of the four options in each case.

| Variant | Pick | Verdict | Evidence and source |
|---|---|---|---|
| payslip/1 | B | PASS | The payroll office denies a run and the sender domain differs. Remove all four links and notify drivers. Zero recorded clicks cannot exclude exposure. T1566.002, AT-2(3), SC-37, IR-4. |
| payslip/2 | D | PASS | The destination differs from the displayed host and a password was submitted. Secure the account and investigate the message even with a confirmed sender. T1566.002, IA-5, AC-12, Sessions. |
| relay/1 | A | PASS | An unapproved forward survives unrelated changes. Record and remove the rule and address the session that created it. T1114.003, AU-9, AC-12, IR-4. |
| relay/2 | C | PASS | The callback, internal recipient and Thursday date fit the pilot. Document the Friday check. T1114.003 identifies the behavior under review, with no evidence of abuse. CM-3, AU-6(9). |
| parcel/1 | B | PASS | Three delivered attachments remain available. The sender denies them. Remove all three and check opens even after a clean gateway pass. T1566.001, SI-3, IR-4. |
| parcel/2 | D | PASS | Mail removal is complete. Unexpected execution after opening the file warrants endpoint isolation, artifact preservation and a session review. T1566.001, SC-7(20), IR-4(12), AU-6. |
| schedule/1 | D | PASS | The dispatcher independently confirms a correction and both message IDs match authoritative records. Preserve the corrected timetable. AU-6(3), AU-6(9), IR-5. |
| schedule/2 | A | OPEN | The office disowns the lookalike correction and only the original is logged. Withdraw it and check exposure. Make the login link explicit and label suspected T1566.002. AT-2(3), IR-4. C01-F1. |
| push/1 | A | OPEN | A live session follows the accidental approval. End it and secure authentication. Nine denials plus one approval conflicts with the summary count. T1621, AC-12, IA-5, Sessions. C01-F2. |
| push/2 | C | OPEN | Passed password checks and denied prompts place the risk at the password step. There is no new session. The lesson should identify which evidence establishes password use. T1621, IA-5, MFA. C01-F2. |
| roster/1 | A | PASS | The known VPN exit, device certificate and owner corroborate both events. Preserve that correlation without muting other crews' alerts. Travel, IA-3, AU-6(9). |
| roster/2 | D | PASS | The second session lacks a managed device and approved exit. The user disowns it. Contain that session and review the account. Travel, AC-2(12), AC-12, IA-5. |
| keys/1 | C | PASS | The retired service has no remaining job but logged in overnight. Disable the obsolete account and trace the login. AC-2, AC-2(3), AU-6. |
| keys/2 | A | PASS | The sole live reader made the expected login. Verify the replacement before retiring the old credential to preserve dispatch. IA-5, CM-3(2), AC-2. |
| consent/1 | D | PASS | The mailbox grant is active and 60 reads occurred. Remove the permission, invalidate access and assess reads. Changing a password alone leaves app consent unresolved. Grants, Sessions, IA-13(3), AU-6. |
| consent/2 | B | OPEN | Only availability data is needed. Reject the excessive pending request. A platform block can also reject it, contrary to one explanation. Requests, AC-6, AC-3(12). C01-F3. |
| locker/1 | C | PASS | Ongoing inaccessible files and a ransom demand indicate suspected encryption. Isolate the laptop from the mounted share, preserve evidence and protect the fallback. T1486, SC-7(20), IR-4, CP-9. |
| locker/2 | A | PASS | Containment and rebuild are complete. Verify restoration from the clean copy predating encryption before returning to service. T1486, CP-9(1), CP-9(2), CP-10. |
| update/1 | C | PASS | The approved signer, digest and rollout window corroborate this release. A filename alone cannot verify a future package. CM-14, SI-7(15), CM-3. |
| update/2 | A | PASS | The failed signature, different digest and unapproved execution require containment of this tablet. Preserve the installer for review. CM-14, SI-7, SC-7(20), IR-4(12). |
| badge/1 | C | OPEN | Active sessions and an unlocked missing tablet call for separate local and account containment. Device reachability alone does not establish remote lock support with the screen lock disabled. AC-11, AC-12, AC-19. C01-F4. |
| badge/2 | D | PASS | A matched serial, continuous custody, locked tablet and no sessions explain the report. Record the finding before closing. CM-8, PE-20, AU-6(6). |
| sensor/1 | B | PASS | The common route vanished just before all six healthy agents went silent. Restore only the approved route and verify all six feeds. CM-3, SI-4(16), SI-4(9). |
| sensor/2 | A | PASS | Five peers continue reporting. Isolate the changed endpoint and investigate its stopped agent and altered policy before restoring monitoring. SI-4(23), CM-6, SC-7(20), SI-6. |
| bridge/1 | B | PASS | A guest reached dispatch through a stale exception. Remove it and verify network separation even if a directory link is hidden. SC-7, SC-7(5), SI-6. |
| bridge/2 | C | OPEN | Correlated denials and no guest sessions explain these attempts. The explanation asserts a permit is absent without evidence from the rule set. SC-7, AU-6(3), SI-6. C01-F5. |
| tunnel/1 | C | OPEN | The device, time and observed traffic fit approval. Check expiry at midnight. The rule's effective scope needs verification before claiming other destinations are blocked. AC-17, SC-7(5), SI-6. C01-F5. |
| tunnel/2 | D | PASS | The time and database destination both exceed authorization. Disconnect and investigate database activity. A narrower tunnel would still exceed the window. AC-17(9), AC-4, AU-6. |
| lookup/1 | A | PASS | Station 3 alone differs and has an unapproved local override. Remove it and verify local resolution before considering a zone change. BIND, SC-21, CM-6. |
| lookup/2 | D | PASS | The authoritative value is wrong everywhere. Correct the zone and verify refreshed caches. A temporary block cannot repair the record. BIND, SC-20, SC-21, CM-3(2). |
| freight/1 | D | PASS | Time, endpoints and volume match the signed archive record and explain the spike. Keep monitoring future copies. AU-6(3), SI-4(4), SI-4(11). |
| freight/2 | A | PASS | The live database transfer has no authorized job or destination. Stop that flow and preserve its records. Throttling still permits data transfer. SC-7(10), SI-4(11), AU-9, IR-4. |
| snapshot/1 | A | PASS | Two integrity failures undermine the latest copy. Protect the intact fallback and verify a fresh copy by restoring it. CP-9, CP-9(1), CP-9(2). |
| snapshot/2 | C | OPEN | Verification and a larger-host restore point to insufficient scratch space. Increase it and retest. Separate storage for archives and scratch is possible but unstated. Restore, CP-9(2), CP-10. C01-F6. |
| certificate/1 | B | PASS | Independent clocks agree the served certificate expired. Keep validation enabled, renew and verify the presented chain and host. OpenSSL, IA-5(2), SC-17, SC-45. |
| certificate/2 | C | PASS | The sole failure occurs three years ahead on one tablet. Restore trusted time and retest normal certificate validation. OpenSSL, SC-45, IA-5(2). |
| restart/1 | D | PASS | One matching event and timestamp, one approved restart and healthy checks explain duplicate notices. Record the evidence without muting future failures. AU-3, AU-6(3), CM-3. |
| restart/2 | A | OPEN | Two distinct events and a crash after the release warrant tested rollback and client checks. Only the second event is identified as a crash. CP-10, CM-3(2), AU-3. C01-F10. |
| permissions/1 | D | OPEN | A staff read succeeds under broad inherited access. Remove the effective grant and audit reads. The evidence shows staff access, while the explanation suggests any link holder. ACL, AC-3, AC-6, AU-6. C01-F7. |
| permissions/2 | C | PASS | Listing and document reads are distinct. The allowed listing, failed staff read and approved reader audit match policy. ACL, AC-3, AU-6. |
| bucket/1 | B | PASS | An anonymous read exposed private forms. Remove the public authorization and use protected logs to assess actual downloads. A rename or suppressed email leaves the policy unresolved. Blob, AC-22, AU-9, AU-6. |
| bucket/2 | D | PASS | The public area holds approved blank forms. Private reads require sign-in. Document the exact resource and publication authority. Blob, AC-14, AC-22. |
| quota/1 | A | OPEN | A confirmed job is under its signed ceiling. Monitor it through completion. Raising a budget and suppressing notices need not change an enforced spending cap. Budget, CM-3, SC-6. C01-F8. |
| quota/2 | C | OPEN | The owner denies a growing job under a retired role. Stop it and contain the initiating identity. Confirm whether its session is still live. Budget, AC-2(12), AC-12, IR-4. C01-F8. |
| invoice/1 | B | PASS | The retry concerns the alert queue. One delivery ID and one accepted mail trace distinguish a duplicate notification from an extra send. Queue, AU-3, AU-6(3). |
| invoice/2 | A | OPEN | Two IDs and different recipients establish a disclosure. Escalate it. Confirm the new rule caused the second delivery before disabling it in preference to pausing the flow. IR-9, IR-6, AU-6(3), CM-3. C01-F9. |
| expiry/1 | B | PASS | No roles or sessions exist. Cancel the live pending invitation and verify it can no longer be accepted. Deleting an email copy cannot do this. Guest, AC-2, PS-7. |
| expiry/2 | A | PASS | The invitation is already accepted. Revoke the active role and session and review post-contract edits. Guest, AC-3(8), AC-12, AU-6, Sessions. |
| lantern-1/1 | D | OPEN | All 60 copies were delivered. Remove them and identify recipients. A delivery count alone cannot tell which users followed the access link. Label suspected T1566.002. IR-4, AU-3, SI-8. C01-F1. |
| lantern-1/2 | A | OPEN | Release is imminent but no delivery occurred. Keep the messages held and preserve a sample. State whether this invitation contains the same link before applying T1566.002. SI-8, IR-4, IR-4(12). C01-F1. |
| lantern-2/1 | A | PASS | A disputed file-read grant and active token require distinct action. Remove authorization and ensure token access actually ends before relying on containment. Grants, Sessions, AC-3(8), IA-13(3). |
| lantern-2/2 | D | OPEN | One request is pending. Reject it and review similar requests. An approval-workflow block can already reject the request. Clarify the separate temporary control. Requests, AC-3(12), IR-4(4). C01-F3. |
| lantern-3/1 | C | PASS | Four reads succeeded before the block. Retain audit records and assess the impact with the affected owners. Later denials cannot undo earlier reads. AU-6, AU-9, IR-6, IR-9. |
| lantern-3/2 | B | PASS | The entire interval is covered. All requests failed, no grants remain and the block was tested. Preserve the record and monitor. AU-3, AU-6, SI-6, IR-5. |
| signal-1/1 | D | PASS | A single disabled agent and unauthorized change with a healthy collector justify isolating that screen and securing logs. SI-4(16), SI-4(23), SC-7(20), AU-9. |
| signal-1/2 | A | PASS | All agents are buffering and the shared uplink failed. Restore transport while protecting local records and service. SI-4(16), AU-5, AU-9, CP-10. |
| signal-2/1 | D | PASS | The repair path allowed payroll access outside its collector-only remit. Remove excess reach and investigate the successful connection. AC-4, SC-7(5), AU-6. |
| signal-2/2 | C | PASS | Only the authorized collector is reachable within the window. Preserve that route and check it expires as scheduled. AC-4, SC-7(5), SI-6. |
| signal-3/1 | C | PASS | The collector lacks five minutes held on the original screens. Recover those records and verify integrity and continuity before closing the gap. AU-6(3), AU-9(3), AU-11. |
| signal-3/2 | B | PASS | Matching signed events, IDs and content explain the retry. Deduplicate the review view while retaining original records and order. Queue, AU-7, AU-9. |
| snow-1/1 | A | PASS | The edit link exposes personal information beyond the approved group. Disable it, audit past access and use restricted sharing. Adding a group alone leaves the public path active. AC-21, AC-22, AU-6. |
| snow-1/2 | D | PASS | The approved reader group is missing. Restore that group's read permission as documented without creating public access. AC-3(7), AC-6, CM-3. |
| snow-2/1 | D | OPEN | The duty office denies the extra message and its link asks for sign-in. Quarantine it and check exposure. Label suspected T1566.002. AT-2(3), IR-4. C01-F1. |
| snow-2/2 | C | PASS | Both the signed record and independent callback confirm the exact message and destination. Record and release that revision. AU-6(9), SC-37, IR-5. |
| snow-3/1 | B | PASS | Temporary edit privileges and sessions outlasted approval. Revoke both and test effective access because revocation can lag. AC-2, AC-3(8), AC-12, SI-6, Sessions. |
| snow-3/2 | D | PASS | No temporary roles or sessions remain and the new denial test confirms removal. Document the evidence and close. AC-3(8), SI-6, AU-6, IR-5. |

## Decisions

I chose one response per variant using the stated evidence. I favored containment when access or damage was ongoing, narrow recovery after containment, and documented closure when independent records resolved the alert. An OPEN verdict flags an evidence or teaching issue even if the selected action remains defensible.

## Findings

- P2 C01-F1 Several fake mail links lack the technique used for comparable payroll links. Mark suspected T1566.002 for the imitation timetable in schedule/2, delivered Lantern invitation and snow-2/1. Show the login link in schedule/2 and the held Lantern sample if it contains one. Preserve the distinction between copies, recipients and confirmed readers. Sixty copies alone do not establish 60 different people or any clicks.
- P2 C01-F2 The push/1 summary reports nine prompts. Nine denials followed by an approval total ten. In push/2, identify successful password checks as the evidence that someone knew the password. A denied challenge alone cannot establish that. T1621 allows more than one way for prompts to arise.
- P2 C01-F3 The reasoning in consent/2 and lantern-2/2 assumes an app block leaves approval pending. Entra's blocking action denies the request. To teach a separate temporary measure, explicitly describe pausing app sign-in outside the approval queue.
- P2 C01-F4 In badge/1 the tablet has no screen lock. Establish that the management service can enforce a remote lock on this device, and that the team can verify it took effect.
- P2 C01-F5 Network observations show what happened. They cannot establish the entire rule set. In bridge/2 drop the assertion that a permit is absent or show the rule review. In tunnel/1 establish that the effective rule permits only the clock server before claiming a narrower configuration is already in place.
- P3 C01-F6 In snapshot/2 identify scratch space as a separate volume before claiming removal of retained archives could never free that space. The successful alternate restore already supports fixing the workspace.
- P3 C01-F7 In permissions/1 qualify the saved-link warning to cover staff. No successful read by an outsider is demonstrated. Verify effective child permissions after the change because inheritance behavior varies.
- P2 C01-F8 The quota debrief treats a budget as an enforced cap. Specify an actual job limit and distinguish it from notification settings. For quota/2 confirm the initiating session remains active or call for checking its status before revocation.
- P2 C01-F9 In invoice/2 identify the routing rule in the misdelivery trace. Its recent creation alone does not establish causality. Without that link, pausing the flow until the cause is known is also defensible. The disclosure still requires escalation.
- P3 C01-F10 In restart/2 only event 318 is identified as a crash. Refer to a crash following deployment or identify both crash records.

## Verification

Official sources: checked

I read 66 evidence variants, 264 choices and 330 ungraded statements grouped under 33 topics. I recorded each pick before opening the statements or official reference records. I checked the claims against the controls and product references below. The table links each decision and its related explanations to those sources. There are 49 PASS rows and 17 OPEN rows. I did not compare picks with a grading key or inspect implementation files.

I checked all ten supplied ATT&CK mappings against five active Enterprise ATT&CK records. The other 56 variants have no supplied ID. A technique describes a behavior under investigation and does not by itself establish malicious intent. The fictional evidence, workflow, handoffs and job timing are scenario facts. The controls support the defensive reasoning. Product documentation illustrates particular implementations and clarifies where the story must specify its own behavior.

### Official references

- Control numbers refer to [NIST SP 800-53 Rev. 5.2.0, official OSCAL catalog](https://raw.githubusercontent.com/usnistgov/oscal-content/main/nist.gov/SP800-53/rev5/json/NIST_SP-800-53_rev5_catalog.json). Parentheses identify control enhancements.
- Technique IDs refer to [MITRE Enterprise ATT&CK STIX](https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json). I checked [T1566.002 Spearphishing Link](https://attack.mitre.org/techniques/T1566/002/), [T1566.001 Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/), [T1114.003 Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/), [T1621 Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621/) and [T1486 Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486/).
- Microsoft Entra documents [Sessions](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/users/users-revoke-access.md), [Grants](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/manage-application-permissions.md), [Requests](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/review-admin-consent-requests.md), [Travel](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/id-protection/howto-identity-protection-investigate-risk.md), [MFA](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/authentication/how-to-mfa-number-match.md) and [Guest](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/redemption-experience.md) redemption. [Guest reset](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/reset-redemption-status.md) documents retained group and app assignments.
- Microsoft Azure documents [ACL](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/data-lake-storage-access-control.md) inheritance, [Blob](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/anonymous-read-access-prevent.md) anonymous access, [Budget](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md) alerts, [Queue](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/service-bus-messaging/duplicate-detection.md) duplicate detection and [Restore](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/backup/backup-azure-vms-automation.md) target storage.
- [BIND](https://github.com/isc-projects/bind9/blob/main/doc/arm/reference.rst) covers response policy overrides and cache lifetimes. [OpenSSL](https://github.com/openssl/openssl/blob/master/doc/man1/openssl-verification-options.pod) documents certificate validity periods, current time and hostname verification. Direct RFC retrieval was unavailable. No specific vendor's remote-lock capability was established for the fictional tablet.

## Repeat check

I compared C01-F1 through C01-F10 with L-001 through L-011 after writing the independent findings. L-011 records the same source-access problem encountered in this review, including the missing device documentation relevant to C01-F4. It is one occurrence. No earlier lesson describes a repeated content defect among these findings.
