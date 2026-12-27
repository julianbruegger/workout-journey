import type { Vehicle } from './game/engine.ts'

// Account request numbers describe when a read began, even if it finishes
// after the vehicle POST. Only the vehicle field needs this extra ordering.
export function linkedVehicle(latestRequest:()=>number){
  let confirmed:Vehicle='rail-bike'
  let ignoreThrough=0
  let saving:{vehicle:Vehicle}|undefined

  return {
    clear(){
      saving=undefined
      ignoreThrough=0
    },
    read(request:number,vehicle:Vehicle){
      if(saving) return saving.vehicle
      if(request>ignoreThrough) confirmed=vehicle
      return confirmed
    },
    async select(vehicle:Vehicle,headers:HeadersInit,failed:(previous:Vehicle,sessionChanged:boolean)=>void){
      // Let the picker respond immediately. A single writer sends only the
      // most recent pending selection after the previous request finishes.
      if(saving){
        saving.vehicle=vehicle
        return
      }
      const pending={vehicle}
      saving=pending
      while(saving===pending){
        const target=pending.vehicle
        let response:Response|undefined
        try {
          response=await fetch('/api/vehicle',{method:'POST',headers,body:JSON.stringify({vehicle:target}),
            redirect:'error',signal:AbortSignal.timeout(15000)})
        } catch { /* Recover using the last confirmed vehicle and a fresh account read. */ }
        if(saving!==pending) return // The session changed while the request was in flight.
        const sessionChanged=response?.status===401 || response?.status===409
        if(response?.ok) confirmed=target
        if(!sessionChanged && target!==pending.vehicle) continue
        saving=undefined
        ignoreThrough=latestRequest()
        if(!response?.ok) failed(confirmed,sessionChanged)
      }
    },
  }
}
