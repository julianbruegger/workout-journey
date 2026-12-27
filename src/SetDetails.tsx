import type {SetBreakdown} from './game/setBreakdown.ts'
import './sets.css'

const count=(n:number)=>n.toLocaleString('en-US')
export const unmatched=(n:number)=>count(n)+(n===1?' set':' sets')+' left out because the exercise or muscle couldn’t be matched.'

export function SetDetails({sets}:{sets:SetBreakdown}){
  const {loaded,setsOnly,warmups,unmapped,skipped}=sets
  const counted=loaded+setsOnly
  const excluded=warmups+unmapped+skipped
  if(!counted && !excluded) return <small>No sets recorded in Hevy.</small>
  return <div className="set-details">
    <dl>
      <div><dt>Counted sets</dt><dd>{count(counted)}</dd></div>
      {loaded>0 && <div><dt>With lifting volume</dt><dd>{count(loaded)}</dd></div>}
      {setsOnly>0 && <div><dt>Muscle checks only</dt><dd>{count(setsOnly)}</dd></div>}
      {excluded>0 && <div className="set-exclusions"><dt>Excluded sets</dt><dd>{count(excluded)}</dd></div>}
      {warmups>0 && <div><dt>Warm-ups</dt><dd>{count(warmups)}</dd></div>}
      {unmapped>0 && <div><dt>Unmatched exercise or muscle</dt><dd>{count(unmapped)}</dd></div>}
      {skipped>0 && <div><dt>Incomplete or unsupported</dt><dd>{count(skipped)}</dd></div>}
    </dl>
    {setsOnly>0 && <small>Assisted, unweighted and timed sets can help at muscle checks without adding lifting volume.</small>}
    {unmapped>0 && <small>Check the exercise’s primary muscle in Hevy, then sync again. Unknown exercises stay out of the totals.</small>}
  </div>
}
