# Independent content review 02

Reviewer: Blind 02, night watch

Catalog: f2e12af329ef80bc49aa266a8389214dfd4a1153bdf0729df85a4a80a203724d

## Built

Recorded one independent choice per report from the ungraded export. This handoff covers defensive content only.

## Decisions

I read each report on its own and used the order of the four options as A through D. I saved all 66 choices before reading the explanations, lessons, technique labels or official sources. I did not inspect scenario files or an answer key.

## Verification

Official sources: checked

I checked 330 ungraded statements across 66 variants, including the lesson and four explanations for each. The 13 technique labels use five active Enterprise ATT&CK records. They describe suspected or observed behavior. In particular, an alert about a suspicious attachment does not establish that anyone opened it.

Each report supports one choice on its own. For example, the collector cases separate the loss of a shared route from a single disabled agent. The travel cases require corroboration beyond location. My choices included 19 A, 12 B, 16 C and 19 D. In 27 cases my choice was among the longest options by character count. Grading belongs to the integrating reviewer.

| Variant | Choice | Result | Evidence and source |
| --- | --- | --- | --- |
| payslip/1 | B | PASS | Payroll denies the run. Removing every delivered link protects the four recipients even if the logo looks right. T1566.002, AT-2(3), IR-4. |
| payslip/2 | D | PASS | The sender checks out but the destination differs and a password was submitted. Both mailbox and credential exposure matter. T1566.002, IA-5, Sessions. |
| relay/1 | A | PASS | The owner disowns an active external forwarding rule. Preserve the details, stop the rule and address the session that could reinstate it. T1114.003, AC-12, IR-5. |
| relay/2 | C | PASS | The ticket, owner, address and Thursday timing support a documented closure with a Friday check. CM-3, AC-4, AU-6. |
| parcel/1 | B | PASS | Three copies arrived, so a prospective block or a single removal leaves exposure. Check for opens. T1566.001, SI-3, IR-4. |
| parcel/2 | D | PASS | Unexpected execution still warrants isolation and session review after mail removal. Preserve the device evidence. T1566.001, IR-4(2), IR-5, Sessions. |
| schedule/1 | D | PASS | Both identifiers match dispatch records and the issuer confirms the correction. AU-6(3), IR-5. |
| schedule/2 | A | PASS | The extra sign-in link conflicts with the dispatch record. Withdraw it and check who followed it. T1566.002, AT-2(3), IR-4. |
| push/1 | A | PASS | An accidental approval created a live session. End it and address the credential and factors. T1621, AC-12, IA-5, Sessions, MFA. |
| push/2 | C | PASS | All prompts failed after valid password checks. Treat the credential as compromised and review the factors. T1621, IA-5, Risk, MFA. |
| roster/1 | A | PASS | The approved VPN exit, matching device and owner confirmation explain the travel alert. Risk, IA-3, AU-6. |
| roster/2 | D | PASS | The conductor disowns the session and neither route nor device checks out. Contain that access and verify account security. Risk, Sessions, AC-2(12). |
| keys/1 | C | PASS | Retirement and zero dependencies make the recent successful login anomalous. Disable the account and trace the login. AC-2(3), AC-2(12), AU-6. |
| keys/2 | A | PASS | The only live reader needs a tested transition. A rename cannot replace its credential. CM-3(2), IA-5, AC-2. |
| consent/1 | D | PASS | A grant exists and 60 reads occurred. Address the grant, active access and past use separately. Grants, Sessions, AU-6. |
| consent/2 | B | PASS | The request is pending and excessive for free/busy access. Reject it and narrow the scope. Consent, AC-6. |
| locker/1 | C | PASS | Live file damage threatens the mounted share. Isolate first and retain evidence for recovery. T1486, IR-4(2), IR-5, CP-9. |
| locker/2 | A | PASS | The rebuild and containment are complete. Verify recovery from the tested independent copy. T1486, CP-9(2), CP-10, Backup. |
| update/1 | C | PASS | The approved signer, digest and change window agree. A filename alone cannot verify future packages. CM-14, SI-7, CM-3. |
| update/2 | A | PASS | Execution combined with failed verification and no rollout supports isolation and evidence retention. CM-14, SI-7, IR-4(2), IR-5. |
| badge/1 | C | PASS | The report confirms remote lock capability. Verify the lock and separately revoke the active sessions. AC-11, AC-19, AC-12, Sessions. |
| badge/2 | D | PASS | The recovered serial, custody trail and absence of sessions support closure. CM-8, PE-20, IR-5. |
| sensor/1 | B | PASS | Six simultaneous gaps with healthy agents and a removed collector route support restoring that path and checking every feed. AU-5, CM-3, SI-6. |
| sensor/2 | A | PASS | Five peers still report. Investigate the local control change, contain that laptop and verify reporting after repair. AU-9, SI-4, IR-4(2). |
| bridge/1 | B | PASS | A guest reached the internal service. Removing the expired exception and testing separation addresses the effective path. SC-7, SC-7(5), SI-6. |
| bridge/2 | C | PASS | Every attempt was denied and the service confirms no sessions. Keep the correlated evidence. AU-6(3), SC-7. |
| tunnel/1 | C | PASS | Time, device, effective scope and observed destination all match the approval. Check expiry at midnight. AC-17, AC-6, SC-7(4). |
| tunnel/2 | D | PASS | The contract window elapsed and database traffic exceeds the approval. Disconnect and examine that activity. AC-17(9), AU-6. |
| lookup/1 | A | PASS | Only the station resolver has an override. Local policy can change a response despite a correct authoritative record. BIND, CM-6, SC-21. |
| lookup/2 | D | PASS | The authoritative value itself is wrong. Correct it and check refreshed answers because caches can retain earlier values. BIND, CM-3, SC-20. |
| freight/1 | D | PASS | The transfer matches the signed archive record in time, source, destination and size. Preserve the match without excluding future traffic. SI-4(4), AU-6(3), CP-9. |
| freight/2 | A | PASS | The ongoing flow has no approved destination or matching job. Target that flow and keep the records. AC-4, SI-4(4), IR-4(2), AU-9. |
| snapshot/1 | A | PASS | Two failed integrity checks justify preserving the good archive and testing a fresh backup. CP-9(1), CP-9(2), Backup. |
| snapshot/2 | C | PASS | The successful alternate restore isolates the workspace constraint. Deleting archives on a different volume cannot enlarge it. CP-4, CP-9(2). |
| certificate/1 | B | PASS | The name matches but independent clocks confirm expiry. Replace the certificate and test the served chain. OpenSSL, SC-45, IA-9. |
| certificate/2 | C | PASS | Only the fast tablet fails. Correcting its time preserves certificate validation. OpenSSL, SC-45. |
| restart/1 | D | PASS | Identical event details plus one recorded restart explain the two notifications. Correlate records and keep future alerts. AU-6(3), AU-7, Duplicates. |
| restart/2 | A | PASS | Distinct events include a crash with active client impact. Use the tested rollback and verify recovery. CM-2(3), CP-10. |
| permissions/1 | D | PASS | The read test confirms excess rights. Remove broad access, check child permissions and review prior use. ACL, AC-6, AU-6. |
| permissions/2 | C | PASS | Listing and document reads are distinct. Policy and the effective read test agree. ACL, AC-3, AU-6. |
| bucket/1 | B | PASS | Anonymous reads of private forms succeeded. Remove public rights and preserve logs to assess exposure. Blob, AC-22, IR-4, AU-9. |
| bucket/2 | D | PASS | Published blank forms have separate approval and the private store still rejects anonymous access. Blob, AC-22, SI-6. |
| quota/1 | A | PASS | The scheduler enforces the ceiling. Budget alerts provide notice, and the owner confirms this job is within scope. Budget, SC-6, CM-3. |
| quota/2 | C | PASS | The owner denies starting the expanding job. The session that started it remains live. Both require containment. Budget, AC-12, IR-4, SI-4. |
| invoice/1 | B | PASS | Matching IDs and a single mail trace support a retried alert. Sending another invoice would create a duplicate. Duplicates, AU-6(3). |
| invoice/2 | A | PASS | The second delivery reached another customer. Stop the faulty rule and report the disclosure. AC-4, IR-4, IR-6. |
| expiry/1 | B | PASS | Only a pending invitation remains. Invalidate it at the service and verify the result. Guest, AC-2, SI-6. |
| expiry/2 | A | PASS | The accepted invitation, editor role and live session require separate offboarding checks and an edit review. Guest, Sessions, AC-3(8), AU-6. |
| lantern-1/1 | D | PASS | Delivery has finished. Remove the 60 copies and identify recipients for exposure checks. T1566.002, SI-8, IR-4. |
| lantern-1/2 | A | PASS | The copies are still queued and release is imminent. Stop delivery and keep an investigative sample. T1566.002, SI-8, IR-5. |
| lantern-2/1 | A | PASS | The dispatcher disowns the approval but a grant and a live token exist. Address both at their enforcement points. Grants, Sessions, AC-3(8). |
| lantern-2/2 | D | PASS | Only a pending request exists. Deny this request and check for other requests separately. Consent, AC-6, AU-6. |
| lantern-3/1 | C | PASS | Four successful reads precede containment. Preserve the access history and assess actual impact. AU-6, AU-9, IR-6. |
| lantern-3/2 | B | PASS | Complete logs show only denials and a new test verifies enforcement. Keep evidence and monitor. AU-6, SI-6, IR-5. |
| signal-1/1 | D | PASS | One agent is disabled and the same screen has an unapproved change. Isolate that screen and retain records. AU-9, IR-4(2), IR-5. |
| signal-1/2 | A | PASS | All agents are buffering behind one failed link. Restore transport without losing the queued records or local service. AU-5, AU-9, CP-10. |
| signal-2/1 | D | PASS | Payroll was reachable beyond the ticket and a connection succeeded. Close that path and trace prior use. AC-4, SC-7(5), AU-6. |
| signal-2/2 | C | PASS | The collector is the sole destination and the window remains open. Preserve the narrow route and verify later removal. AC-6, SC-7(5), CM-3. |
| signal-3/1 | C | PASS | The signed local originals cover the missing five minutes. Recover the interval and check continuity. AU-6(3), AU-9, AU-11. |
| signal-3/2 | B | PASS | Identical events cover all minutes. Count each once in the review without changing source records. AU-7, AU-9, Duplicates. |
| snow-1/1 | A | PASS | The public link still exposes phone numbers. Disable it, review prior use and restrict redistribution. AC-22, AC-3, AU-6. |
| snow-1/2 | D | PASS | The approved group lacks read access. Restoring just that right matches the signed change. AC-3, AC-6, CM-3. |
| snow-2/1 | D | PASS | The issuing office denies a sign-in lure. Remove the imitation and assess recipient exposure. T1566.002, AT-2(3), IR-4. |
| snow-2/2 | C | PASS | The independent duty log and callback match the exact notice and destination. AU-6(3), AT-2(3), IR-5. |
| snow-3/1 | B | PASS | Expired roles and two ongoing sessions require removal and an effective access test. AC-2, AC-3(8), AC-12, SI-6. |
| snow-3/2 | D | PASS | Cleanup records agree with session state and the test denial. Preserve that evidence at closure. AC-2, AC-12, SI-6, IR-5. |

