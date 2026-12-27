import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp, CircleUserRound, RefreshCw, TicketCheck, Play, X } from 'lucide-react'
import { SetDetails, unmatched } from './SetDetails.tsx'
import type { summarizeSets } from './game/setBreakdown.ts'
import Scene from './Scene.tsx'
import './account.css'

export type AccountState = {
  enabled: boolean
  connected: boolean
  syncing: boolean
  count: number
  error?: string
  view?: string
  progress?: string
  lastSyncedAt?: number
  retryAt?: number
  retryReason?: 'count' | 'changed' | 'limited'
}

type Props = { account: AccountState, unavailable: boolean, summary: ReturnType<typeof summarizeSets>, refresh: () => void, onDisconnect: () => void }
type Action = 'sync' | 'logout' | 'disconnect'

export function SessionCheck({signingIn}:{signingIn:boolean}){
  return <main className="opening">
    <div className="scene" aria-hidden="true"><Scene km={0} vehicle="rail-bike"/></div>
    <div role="status"><RefreshCw aria-hidden="true"/>{signingIn?'Checking your Hevy sign-in…':'Opening your journey…'}</div>
  </main>
}

const localTime = (at:number,withSeconds=false) => new Date(at).toLocaleString('en-GB',{
  day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:withSeconds?'2-digit':undefined
})
const workoutCount = (count:number) => count.toLocaleString('en-US') + (count===1?' workout':' workouts')

function syncMessage(account: AccountState) {
  if(account.progress) return account.progress
  if(account.error) {
    const reason=account.retryReason==='count'?'The workout total didn’t match Hevy’s count.':
      account.retryReason==='changed'?'Your Hevy history changed during import.':
      account.retryReason==='limited'?'Waiting for the Hevy request limit to reset.':'Import paused.'
    return reason + (account.retryAt && account.retryAt>Date.now()
      ? ' Automatic retry on ' + localTime(account.retryAt,true) + ' (local time).' : ' Retrying automatically.')
  }
  return account.count ? 'Checking for workout changes…' : 'Importing your Hevy workouts…'
}

type ImportProps = {
  account: AccountState
  unmapped: number
  welcome: boolean
  automatic: number
  highlights: ReactNode
  replay: () => void
  dismiss: () => void
}

export function ImportStatus({account,welcome,automatic,highlights,replay,dismiss,unmapped}:ImportProps) {
  if(!account.connected || (!account.syncing && !welcome)) return null
  const {syncing,count}=account
  const title=syncing ? syncMessage(account) : count ? workoutCount(count)+' imported' : 'Hevy connected'
  const detail=syncing ? (count ? 'Your last complete trip is still available.' : 'You can explore the sample trip while you wait.')
    : !count ? 'Your first finished workout will start your journey.'
    : automatic ? 'Your trip includes '+automatic+' automatic '+(automatic===1?'detour':'detours')+'. Replay to choose your own route.'
    : 'Watch your training turn into a journey. Route choices you make in replay are saved.'
  return <div className="import-strip">
    <div className="wrap">
      {syncing?<RefreshCw aria-hidden="true"/>:<TicketCheck aria-hidden="true"/>}
      <div role="status"><strong>{title}</strong><small>{detail}</small>
        {!syncing && unmapped>0 && <small>{unmatched(unmapped)} See My Hevy for details.</small>}
      </div>
      {!syncing && <div className="import-actions">
        {highlights}
        {count>0 && <button className="primary" onClick={replay}><Play/>Replay from Pilatus</button>}
        <button onClick={dismiss}>{count?'Dismiss':'Got it'}</button>
      </div>}
    </div>
  </div>
}

function Rules() {
  return <section>
    <h3>How to reach Narvik</h3>
    <p>Weighted leg sets fill your tank for climbs. Other weighted sets move you forward. A lighter vehicle travels farther with the same training.</p>
    <p>Some obstacles check your working sets over the last 14 days. You can wait and keep your spare kilometres, or take a longer route. If you leave the choice unanswered for 14 days, you take the detour.</p>
    <details>
      <summary>Is this real physics?</summary>
      <p>Each rep lifts the weight half a metre. Steel wheels lose 0.2% of the vehicle’s weight to rolling resistance. We ignore wind and braking. A 150 kg rail bike travels 1 km for every 600 kg you lift outside leg day.</p>
      <p>Climbing one metre uses twice the vehicle’s mass in leg volume. Nothing counts twice. Warm-ups don’t count. Unweighted and assisted working sets can help at muscle checks without moving the vehicle.</p>
      <p>Distances and climbs are approximate. The trees, gates, snowdrifts and remarkably patient cow are fictional.</p>
    </details>
  </section>
}

function HevyAccess({connected}:{connected:boolean}) {
  const overview=<>
    <p>We read your workouts and exercise templates to calculate your trip and stats. We check the workout count and look for recent edits and deletions before saving each import. We never change your Hevy workouts.</p>
    <p>The operator’s server saves workout summaries. If this site uses Cloudflare, your requests and trip data pass through Cloudflare.</p>
  </>
  return <>
    {!connected && overview}
    <details className="account-permissions">
      <summary>What Hevy shares</summary>
      {connected && overview}
      <p>We use <code>read-workout</code> and <code>read-exercise</code>. These permissions also cover exercise history and pinned notes. We never request those separately.</p>
      <p>Hevy sends your account ID, username and an optional profile photo link at sign-in. We keep the ID to sync your trip and discard the username, photo link and any notes included in workouts.</p>
    </details>
  </>
}

