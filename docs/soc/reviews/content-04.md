# Breach Press blind content review 04

Reviewer: blind04
Catalog: c324861446e75d305aba61e490c2eabe67ab18cf8ac966bd823bab099289dffa
Official sources: checked

## Built

This review covers 66 evidence variants in the supplied export. Each row records my independent choice in the original A–D order, the evidence that determined it and the sources I used to check the debrief. No game or Journey changes.

## Decisions

I wrote all 66 choices to a separate JSON file before opening the ungraded statements or source material. I selected the response that dealt with the observed risk most directly, preserved evidence and kept approved work running where practical. I treated explicit features of the fictional system, such as remotely locking this tablet, as facts about that system. The team assignments describe the game's handoffs.

PASS requires a distinguishable choice, defensible technical explanations and lesson, and support for any technique shown. A technique describes a pattern consistent with the event. For example, mass renames and a payment demand support suspected encryption, though the alert alone cannot prove the mechanism. I did not infer additional techniques from anomalous activity alone.

## Verification

I checked each of the 264 response explanations and 66 lessons, including the consequences of the alternatives. I checked all 13 labels against the five relevant active Enterprise ATT&CK records. None were revoked or deprecated in the supplied snapshot. The other 53 variants carried no ID. The review was offline using publisher extracts. It did not test live products, the interface or the scoring key. The choices remain ungraded here.

