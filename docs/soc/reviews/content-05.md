# Night watch blind content review 05

Reviewer: blind05

Catalog: ff0238a86ec81f824122a038e8015a527932ed7974b541caa5f7bc1722458206

## Built

This review covers 48 routine variants and 18 variants across nine stages of major incidents. I selected one response for each report using its evidence and the four options in display order. I saved the 66 choices before opening the separate, ungraded statement export. No choices changed.

## Decisions

A PASS means the evidence supports a distinct response, the technical explanations and lesson fit the case, and any technique label fits the observed pattern. I considered what each action would leave exposed, the effect on legitimate work and the evidence available to confirm recovery. I treated a label as a suspected technique. It does not prove intent, attribution or successful compromise.

I found no ties. My choices include A 19 times, B 12 times, C 16 times and D 19 times. Only 25 of the 66 are uniquely longest by character count. Key comparison belongs to the integrator. I did not inspect scenario files, solutions, other reviews or the running game.

## Verification

Official sources: checked

I read all 330 statements, five per report. All 13 label occurrences match active Enterprise ATT&CK records. The other 53 reports omit labels. I found no unsupported mapping. A session anomaly, permission change or outage alone need not identify an adversary technique.

I checked publisher documents from the supplied snapshots. The sources support the defensive mechanisms. Local ticket terms, logs, device management capabilities, job progress and team assignments are fictional premises or consequences. Revocation here means ending effective access at the service, including application sessions or resource enforcement where needed. A provider can leave existing tokens valid until expiry. The tablet case explicitly provides confirmed remote locking. I did not assume every tablet supports that feature. For inherited access, check each existing child because some default ACLs apply only at creation.

### Source references