function Privacy() {
  return <section>
    <h3>Privacy &amp; storage</h3>
    <p>Demo workouts are simulated. Your browser saves demo progress in local storage. Restart the demo or clear this site’s browser data to remove it.</p>
    <p>The optional measurement log stays in this browser profile across demo resets and sign-outs. Anyone using the profile can open it. Delete it separately under Stats → Measurements.</p>
    <p>When you connect, this app uses a session cookie. The app server stores your Hevy account identifier, connection tokens, workout summaries and route choices.</p>
    <p>Signing out ends your session. Sync continues until you disconnect. To erase imported data from this app, sign in and select <strong>Disconnect &amp; erase</strong>. To revoke access at Hevy, remove Narvik or Bust under <strong>Apps and AI plugins</strong> in your Hevy profile settings.</p>
    <a className="privacy-link" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy &amp; data details (opens in a new tab)</a>
  </section>
}

export default function Account({ account, unavailable, summary, refresh, onDisconnect }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState<Action | null>(null)
  const [failure, setFailure] = useState('')
  const { connected, syncing, count } = account
  const enabled = account.enabled && !unavailable
  const label = connected ? 'My Hevy' : enabled ? 'Connect Hevy' : 'Demo mode'
  const Icon = connected || enabled ? CircleUserRound : CircleHelp

  async function act(action: Action) {
    if (busy || !connected || (action === 'disconnect' && !confirming)) return
    setBusy(action)
    setFailure('')
    try {
      const response = await fetch('/api/' + action, {
        method: 'POST',
        headers: { 'X-Journey': '1', 'X-Journey-View': account.view??'' },
        redirect: 'error',
      })
      if(response.status===401 || response.status===409){
        dialog.current?.close()
        onDisconnect()
        refresh()
        return
      }
      if (!response.ok) throw new Error()
    } catch {
      setFailure('Could not confirm the request. Check your connection and try again.')
      return
    } finally {
      setBusy(null)
    }
    if (action !== 'sync') onDisconnect()
    if (action !== 'sync') dialog.current?.close()
    refresh()
  }

  return <>
    <button className="account-trigger" aria-haspopup="dialog"
      aria-label={label + ' · Help and privacy'} onClick={() => dialog.current?.showModal()}>
      <Icon aria-hidden="true"/>{label}
    </button>
    {createPortal(<dialog className="account-dialog" ref={dialog} aria-labelledby="account-title"
      onClose={() => { setConfirming(false); setFailure('') }}>
      <div className="account-top">
        <h2 id="account-title">{connected ? 'Your Hevy journey' : enabled ? 'Connect Hevy' : 'Demo mode'}</h2>
        <button aria-label="Close" onClick={() => dialog.current?.close()}><X/></button>
      </div>
      {connected ? <>
        <p role="status">{workoutCount(count)} imported.
          {account.lastSyncedAt && <small>Last synced on {localTime(account.lastSyncedAt)} (local time)</small>}
          {syncing && <small>{syncMessage(account)}</small>}
          {summary.sets.unmapped>0 && <small>{unmatched(summary.sets.unmapped)}</small>}
        </p>
        {summary.covered>0 && <details className="account-sets">
          <summary>How your sets counted</summary>
          <SetDetails sets={summary.sets}/>
        </details>}
        {count>summary.covered && <p>{summary.covered>0 && 'Set counts cover '+summary.covered+' of '+count+' workouts. '}
          {syncing?'The next completed sync will update the set counts.':'Sync now for a complete set breakdown.'}
        </p>}
        <div className="account-actions">
          <button className="secondary" disabled={!!busy || syncing} onClick={() => act('sync')}>
            <RefreshCw/>{busy === 'sync' || syncing ? 'Syncing…' : 'Sync now'}
          </button>
          <button disabled={!!busy} onClick={() => act('logout')}>Sign out</button>
        </div>
      </> : unavailable ? <p>This demo stays in your browser. Close this window and select <strong>Try again</strong> to check your Hevy connection.</p>
        : enabled ? <p>Turn your training history into a rail journey with Narvik or Bust. You can accept or decline on Hevy.</p>
        : <p>Try the trip with sample workouts. Hevy connection is unavailable on this installation.</p>}
      {enabled && !connected && <HevyAccess connected={false}/>}
      {account.error && !syncing && <p role="alert">{account.error}</p>}
      {enabled && !connected && <a className="primary" href="/api/hevy/connect">Continue to Hevy</a>}
      {connected && (confirming ? <section className="account-erase">
        <h3>Erase your imported workouts?</h3>
        <p>This removes the link and imported data from Narvik or Bust. Your original Hevy workouts stay in Hevy.</p>
        <div className="account-actions">
          <button disabled={!!busy} onClick={() => setConfirming(false)}>Cancel</button>
          <button className="primary" disabled={!!busy} onClick={() => act('disconnect')}>
            {busy === 'disconnect' ? 'Erasing…' : 'Confirm & erase'}
          </button>
        </div>
      </section> : <button className="erase-link" disabled={!!busy} onClick={() => setConfirming(true)}>Disconnect &amp; erase</button>)}
      {failure && <p role="alert">{failure}</p>}
      {connected && <HevyAccess connected/>}
      {connected || enabled ? <><Privacy/><Rules/></> : <><Rules/><Privacy/></>}
      <footer>Map data from Natural Earth. Narvik or Bust is an independent project. Hevy does not make or endorse it.</footer>
    </dialog>, document.body)}
  </>
}