- Control numbers refer to the NIST [SP 800-53](https://doi.org/10.6028/NIST.SP.800-53r5) OSCAL catalog, revision 5.2.0. I used the statements and guidance for the defensive principles, then assessed likely effects against the evidence.
- MITRE [Enterprise ATT&CK](https://github.com/mitre-attack/attack-stix-data/blob/master/enterprise-attack/enterprise-attack.json) records were [T1566.002 Spearphishing Link](https://attack.mitre.org/techniques/T1566/002/) v2.8, [T1566.001 Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/) v2.2, [T1114.003 Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/) v1.4, [T1621 Multi-Factor Authentication Request Generation](https://attack.mitre.org/techniques/T1621/) v1.2 and [T1486 Data Encrypted for Impact](https://attack.mitre.org/techniques/T1486/) v1.5.
- Microsoft Entra references cover [risk investigation](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/id-protection/howto-identity-protection-investigate-risk.md), [MFA number matching](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/authentication/how-to-mfa-number-match.md), [revocation](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/users/users-revoke-access.md), [app grants](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/manage-application-permissions.md), [pending consent](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/identity/enterprise-apps/review-admin-consent-requests.md), [guest redemption](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/redemption-experience.md) and [redemption reset](https://github.com/MicrosoftDocs/entra-docs/blob/main/docs/external-id/reset-redemption-status.md). I interpreted termination as ending effective access at the service. An identity provider alone may be unable to cancel an application's own session, and a token can remain usable until expiry.
- Microsoft Azure references cover [Data Lake ACLs](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/data-lake-storage-access-control.md), [Blob anonymous access](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/storage/blobs/anonymous-read-access-prevent.md), [budgets](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/cost-management-billing/costs/tutorial-acm-create-budgets.md), [Service Bus duplicate detection](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/service-bus-messaging/duplicate-detection.md) and [VM backup and restore](https://github.com/MicrosoftDocs/azure-docs/blob/main/articles/backup/backup-azure-vms-automation.md).
- I checked resolver rewriting and caches against the [ISC BIND 9 reference](https://github.com/isc-projects/bind9/blob/main/doc/arm/reference.rst), and chain dates, time and identity against [OpenSSL verification options](https://github.com/openssl/openssl/blob/master/doc/man1/openssl-verification-options.pod).

| Variant | Choice | Result | Evidence and source |
|---|---|---|---|
| payslip/1 | B | PASS | Payroll denies a run. With zero clicks reported, remove the four lookalike links and warn recipients. T1566.002, SC-37, SI-8. |
| payslip/2 | D | PASS | A genuine sender distributed a misleading link. The disclosed password adds account containment to withdrawal. T1566.002, IA-5, Entra risk investigation. |
| relay/1 | A | PASS | The owner denies the external rule. Record and disable it and contain the creating session. Restarting leaves a saved rule. T1114.003, AC-4, AC-12. |
| relay/2 | C | PASS | The destination and date match ticket 42 and the owner confirms it. Record the exception and retain the expiry check. CM-3, AC-4, IR-5. |
| parcel/1 | B | PASS | The carrier denies the file. Three delivered copies justify a sweep and an open-event check even without alerts. T1566.001, SI-3, AU-6. |
| parcel/2 | D | PASS | Mail removal is complete. Execution after opening makes containment and forensic review of the laptop urgent. T1566.001, SC-7(20), IR-4(12). |
| schedule/1 | D | PASS | Dispatch confirms the correction and both IDs. Keep the confirmed revision available. AU-3, AU-6(9), IR-5. |
| schedule/2 | A | PASS | Only the first ID matches. Withdraw the lookalike login link and check who followed it. T1566.002, AU-6, IR-4. |
| push/1 | A | PASS | The accidental approval created a live session. End it and secure future sign-ins. T1621, AC-12, IA-5, Entra revocation. |
| push/2 | C | PASS | All nine password checks passed before denial. Secure that credential and review factors. There is no live session. T1621, IA-5, Entra MFA number matching. |
| roster/1 | A | PASS | Same device certificate, sanctioned VPN exit and owner confirmation explain the travel alert. IA-3, AC-2(12), Entra risk investigation on atypical travel. |
| roster/2 | D | PASS | An unmanaged device, unknown exit and owner denial justify ending access and checking credentials. AC-12, IA-5, Entra risk investigation. |
| keys/1 | C | PASS | No jobs remain. Disable the retired account and trace the successful login. AC-2(3), AC-2(12), AU-6. |
| keys/2 | A | PASS | The sole live reader still needs access. Test its replacement before retiring the old authenticator. CM-3(2), IA-5, IA-9. |
| consent/1 | D | PASS | A live grant and 60 reads require permission removal, access containment and impact review. Entra app grants and revocation, AU-6. |
| consent/2 | B | PASS | The request is pending and mailbox-wide access exceeds free/busy needs. Deny and narrow the request. Entra pending consent, AC-6. |
| locker/1 | C | PASS | Ongoing renames, unreadable files and a demand suggest encryption. Isolate to limit share damage and protect evidence and backups. T1486, SC-7(20), CP-9, IR-4. |
| locker/2 | A | PASS | The rebuild, containment and tested pre-encryption copy support verified restoration. T1486, CP-9(2), CP-10, Azure VM backup and restore. |
| update/1 | C | PASS | The approved signer, digest and installation window all match. Close this alert without authorising future filenames. CM-14, SI-7, CM-3. |
| update/2 | A | PASS | The binary ran despite failed verification, a different digest and no scheduled release. Isolate and retain the installer. CM-14, SI-7, IR-4(12). |
| badge/1 | C | PASS | Management can confirm the lock. Active dispatch sessions need separate containment. AC-11, AC-19, AC-12, Entra revocation. |
| badge/2 | D | PASS | The serial and full custody record identify a recovered locked tablet with no sessions left. CM-8, PE-20, IR-5. |
| sensor/1 | B | PASS | Six running agents lost contact together after the route disappeared. Restore the path and verify all feeds. CM-2, AU-5, SI-6. |
| sensor/2 | A | PASS | Five peers still report. Investigate the local policy change in isolation and verify the restored agent. CM-6, SC-7(20), SI-6. |
| bridge/1 | B | PASS | Guest reachability and an expired permit establish an open path. Remove the exception and retest separation. SC-7(5), AC-4(21), SI-6. |
| bridge/2 | C | PASS | Boundary denials and zero guest sessions agree. Document the enforced boundary. AU-6(3), AU-3, SC-7. |
| tunnel/1 | C | PASS | Device, time and effective reach match the clock-server approval. Keep the midnight expiry check. AC-17, MA-4, SC-10. |
| tunnel/2 | D | PASS | Both the window and destination are wrong. Terminate the tunnel and examine the database connection. MA-4, SC-10, AU-6. |
| lookup/1 | A | PASS | Only station 3 overrides the correct authoritative answer. Remove the local rewrite and verify that station. BIND Response Policy Zone Rewriting, SC-21, CM-6. |
| lookup/2 | D | PASS | All stations match the mistaken zone. Repair the authoritative record and check refreshed caches. SC-20, SC-21, BIND max-cache-ttl. |
| freight/1 | D | FAIL | The signed backup log matches source, destination, time and byte count. Closing fits. The debrief mixes completed and ongoing work. AU-3, SI-4(4), CP-9. See C04-F1. |
| freight/2 | A | PASS | A live unapproved database flow merits a targeted stop and preserved connection records. Throttling allows continued transfer. SI-4(4), AC-4, AU-9, IR-4. |
| snapshot/1 | A | PASS | Two integrity failures justify preserving the intact fallback and testing a fresh copy. CP-9(1), CP-9(2), Azure VM backup and restore. |
| snapshot/2 | C | PASS | The larger host restored the archive. Expand the separate scratch volume and retest. Deleting retained backups frees space elsewhere. CP-4, CP-9(2). |
| certificate/1 | B | PASS | Independent clocks agree on expiry and the name matches. Replace the certificate and verify the served chain. OpenSSL chain validation and verify_hostname, SC-17, SC-45. |
| certificate/2 | C | PASS | Only the tablet three years ahead fails. Correct its time and preserve identity checks. OpenSSL validity period and attime, SC-45. |
| restart/1 | D | PASS | The same timestamp and ID plus one healthy approved restart support a duplicate notice. AU-3, AU-6(3), Azure Service Bus duplicate detection. |
| restart/2 | A | PASS | The distinct crash event and dropped clients warrant the tested rollback and service verification. CM-2(3), CM-3(2), CP-10. |
| permissions/1 | D | PASS | The staff read succeeds despite dispatcher-only policy. Remove broad access and verify every child, since existing ACLs can persist. AC-3, AC-6, Azure Data Lake ACL inheritance. |
| permissions/2 | C | PASS | Policy allows listing. Failed document reads and logs limited to dispatchers support closure. AC-3, AU-6, Azure Data Lake file and directory permissions. |
| bucket/1 | B | PASS | An anonymous read returned private forms. Close public access and review request logs for impact. AC-22, AU-6, Azure Blob anonymous access. |
| bucket/2 | D | PASS | Only approved blank templates are public. The private archive denies anonymous reads. AC-14, AC-22, Azure Blob container permissions. |
| quota/1 | A | PASS | The owner and signed change confirm the bounded job. Monitor its independent scheduler limit. Azure budgets on notifications, SC-6, CM-3. |
| quota/2 | C | PASS | The owner denies the scaling job and its initiating session persists. Stop both sources of exposure. IR-4, AC-12, Azure budgets. |
| invoice/1 | B | PASS | One accepted delivery and a retried alert share an ID. Correlating them avoids a second send. AU-3, AU-6(3), Azure Service Bus duplicate detection. |
| invoice/2 | A | PASS | Distinct IDs and a copy to another customer establish misdelivery. Stop the route and escalate the disclosure. AC-4, IR-6, IR-9. |
| expiry/1 | B | PASS | The invite remains valid despite the contract ending. Cancel and test it while access is still pending. AC-2, PS-7, Entra guest redemption. |
| expiry/2 | A | PASS | The helper already has an editor role and active session. Remove both and review edits. AC-2, AC-12, AU-6, Entra redemption reset and revocation. |
| lantern-1/1 | D | PASS | Duty denies the link and all 60 messages arrived. Pull them and trace recipients for possible consent. T1566.002 on consent phishing, AU-6, IR-4. |
| lantern-1/2 | A | PASS | All copies remain queued with release imminent. Keep them held and preserve a sample. T1566.002, SI-8, IR-4(12). |
| lantern-2/1 | A | PASS | The dispatcher denies the grant and a token is active. Remove consent and ensure the token loses access. AC-3(8), Entra app grants and revocation. |
| lantern-2/2 | D | PASS | The request is pending with zero grants or tokens. Deny and check for related requests. AC-6, AU-6, Entra pending consent. |
| lantern-3/1 | C | PASS | Four confirmed private reads predate containment. Retain records and assess the affected files. AU-3, AU-6, AU-9, IR-6. |
| lantern-3/2 | B | PASS | Complete records show only denials, grants are gone and the block test passed. Keep monitoring. AU-6, SI-6, IR-5. |
| signal-1/1 | D | PASS | One disabled agent and an unauthorised change stand out against healthy peers. Isolate the screen and preserve local logs. SC-7(20), CM-6, AU-9. |
| signal-1/2 | A | PASS | Twelve agents are buffering after one shared uplink failed. Restore transport and retain local records. AU-5, AU-9, CP-8(2). |
| signal-2/1 | D | PASS | A payroll connection succeeded outside the collector-only approval. Close the excess path and review its use. SC-7(5), AC-4, AU-6. |
| signal-2/2 | C | PASS | The collector alone is reachable and the window remains open. Keep the exception through scheduled expiry and verify removal. MA-4, CM-3, SC-7(5). |
| signal-3/1 | C | PASS | Signed local records span the missing five minutes. Recover them and verify continuity. AU-9(3), AU-12(1), AU-6(3). |
| signal-3/2 | B | PASS | The full timeline contains identical signed retries. Count each event once while retaining originals. AU-7, AU-9, Azure Service Bus duplicate detection. |
| snow-1/1 | A | PASS | The old public edit link still exposes private numbers. Remove it, audit usage and limit sharing to authorised dispatchers. AC-21, AC-22, AU-6. |
| snow-1/2 | D | PASS | No public link exists. The signed change identifies which missing reader group should regain access. AC-3(7), AC-6, CM-3. |
| snow-2/1 | D | PASS | Duty denies the lookalike sender's login request. Quarantine and check who was exposed. T1566.002, SI-8, IR-4. |
| snow-2/2 | C | PASS | A callback and signed log validate both the ID and the private destination. Release the confirmed notice. SC-37, AU-6(9), IR-5. |
| snow-3/1 | B | PASS | Fifteen minutes after expiry an editor role and two sessions remain. Revoke both forms of access and test enforcement. AC-3(8), AC-12, SI-6, Entra revocation. |
| snow-3/2 | D | PASS | Cleanup, session review and a fresh denial confirm that emergency rights ended. Keep that evidence. AC-2, SI-6, IR-5. |

## Findings

- P3 C04-F1 The timing in `freight/1` is unclear. The log and recipient evidence support D. One explanation describes “the complete transfer” while two others imply the same copy can still be delayed or halted. AU-3 distinguishes the event time and outcome. If the copy finished, explain how a new limit would affect subsequent work. If it is running, say so and match the byte count so far. This affects the debrief alone.

## Repeat check

After recording the finding, I compared it with the lessons log. C04-F1 repeats L-013. The debrief assumes a transfer state the supplied evidence does not establish consistently.