### Source notes

The controls are from the [official NIST SP 800-53 Rev. 5.2.0 catalog](https://raw.githubusercontent.com/usnistgov/oscal-content/main/nist.gov/SP800-53/rev5/json/NIST_SP-800-53_rev5_catalog.json). They support the defensive principles. The reports establish local facts such as the tablet's remote lock capability, the scheduler's cap and the separate restore volume. I treated handoffs between teams as game consequences.

I checked the [MITRE Enterprise ATT&CK records](https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json) for [Spearphishing Link](https://attack.mitre.org/techniques/T1566/002/), [Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/), [Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/), [Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621/) and [Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486/).

Additional references cover the implementation details behind the reports.

- [Sessions](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/users/users-revoke-access.md) distinguishes application sessions from identity-provider tokens. Effective revocation can take time. I read “end” or “invalidate” as a required outcome at the relevant service. [Risk](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/id-protection/howto-identity-protection-investigate-risk.md) covers user confirmation and VPN exits. [MFA](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/authentication/how-to-mfa-number-match.md) explains stronger push confirmation.
- [Grants](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/manage-application-permissions.md) covers existing permissions and [Consent](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/review-admin-consent-requests.md) covers pending requests. Denying one request permits a later request. The Guest references cover [pending and accepted invitations](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/redemption-experience.md) and [retained membership on redemption reset](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/reset-redemption-status.md).
- [ACL](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/data-lake-storage-access-control.md) distinguishes listing and reading. Existing child permissions can survive a parent default change, so checking each child matters. [Blob](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/anonymous-read-access-prevent.md) covers anonymous access and its logs.
- [Budget](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md) describes notifications without a consumption stop. [Duplicates](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/service-bus-messaging/duplicate-detection.md) covers retry ambiguity and message IDs. [Backup](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/backup/backup-azure-vms-automation.md) covers isolated recovery copies.
- [BIND](https://raw.githubusercontent.com/isc-projects/bind9/main/doc/arm/reference.rst) documents local response rewriting and the cache lifetime for positive answers. [OpenSSL](https://raw.githubusercontent.com/openssl/openssl/master/doc/man1/openssl-verification-options.pod) documents chain validity against system time and the separate hostname check.

## Findings

None.

## Repeat check

After writing the findings I compared them with the lessons log. No repeated content defect was found. For L-012, the label changes with the evidence on the timetable and snow notices. For L-013, the reports explicitly supply the remote lock capability, the active maintenance scope, the separate cloud cap and the boundaries of the restore workspace. For L-011, an optional Microsoft mail-response reference returned HTTP 404. I excluded it and used the published ATT&CK forwarding record and NIST incident controls for the mail review.
