# Independent content review 03

Reviewer: blind03

Catalog: 486a70c98da57da7082af07d9dbdd4168a6fb8726eac09a19bea6850b1e609cb

## Built

This report covers the 48 routine variants and 18 major-incident stage variants in the unmarked export. It contains my original choices, evidence and source checks. Grading against the answer key remains with the integrating reviewer.

## Decisions

I read each evidence list and its four options in order, assigning A through D. I saved all 66 choices before opening the ungraded claims or reference material. I assessed each stage on its own. On the second pass I checked each lesson and all four explanations, including the predicted consequences of the weaker choices, against the report and official documentation.

PASS means the evidence supports a preferred response, the defensive claims hold in the stated situation and any technique label fits. I treated labels as descriptions of suspected behavior. Interception does not rule out an attempt, and a suspicious message alone does not prove compromise. I treated staff handoffs, timing, available controls and effects on fictional jobs as case facts. They do not establish guarantees for a particular product.

## Verification

Official sources: checked

I checked 330 statements and 13 label occurrences against the supplied publisher snapshots. All five distinct IDs identify current, non-revoked and non-deprecated records in the supplied [MITRE Enterprise ATT&CK STIX data](https://github.com/mitre-attack/attack-stix-data/tree/master/enterprise-attack). The occurrences comprise six [Spearphishing Link](https://attack.mitre.org/techniques/T1566/002/), two [Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/), one [Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/), two [Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621/) and two [Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486/). The other 53 variants make no technique attribution.

Control numbers refer to [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final), OSCAL release 5.2.0. They support the defensive principles. The following publisher documents supply the implementation details cited by short names in the table.

- Microsoft Entra [Risk](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/id-protection/howto-identity-protection-investigate-risk.md), [MFA](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/authentication/how-to-mfa-number-match.md) and [Revocation](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/users/users-revoke-access.md). Session termination includes the application itself when it owns the session. Already issued tokens may remain usable until enforcement or expiry.
- Entra [Grants](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/manage-application-permissions.md), [Requests](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/review-admin-consent-requests.md), [Invitations](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/redemption-experience.md) and [Redemption reset](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/reset-redemption-status.md).
- Microsoft Azure [ACLs](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/data-lake-storage-access-control.md), [Anonymous reads](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/anonymous-read-access-prevent.md), [Budgets](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md), [Duplicates](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/service-bus-messaging/duplicate-detection.md) and [Backup](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/backup/backup-azure-vms-automation.md).
- ISC [BIND 9 ARM](https://github.com/isc-projects/bind9/blob/main/doc/arm/reference.rst) and [OpenSSL verification options](https://github.com/openssl/openssl/blob/master/doc/man1/openssl-verification-options.pod).

No live system, solution materials or implementation files were used. The examples establish what a responder should verify. Device management support, authorization models and immediate token invalidation depend on the environment. For the certificate checks I used OpenSSL and NIST. I did not consult the blocked RFC sites.

| Variant | Choice | Result | Evidence and source |
| --- | --- | --- | --- |
| payslip/1 | B | PASS | Payroll denies a run and the domain differs. Quarantine all four links despite the copied logo and zero recorded clicks. T1566.002, AT-2(4), SC-37, IR-4. |
| payslip/2 | D | PASS | The displayed and actual destinations differ and a driver entered a password. Remove the lure, secure the account and trace the change. T1566.002, IA-5, Risk, Revocation. |
| relay/1 | A | PASS | The owner disowns a new external rule. Preserve the change, disable the persistent forwarding and end its session. T1114.003, AC-4, AU-9, Revocation. |
| relay/2 | C | PASS | The signed ticket, callback, internal destination and dates match. Record the exception and retain the expiry check. CM-3, AC-4, AU-6(9). |
| parcel/1 | B | PASS | The sender denies the attachment and three copies arrived. Sweep all mailboxes and check opens even if the filter was quiet. T1566.001, SI-3, IR-4. |
| parcel/2 | D | PASS | Execution followed an open. An empty queue cannot contain the laptop. Isolate it and preserve evidence for session review. T1566.001, IR-4(2), IR-4(12), AU-6. |
| schedule/1 | D | PASS | Dispatch confirmed the correction and both IDs. Mark the newer one current and preserve future notices. AU-3, AU-6(9), IR-5. |
| schedule/2 | A | PASS | A lookalike address, denial and missing dispatch ID make the login link suspect. Withdraw it and check exposure. T1566.002, AT-2(4), IR-4. |
| push/1 | A | PASS | An accidental approval produced a live session. End that session and secure credentials and factors. T1621, Risk, Revocation, IA-5. |
| push/2 | C | PASS | Nine denials left no session, yet all password checks passed without the dispatcher. Replace the exposed password and review MFA. T1621, Risk, MFA, IA-5. |
| roster/1 | A | PASS | Matching device evidence, user confirmation and a sanctioned VPN explain the geography. Document the match. Risk, “Atypical travel detections”, IA-3. |
| roster/2 | D | PASS | The owner denies an unmanaged session outside the VPN. Contain it and verify credentials. Risk, Revocation, AC-2(12). |
| keys/1 | C | PASS | No dependencies remain and the retired identity logged in. Disable access and investigate its use. AC-2(3), AC-2(12), AU-6. |
| keys/2 | A | PASS | The only schedule reader still depends on the credential. Validate the replacement before retiring it. CM-3(2), IA-5, AC-2. |
| consent/1 | D | PASS | An active mailbox grant already enabled 60 reads. Revoke permission, invalidate access and review use. Grants, Revocation, AU-6. |
| consent/2 | B | PASS | No grant exists. Reject the pending mailbox request and require only the free/busy scope needed. Requests, “Review permissions and consent”, AC-6. |
| locker/1 | C | PASS | Unreadable renamed files, a payment demand and a mounted share indicate ongoing damage. Isolate first and protect evidence and backups. T1486, IR-4, SC-7(20), CP-9. |
| locker/2 | A | PASS | Containment, rebuild and an earlier tested copy support verified recovery. Preserve that fallback. T1486, CP-9(2), CP-10(4), Backup. |
| update/1 | C | PASS | Vendor signature, digest and rollout window all match. Document this release without trusting future filenames. CM-14, SI-7, CM-3. |
| update/2 | A | PASS | Execution occurred despite a failed signature, changed digest and absent approval. Isolate and preserve the package. CM-14, SI-7, IR-4(12). |
| badge/1 | C | PASS | An unlocked missing device has live sessions. Confirm the stated remote lock separately from dispatch session revocation. AC-11, AC-19, AC-12, Revocation. |
| badge/2 | D | PASS | The serial and uninterrupted custody record account for the locked tablet. No session remains. Record its recovery. CM-8, PE-20, IR-5. |
| sensor/1 | B | PASS | Six running agents went quiet one minute after a shared route removal. Restore that path and verify all feeds. CM-2, SI-4(16), SI-4(9). |
| sensor/2 | A | PASS | One stopped agent and an unapproved policy change distinguish this host from five healthy peers. Contain, investigate and verify reporting. SI-4(23), CM-6, IR-4. |
| bridge/1 | B | PASS | A guest reached dispatch under an expired permit. Remove it and test the boundary. Hiding the page would leave access intact. SC-7(5), SI-6. |
| bridge/2 | C | PASS | Matching denials and no server sessions confirm enforcement. Record the attempts and retain monitoring. AU-3, AU-6(3), SC-7. |
| tunnel/1 | C | PASS | The approved device reaches only the clock server within the window. Retain the midnight expiry check. AC-17, MA-4, AC-6. |
| tunnel/2 | D | PASS | The window ended and database traffic exceeds the contract. End the tunnel and review activity. AC-17(9), MA-4, AU-6. |
| lookup/1 | A | PASS | A single resolver overrides the correct authoritative answer. Remove that override and retest locally. BIND response-policy, SC-21, CM-6. |
| lookup/2 | D | PASS | The shared zone is wrong everywhere. Repair the source and verify refreshed caches. BIND max-cache-ttl, SC-20, SC-21. |
| freight/1 | D | PASS | The signed archive log matches time, source, destination and size with no other traffic. Record the match and keep monitoring. SI-4(11), SI-4(13), AU-6. |
| freight/2 | A | PASS | The database is still sending outside the approved set. Suspend that flow and preserve connection records. AC-4, SI-4(4), IR-4, AU-9. |
| snapshot/1 | A | PASS | Two integrity failures leave the earlier archive as the fallback. Preserve it and verify a fresh copy by restoring. CP-9(1), CP-9(2), Backup. |
| snapshot/2 | C | PASS | The same archive restores with more scratch space. Enlarge that workspace and retest. Deleting backups on another volume cannot provide the space. CP-9(1), CP-10. |
| certificate/1 | B | PASS | Three clocks agree on expiry despite a matching name. Replace the certificate and check the served chain. OpenSSL chain validity and verify_hostname, SC-45. |
| certificate/2 | C | PASS | Only the tablet three years ahead fails. Synchronize its clock and repeat verification. OpenSSL notAfter and system time, SC-45(1). |
| restart/1 | D | PASS | The event ID, timestamp, service history and healthy checks establish a duplicate. Retain a single incident record. AU-3, AU-6(3), Duplicates. |
| restart/2 | A | PASS | A distinct crash and disconnected clients follow an incompatible release. Use the tested rollback and verify recovery. CM-3(2), CP-10(4). |
| permissions/1 | D | PASS | The test reader opens restricted documents. Remove the broad inherited grant, verify each child and audit prior access. ACLs, “Types of ACLs”, AC-3, AU-6. |
| permissions/2 | C | PASS | Authorized name listing coexists with denied document reads. Policy and observed readers agree. ACLs, file and directory permissions, AC-3, AU-6. |
| bucket/1 | B | PASS | A public read succeeds against private forms. Remove anonymous access and retain download logs for review. Anonymous reads, “Detect anonymous requests”, AC-22, AU-9. |
| bucket/2 | D | PASS | Publication covers only blank templates. Private reads still fail. Retain the authorized public service. Anonymous reads, container access levels, AC-14, AC-22. |
| quota/1 | A | PASS | Owner and job ID match an approved bounded conversion. Monitor its independent scheduler cap. Budget alerts alone do not stop consumption. Budgets, SC-6, CM-3. |
| quota/2 | C | PASS | An unfamiliar session is scaling an unapproved job. Stop both job and session. A spending alert alone leaves them running. Budgets, IR-4, AC-2(12), Revocation. |
| invoice/1 | B | PASS | One accepted message, one delivery ID and a retried alert establish one invoice send. Retain the trace and avoid resending. Duplicates, AU-3, AU-6(3). |
| invoice/2 | A | PASS | Two deliveries reached different customers. Disable the active rule and escalate the disclosure. AC-4, IR-4, IR-6, IR-9. |
| expiry/1 | B | PASS | A still-valid pending invitation remains after the contract. Cancel and verify invalidation independently of the email. Invitations, “PendingAcceptance”, AC-2, PS-7. |
| expiry/2 | A | PASS | The accepted invitation has become a live editor role and session. Revoke both and review edits. Redemption reset, Revocation, AC-2, AU-6. |
| lantern-1/1 | D | PASS | All 60 invitations reached mailboxes. Pull them and identify recipients to scope exposure. T1566.002, SI-8, IR-4, AU-6. |
| lantern-1/2 | A | PASS | All copies remain held ahead of automatic release. Stop delivery and preserve a sample. T1566.002, SI-8, IR-4, IR-5. |
| lantern-2/1 | A | PASS | The dispatcher disowns a live file grant and an active token exists. Remove consent and address the issued token separately. Grants, Revocation, AC-3. |
| lantern-2/2 | D | PASS | A disputed request remains pending with no grant or token. Deny it in the queue and review similar requests. Requests, “Deny”, AU-6. |
| lantern-3/1 | C | PASS | Four successful private reads predate the block. Preserve records and assess those disclosures with the owners. AU-3, AU-6, AU-9, IR-6. |
| lantern-3/2 | B | PASS | Complete records show only denials and a test confirms containment. Retain the evidence and monitor. AU-3, AU-6, AU-11, SI-6. |
| signal-1/1 | D | PASS | All peers report while one screen has a disabled agent and an unauthorized change. Isolate the screen and preserve logs. SI-4(16), AU-9, IR-4(2). |
| signal-1/2 | A | PASS | All twelve agents buffer locally after a common uplink loss. Preserve local service and restore transport. AU-5, AU-9, SI-4(16). |
| signal-2/1 | D | PASS | Payroll received a connection beyond collector-only approval. Remove excess reachability and trace the event. SC-7(5), AC-6, AU-6. |
| signal-2/2 | C | PASS | Only the approved collector is reachable before 03:00. Keep the scoped route and verify its automatic removal. CM-3, SC-7(5), SI-6. |
| signal-3/1 | C | PASS | Signed originals cover five missing minutes. Verify them and reconstruct the interval before closing. AU-5, AU-6(3), AU-9, SI-7. |
| signal-3/2 | B | PASS | The repeated IDs and content match and every minute is present. Count once while preserving the originals. AU-7, AU-9, Duplicates. |
| snow-1/1 | A | PASS | The live public edit link exposes phone numbers. Disable it, audit use and share only with authorized dispatchers. AC-3, AC-21, AC-22, AU-6. |
| snow-1/2 | D | PASS | No public link exists. The authorization names the missing dispatcher group. Restore its read access only. AC-3, AC-6, CM-3. |
| snow-2/1 | D | PASS | The duty office denies the replacement and its unfamiliar sign-in link. Quarantine and check recipients. T1566.002, AT-2(4), IR-4. |
| snow-2/2 | C | PASS | A signed record and callback confirm the exact message and destination. Release the documented revision. AU-6(9), SC-37, IR-5. |
| snow-3/1 | B | PASS | The editor role and two sessions outlast approval. Revoke both forms of access and test the result. AC-2, AC-12, Revocation, SI-6. |
| snow-3/2 | D | PASS | The cleanup log, lack of sessions and fresh denied edit agree. Preserve proof of removal and close. AC-2, AU-6, SI-6. |

## Findings

- P3 C03-F1 In `consent/2`, the summary describes mailbox access and the evidence states that only free/busy data is needed. The pending state and that contrast support B. To make the permission comparison explicit even when reading only the evidence, the queue entry could say “Pending request to read all messages. Nobody has consented.” This would let a junior analyst compare the requested scope with the business need directly, as Entra Requests and AC-6 recommend. It does not change my choice.

## Repeat check

I opened the lessons log after saving the findings. C03-F1 repeats the scope-precision concern in L-013. The stated business need is clear, but the summary supplies the requested scope in general terms.

The comparison also prompted a second look at shared summaries. These are post-review wording observations, separate from the blind decisions. In `lantern-1/2`, “circulating among train crews” suggests delivery even though all 60 copies are held. In `certificate/2`, “Ticket tablets report” suggests several devices even though only one reports expiry. Both resemble L-013. “A fake shift-swap invitation targets train crews” and “A certificate warning appears on the shift portal” would leave delivery and device count to the evidence. The queue record and clock readings resolve both decisions.