- Control numbers refer to the [NIST SP 800-53 Rev. 5.2.0 OSCAL catalog](https://github.com/usnistgov/oscal-content/releases/tag/v1.5.0), including its control enhancements and discussion.
- The [MITRE Enterprise ATT&CK STIX data](https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json) identifies [T1566.002 Spearphishing Link](https://attack.mitre.org/techniques/T1566/002/), including consent invitations, [T1566.001 Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/), [T1114.003 Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/), [T1621 Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621/) and [T1486 Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486/). I checked each record’s description, external ID, revocation and deprecation flags.
- Microsoft Entra guidance covers [risk investigations](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/id-protection/howto-identity-protection-investigate-risk.md) including atypical travel, [MFA prompt checks](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/authentication/how-to-mfa-number-match.md) and [revocation](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/users/users-revoke-access.md) including session cookies and access token lifetime.
- Entra distinguishes [grants](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/manage-application-permissions.md) from [pending requests](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/identity/enterprise-apps/review-admin-consent-requests.md). The guest references cover [invitation acceptance](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/redemption-experience.md) and [retained assignments after resetting redemption](https://raw.githubusercontent.com/MicrosoftDocs/entra-docs/main/docs/external-id/reset-redemption-status.md).
- Microsoft Azure guidance covers [ACLs and inheritance](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/data-lake-storage-access-control.md), [anonymous access and logging](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/storage/blobs/anonymous-read-access-prevent.md), [budgets and threshold notifications](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md), [duplicates and message IDs](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/service-bus-messaging/duplicate-detection.md) and [Backup recovery points and temporary storage](https://raw.githubusercontent.com/MicrosoftDocs/azure-docs/main/articles/backup/backup-azure-vms-automation.md).
- The [ISC BIND 9 reference](https://raw.githubusercontent.com/isc-projects/bind9/main/doc/arm/reference.rst) covers forwarding, local response policy data and cache lifetime. The [OpenSSL verification guide](https://raw.githubusercontent.com/openssl/openssl/master/doc/man1/openssl-verification-options.pod) covers certificate chain time checks and hostname matching.

### Variant checks

| Variant | Choice | Result | Evidence and source |
| --- | --- | --- | --- |
| payslip/1 | B | PASS | The payroll domain differs and the office denies a run. With no recorded clicks, remove delivered lures and warn drivers. T1566.002, AT-2(3), SC-37, IR-4. |
| payslip/2 | D | PASS | Payroll confirms sending, yet the destination differs and a driver entered a password. Pull copies and contain the account. T1566.002, IA-5, Entra risk and revocation. |
| relay/1 | A | PASS | The owner denies the external rule. Preserve and disable the rule, then contain the creating session. A queue restart leaves the saved rule intact. T1114.003, AC-4, AC-12, AU-9. |
| relay/2 | C | PASS | The internal recipient, owner and Thursday date match the ticket. Record the match and keep Friday’s check. AC-4, CM-3, IR-5. |
| parcel/1 | B | PASS | The freight company denies sending the file. Remove all three copies and check for opens even though none were recorded. T1566.001, SI-3, AU-6. |
| parcel/2 | D | PASS | The mail is gone, but opening the file preceded unexpected execution. Isolate the device, save evidence and check sessions. T1566.001, IR-4(12), SC-7(20), AU-6. |
| schedule/1 | D | PASS | Dispatch confirms a correction and both message IDs match its log. Mark the current notice and document both. AU-3, AU-6, IR-5. |
| schedule/2 | A | PASS | Dispatch disowns the lookalike sender’s correction and its log lacks that ID. Remove the login lure and check exposure. T1566.002, AT-2(3), AU-6, IR-4. |
| push/1 | A | PASS | Eight denials ended in accidental approval. Terminate the live session and secure credentials. T1621, AC-12, IA-5, Entra revocation. |
| push/2 | C | PASS | The user denies all attempts. The password passed nine checks, but MFA blocked each sign-in. Secure the password and review factors. T1621, IA-5, Entra risk and MFA. |
| roster/1 | A | PASS | The conductor confirms both connections with the same device certificate and a known VPN exit. Document the match. IA-3, AU-6, Entra risk. |
| roster/2 | D | PASS | The owner rejects a session on an unmanaged device outside the VPN list. Contain it and review the account. AC-2(12), AC-12, Entra risk. |
| keys/1 | C | PASS | A retired account with no remaining job logged in successfully. Disable it and trace the event. AC-2(3), AC-2(12), AU-6. |
| keys/2 | A | PASS | The sole reader still serves a live job. Test the new identity there before retiring its predecessor. IA-5, IA-9, CM-3(2). |
| consent/1 | D | PASS | Sixty reads show active delegated access. Withdraw permission, invalidate access and assess prior reads. AC-3(8), AU-6, Entra grants and revocation. |
| consent/2 | B | PASS | A pending mailbox-wide request exceeds a free/busy need. Deny it and request a narrower scope. AC-6, AC-3(12), Entra requests. |
| locker/1 | C | PASS | Renamed files no longer open. The process left a payment demand and the shared drive is still mounted. Isolate and protect evidence. T1486, SC-7(20), CP-9, IR-4. |
| locker/2 | A | PASS | Containment and rebuild are complete. Verify recovery from the clean copy predating encryption. T1486, CP-9(1), CP-9(2), CP-10. |
| update/1 | C | PASS | The approved signature, digest and rollout time match. Record the verified release without a filename exception. CM-3, CM-14, SI-7(6). |
| update/2 | A | PASS | An unscheduled package ran despite invalid signature and digest mismatch. Isolate the tablet and preserve the installer. SI-7(15), IR-4(12), SC-7(20). |
| badge/1 | C | PASS | The missing tablet lacks a screen lock and has active sessions. Confirm the available forced lock and revoke sessions separately. AC-11, AC-12, AC-19. |
| badge/2 | D | PASS | A matching serial, continuous custody, locked screen and zero sessions support closure. CM-8, PE-20, IR-5. |
| sensor/1 | B | PASS | Six healthy agents went silent one minute after a route removal. Restore the approved path and verify all feeds. CM-3, SI-4(9), SI-4(16). |
| sensor/2 | A | PASS | Five peers can reach the collector. Isolate and investigate the local policy change and stopped agent, then test reporting. CM-6, SC-7(20), SI-4(9). |
| bridge/1 | B | PASS | A guest reached an internal page under an expired permit. Remove the exception and verify the boundary. SC-7(5), AC-4, SI-6. |
| bridge/2 | C | PASS | Every attempt was denied and dispatch has no matching sessions. Keep the correlated evidence and monitor. SC-7, AU-3, AU-6(3). |
| tunnel/1 | C | PASS | Device, actual traffic, effective scope and time match maintenance approval. Check disconnection at midnight. MA-4, AC-17, AU-6. |
| tunnel/2 | D | PASS | Access outlasted approval and reached a database outside the contract. End the tunnel and review that traffic. MA-4, AC-17(9), AU-6. |
| lookup/1 | A | PASS | Only station 3 differs and has an unapproved local override. Remove that override and verify resolution. BIND response-policy and Forwarding, CM-6, SC-21. |
| lookup/2 | D | PASS | The authoritative zone contains the wrong address. Repair it and check refreshed caches. BIND max-cache-ttl, SC-20, SC-21, CM-3. |
| freight/1 | D | PASS | The running archive job matches the signed log for source, destination, time and bytes so far. Document it and retain monitoring. SI-4(4), SI-4(11), AU-6, CP-9. |
| freight/2 | A | PASS | A live database transfer lacks a matching job and uses an unapproved destination. Stop that flow and keep its records. SI-4(11), SC-7(10), AU-9, IR-4. |
| snapshot/1 | A | PASS | Two integrity failures undermine the newest copy. Protect the intact fallback and test a fresh backup. CP-9(1), CP-9(2), Azure Backup. |
| snapshot/2 | C | PASS | The archive restored elsewhere. Only scratch space ran out on the usual host. Expand that volume and retest. CP-4, CP-9(2), Azure Backup. |
| certificate/1 | B | PASS | Three clocks agree the served certificate expired despite a matching hostname. Replace it and verify the served chain. OpenSSL validity and hostname checks, IA-5(2), SC-45. |
| certificate/2 | C | PASS | Only a tablet three years ahead fails. Correct its clock against trusted time and retest with validation intact. OpenSSL validity checks, SC-45. |
| restart/1 | D | PASS | The ID and time agree with one approved restart and healthy checks. Retain the records and count one event. AU-3, AU-7, CM-3. |
| restart/2 | A | PASS | A different ID records a crash with disconnected clients. Use the tested rollback and check service recovery. CM-3(2), CP-10, AU-3. |
| permissions/1 | D | PASS | An ordinary staff read succeeds outside policy. Remove excess rights, verify children and audit reads. AC-3, AC-6, AU-6, Azure ACLs. |
| permissions/2 | C | PASS | Policy permits directory listing while file reads remain restricted in tests and logs. Record both outcomes. AC-3, AU-6, Azure ACLs. |
| bucket/1 | B | PASS | A test anonymously retrieved private claim forms. Stop public reads and preserve download evidence. AC-22, AU-9, IR-4, Azure anonymous access. |
| bucket/2 | D | PASS | Only approved blank forms are public. Anonymous private reads fail. Record the resource and authorisation. AC-14, AC-22, Azure anonymous access. |
| quota/1 | A | PASS | The owner confirms the approved conversion. The job is below the cap that the scheduler enforces independently of alerts. Monitor completion. CM-3, SC-6, Azure budgets. |
| quota/2 | C | PASS | The owner disowns a growing job from a still-active session. Stop the job and contain the session. AC-2(12), AC-12, IR-4, Azure budgets. |
| invoice/1 | B | PASS | An alert retry shares one delivery ID with a single accepted message. The trace explains the duplicate. AU-3, AU-6(3), Azure duplicates. |
| invoice/2 | A | PASS | Distinct deliveries include a wrong customer under a live rule. Disable it and escalate the disclosure. AC-4, IR-4, IR-6, AU-3. |
| expiry/1 | B | PASS | A valid invitation remains after contract end with no role or session. Cancel it at the service and verify invalidation. AC-2, AC-3(8), Entra guests. |
| expiry/2 | A | PASS | Acceptance already occurred. Revoke the active role and session and review edits after expiry. AC-2, AC-12, AU-6, Entra guests and revocation. |
| lantern-1/1 | D | PASS | All 60 invitations disowned by the duty office reached mailboxes. Pull copies and trace recipients for potential approvals. T1566.002, SI-8, AU-6, IR-4. |
| lantern-1/2 | A | PASS | All 60 are held with release imminent. Prevent delivery and preserve a sample. T1566.002, SI-8, IR-4, IR-5. |
| lantern-2/1 | A | PASS | A disputed read grant and live token coexist. Address both at the grant and resource layers. AC-3(8), Entra grants and revocation. |
| lantern-2/2 | D | PASS | One disputed request is pending with no grants or tokens. Deny it and check for related requests. AC-3(12), AU-6, Entra requests. |
| lantern-3/1 | C | PASS | Four successful private reads predate the block. Preserve evidence and refer those files for impact assessment. AU-3, AU-6, AU-9, IR-4. |
| lantern-3/2 | B | PASS | Complete logs show only denials. No grants remain and the block test passed. Retain the evidence and monitor. AU-2, AU-3, SI-6, IR-5. |
| signal-1/1 | D | PASS | A single disabled agent and unauthorised administrator change explain the gap. Isolate that screen and preserve its logs. SC-7(20), AU-9, CM-5. |
| signal-1/2 | A | PASS | All twelve working agents buffer records behind a failed uplink. Preserve local service and repair the shared path. AU-5, AU-9, SI-4(16), CP-10. |
| signal-2/1 | D | PASS | A payroll connection succeeded despite collector-only approval. Remove excess reachability and trace the connection. SC-7(5), AC-4, AU-6. |
| signal-2/2 | C | PASS | The path reaches only the authorised collector before expiry. Keep the route and verify removal at 03:00. MA-4, SC-7(5), CM-3. |
| signal-3/1 | C | PASS | Five missing minutes survive in signed local records. Recover the interval and verify integrity and continuity. AU-5, AU-6(3), AU-9(3). |
| signal-3/2 | B | PASS | A retry repeated signed records with identical IDs and content. No minutes are missing. Count each event once while retaining originals. AU-7, AU-9, Azure duplicates. |
| snow-1/1 | A | PASS | A working public edit link exposes private numbers. Disable it, review use and limit delivery to authorised staff. AC-21, AC-22, AU-6. |
| snow-1/2 | D | PASS | The approved reader group is missing and there is no public link. Restore just the group’s read permission. AC-3, AC-6, CM-3. |
| snow-2/1 | D | PASS | The duty office disowns the extra notice with a login lure. Quarantine it and check recipients. T1566.002, AT-2(3), IR-4, AU-6. |
| snow-2/2 | C | PASS | A signed log and callback confirm both the exact notice and private link. Release the correction with its context. SC-37, AU-3, IR-5. |
| snow-3/1 | B | PASS | The editor role and two sessions persist beyond approval. Revoke both types of access and test denial. AC-3(8), AC-12, SI-6, Entra revocation. |
| snow-3/2 | D | PASS | Cleanup removed temporary roles, no sessions remain and fresh edits fail. Document all three checks. AC-2, AC-12, SI-6, IR-5. |

## Findings

- P3 C05-F1 In locker/1, the wallpaper changed yesterday. MITRE T1486 lists wallpaper changes as a possible intimidation tactic. The clue could therefore reinforce suspicion even though it appears intended as harmless noise. An explicit user-selected wallpaper would remove that ambiguity. The ongoing file damage and payment demand still make immediate isolation clear.

## Repeat check

I compared C05-F1 with the lessons log after recording the finding. L-013 is related because it concerns evidence precision. The specific concern here is new. A background detail could double as a warning sign. The explanation makes no claim about its cause, the response remains clear and the technique fits this variant. I found no repeat of L-012 or any other logged defect.
