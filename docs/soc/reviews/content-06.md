# Independent content review 06

Reviewer: blind06

Catalog: 9f8eb489a5833f1e97b592f4823ac69289a2ba1dc79279be5ab2a4a58dbc84ec

## Built

I recorded a choice for each of the 66 reports in the blind export. Each choice used only that report’s evidence and four options in A–D order. I saved every choice before opening the separate ungraded claim export. The table preserves those decisions.

## Decisions

I preferred the action that addresses the observed exposure or failure, preserves evidence and keeps approved work available. A justified closure had to account for the alert. I considered the technical effects of all four options, including what each would leave unresolved. A PASS requires one best choice, sound explanations and lesson, and a supported technique when supplied. Grading against the key is separate.

## Verification

Official sources: checked

I matched all 66 IDs across exports and read all 330 statements. I checked all 13 labels against the descriptions and status of five current Enterprise ATT&CK records. The other 53 reports carry no label. A technique identifies the behavior under investigation. For instance, rapid renaming with unreadable files and a payment demand supports suspected encryption. It does not establish attribution.

I used local copies of the following publisher documents. Each row cites the relevant controls, techniques or short source names.

- Control numbers refer to [NIST SP 800-53 Rev. 5](https://doi.org/10.6028/NIST.SP.800-53r5), OSCAL release 5.2.0. Parentheses identify control enhancements. IR-4 and IR-5 inform containment and documentation throughout.
- The [MITRE Enterprise ATT&CK data](https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json) supplied the records for [T1566.002 Spearphishing Link](https://attack.mitre.org/techniques/T1566/002), [T1566.001 Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001), [T1114.003 Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003), [T1621 Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621), [T1486 Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486).
- Microsoft Entra guidance covers [Sessions](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/users/users-revoke-access.md), [Grants](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/manage-application-permissions.md), [Requests](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/review-admin-consent-requests.md), [Risk](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/id-protection/howto-identity-protection-investigate-risk.md), [MFA](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/authentication/how-to-mfa-number-match.md), [Guest](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/redemption-experience.md), [Reset](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/reset-redemption-status.md).
- Microsoft Azure guidance covers [ACL](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/data-lake-storage-access-control.md), [Blob](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/anonymous-read-access-prevent.md), [Budget](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md), [Queue](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/service-bus-messaging/duplicate-detection.md), [Backup](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/backup/backup-azure-vms-automation.md).
- [BIND 9 reference](https://raw.githubusercontent.com/isc-projects/bind9/main/doc/arm/reference.rst) covers response policy zone rewriting (RPZ) and positive answer caching (TTL). [OpenSSL verification options](https://raw.githubusercontent.com/openssl/openssl/master/doc/man1/openssl-verification-options.pod) covers chain validity against system time and hostname verification.

I treated ticket terms, remote-lock availability, separate storage volumes, the scheduler cap and team assignments as facts of the fictional system. The sources support the control objectives. Actual enforcement depends on implementation. In particular, terminating a live app session may require action at the app, since identity-provider revocation can take time. Existing child ACLs can require separate changes. A password accepted before an unsolicited prompt is sufficient to treat it as exposed. The evidence does not identify who presented it. I used no live service, scenario source, screenshots, other reviews or answer key.

| Variant | Choice | Result | Evidence and source |
| --- | --- | --- | --- |
| payslip/1 | B | PASS | Payroll denies the run and the domain differs. Sweep all four delivered links and warn recipients. No click is recorded. T1566.002, AT-2(4), IR-4. |
| payslip/2 | D | PASS | Payroll confirms sending, but the target differs and a driver entered a password. Pull copies and secure the exposed identity. T1566.002, IA-5, Risk, Sessions. |
| relay/1 | A | PASS | Owner disowns an external forwarding rule. Preserve its details and stop both forwarding and the creating session. A relay restart leaves persistent rules intact. T1114.003, AC-4, AC-12, IR-5. |
| relay/2 | C | PASS | Internal target, sales callback and Thursday use fit the signed pilot. Record approval and check Friday expiry. CM-3, AC-4, IR-5. |
| parcel/1 | B | PASS | The supplier disowns the attachment. All three copies need removal and an open-event check even with quiet logs. T1566.001, SI-3, IR-4. |
| parcel/2 | D | PASS | All copies are gone. Unexpected execution on the reader’s laptop warrants isolation, evidence retention and session review. T1566.001, IR-4(12), SC-7(20), AU-6. |
| schedule/1 | D | PASS | Dispatch confirms the correction and both IDs. Point crews to the later notice and retain the match. AU-3, AU-6(9), IR-5. |
| schedule/2 | A | PASS | The lookalike correction alone lacks an issuing record. Withdraw it and investigate login-link exposure. T1566.002, AT-2(4), AU-6. |
| push/1 | A | PASS | One accidental approval left a live session. Terminate that session and address credentials and factors separately. T1621, AC-12, IA-5, Sessions. |
| push/2 | C | PASS | Nine password checks succeeded while every prompt was denied. Treat the password as exposed and review MFA. No approved session exists. T1621, IA-5, Risk, MFA. |
| roster/1 | A | PASS | The managed device, approved VPN exit and conductor’s account agree. Record this exception and retain travel monitoring. Risk, IA-3, AC-2(12). |
| roster/2 | D | PASS | Owner denial, an unmanaged device and an unlisted exit support containing this session and checking credentials. Risk, Sessions, AC-2(12). |
| keys/1 | C | PASS | The retired application has no jobs. Disable the account and investigate the unexplained successful login. AC-2(3), AC-2(12), AU-6. |
| keys/2 | A | PASS | The sole reader is still needed. Its documented job confirms a dependency. Test its replacement before retiring the old credential. CM-3(2), CM-4, IA-5. |
| consent/1 | D | PASS | The app already read 60 messages. Revoke granted rights, invalidate continuing access and audit use. A password change alone leaves the grant. Grants, Sessions, AU-6. |
| consent/2 | B | PASS | Consent is pending. Free/busy needs less than mailbox read. Deny the broad request and require narrower scope. Requests, AC-3(12), AC-6. |
| locker/1 | C | PASS | Ongoing renames, unreadable files, a demand and the mounted share warrant prompt isolation and evidence retention before recovery. T1486, IR-4, SC-7(20), CP-9. |
| locker/2 | A | PASS | Containment and a clean rebuild are complete. Restore and test the known-good copy from before encryption. Protect the fallback. T1486, CP-9(2), CP-10(4), Backup. |
| update/1 | C | PASS | Approved signature, digest and change window agree. Preserve the verification record without creating a filename exception. CM-14, SI-7(15), CM-3. |
| update/2 | A | PASS | Both verification checks failed, the rollout is unplanned and execution occurred. Isolate this tablet and preserve the package. CM-14, SI-7, SC-7(20), IR-4(12). |
| badge/1 | C | PASS | Lost unlocked device and active dispatch sessions create separate risks. Confirm the available remote lock and end sessions. AC-11, AC-19, AC-12, Sessions. |
| badge/2 | D | PASS | Matching serial, continuous secure custody and no active sessions account for the tablet. Record the recovery. CM-8, PE-20, IR-5. |
| sensor/1 | B | PASS | Six running agents lost contact together just after the route disappeared. Restore that approved path and verify every feed. SI-4(16), CM-6(2), SI-4(9). |
| sensor/2 | A | PASS | Five peers still report. Contain the one locally altered device, investigate the stopped agent and verify its recovery. CM-6(2), SC-7(20), SI-6. |
| bridge/1 | B | PASS | The guest actually reached dispatch through an expired permit. Remove the exception and test the boundary. SC-7(5), CM-4(2). |
| bridge/2 | C | PASS | Every attempt was denied and the server records no guest sessions. Document the correlated result and retain monitoring. SC-7, AU-6(3), SI-4. |
| tunnel/1 | C | PASS | Time, device, observed traffic and effective scope fit the clock-only approval. Check termination at midnight. AC-17(1), AC-17(9), AC-6. |
| tunnel/2 | D | PASS | The tunnel is late and reaching an unapproved database. End remote access and examine its impact. AC-17(9), AU-6, IR-4. |
| lookup/1 | A | PASS | Only station 3 differs from the authority and has a local override. Remove it and retest there. BIND RPZ, SC-21, CM-6(2). |
| lookup/2 | D | PASS | The shared zone itself changed in error. Correct the source and verify refreshed caches across stations. BIND TTL, SC-20, SC-21, CM-3. |
| freight/1 | D | PASS | Start time, endpoints and byte count match the sole approved copy. Document that match while continuing monitoring. SI-4(11), AU-6(3), CP-9. |
| freight/2 | A | PASS | The unscheduled database transfer is still running outside approved destinations. Stop that flow and keep records. Rate limiting would allow continued transfer. AC-4, SI-4(4), IR-4(2), AU-9. |
| snapshot/1 | A | PASS | Two integrity failures disqualify the newest archive. Keep the intact fallback and test a fresh copy. CP-9(1), CP-9(2), Backup. |
| snapshot/2 | C | PASS | The larger-host restore passed. Scratch space and retained backups use separate volumes. Enlarge the constrained workspace and retest. CP-4, CP-9(2), Backup. |
| certificate/1 | B | PASS | The served name matches, but independent clocks confirm expiry. Renew and check the chain presented to clients. OpenSSL chain and hostname, SC-17, SC-45. |
| certificate/2 | C | PASS | Only the tablet three years ahead fails. Synchronize it and retest with verification enabled. OpenSSL chain, SC-45(1). |
| restart/1 | D | PASS | Same ID and timestamp, one approved restart and healthy service support duplicate notification. Retain one event history and keep alerting. AU-3, AU-7, Queue. |
| restart/2 | A | PASS | Distinct events include a crash after an incompatible release. Use the tested rollback and check disconnected clients. CM-2(3), CP-10, CM-4(2). |
| permissions/1 | D | PASS | A staff reader actually opens restricted documents. Remove excess inherited rights, verify existing child permissions and audit past reads. ACL, AC-3, AC-6(7), AU-6. |
| permissions/2 | C | PASS | Listing is allowed, while the staff test cannot open documents. Effective reads match dispatcher policy. ACL, AC-3, AU-6. |
| bucket/1 | B | PASS | Private forms were readable anonymously. Remove public access and preserve download logs to assess exposure. Withdrawing a mail link leaves policy unchanged. Blob, AC-22, AU-9. |
| bucket/2 | D | PASS | The approved public area contains only blank forms. The private store rejects anonymous reads. Record that distinction. Blob, AC-14, AC-22. |
| quota/1 | A | PASS | Owner, job ID and separate scheduler ceiling match the signed change. Track completion. Budget notices alone do not stop consumption. Budget, CM-3, SI-4. |
| quota/2 | C | PASS | An active unfamiliar session used a retired role for a scaling job the owner denies. Stop the job and contain the session. Budget, AC-2(12), AC-12, IR-4. |
| invoice/1 | B | PASS | A queue retry repeated the alert for a single traced delivery. Match the ID to the recipient and trace before closure. Queue, AU-3, AU-6(3). |
| invoice/2 | A | PASS | Distinct deliveries reached different customers. Stop the active copying rule and escalate the disclosure for assessment. AC-4, IR-6, IR-9, AU-6. |
| expiry/1 | B | PASS | The contract ended with only a pending invitation. Cancel and verify the outstanding invitation at the service. Deleting mail leaves the invitation intact. Guest, AC-2, PS-7. |
| expiry/2 | A | PASS | An accepted invitation already led to a role and live session. Revoke both and review edits. Guest, Reset, Sessions, AC-6(7), AU-6. |
| lantern-1/1 | D | PASS | All 60 copies arrived. Remove them and identify recipients for exposure checks. A destination block alone leaves inbox copies. T1566.002, IR-4, AU-6. |
| lantern-1/2 | A | PASS | All copies are held just before release. Stop delivery and save a sample for investigation. T1566.002, SI-8, IR-4, IR-5. |
| lantern-2/1 | A | PASS | The dispatcher disowns a live grant and the token is active. Address each explicitly at its enforcement point. Grants, Sessions, AC-3(8). |
| lantern-2/2 | D | PASS | Only a pending request exists. Deny it in the queue and look for similar requests. Pausing sign-in leaves the decision pending. Requests, AC-3(12), AU-6. |
| lantern-3/1 | C | PASS | Four successful private reads precede containment. Preserve logs and refer those four files for impact assessment. AU-3, AU-9, IR-6, IR-9. |
| lantern-3/2 | B | PASS | Complete records show only denials and a fresh test confirms the block. Record the result and keep monitoring. AU-6, SI-6, IR-5. |
| signal-1/1 | D | PASS | One disabled agent and an unauthorized change distinguish this screen from healthy peers. Isolate it and keep its logs. CM-6(2), SC-7(20), AU-9. |
| signal-1/2 | A | PASS | All twelve agents buffer locally after the uplink failed. Preserve their records and local service while repairing the shared route. SI-4(16), AU-5, CP-10. |
| signal-2/1 | D | PASS | Payroll access exceeds the collector-only ticket and a connection succeeded. Close the excess path and trace that connection. SC-7(5), AC-6, AU-6. |
| signal-2/2 | C | PASS | At 02:20 only the collector is reachable under a ticket ending at 03:00. Retain the repair path and verify expiry. SC-7(5), CM-3, SI-6. |
| signal-3/1 | C | PASS | Signed local records cover the missing five minutes. Recover those minutes and verify integrity and continuity. AU-9(3), AU-12(1), AU-6(3). |
| signal-3/2 | B | PASS | Matching IDs and contents after a retry explain duplicate records across a complete interval. Count each once while retaining originals. AU-7, AU-9, Queue. |
| snow-1/1 | A | PASS | A working public edit link exposes phone numbers. Disable it, audit use and resume sharing only with authorized dispatchers. AC-21, AC-22, AU-6. |
| snow-1/2 | D | PASS | No public link exists. The signed reader group is missing and intended readers are denied. Restore the specified group only. AC-3, AC-6, CM-3. |
| snow-2/1 | D | PASS | The duty office denies the extra notice and its link requests sign-in. Quarantine the imitation and check recipient exposure. T1566.002, AT-2(4), AU-6. |
| snow-2/2 | C | PASS | A signed record and independent callback confirm both the ID and private destination. Release this revision with its approval record. SC-37, AU-6(9), IR-5. |
| snow-3/1 | B | PASS | The window ended fifteen minutes ago, yet an editor role and two sessions remain. Remove rights, end sessions and test. AC-6(7), AC-12, SI-6, Sessions. |
| snow-3/2 | D | PASS | Cleanup, session review and a fresh edit denial agree. Retain the records without recreating temporary roles. AC-3(8), SI-6, IR-5. |

## Findings

None.

## Repeat check

After writing my findings I compared them with the lesson log. I found no repeat of L-011, L-012 or L-013. The publisher records support the controls cited here, the labels apply to individual variants, and the reports distinguish live and queued deliveries, the requested mailbox scope, and the running archive copy with its byte count so far. No other logged issue recurred in this content review.
