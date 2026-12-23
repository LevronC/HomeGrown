"use client";
import { useEffect, useState } from "react";

const sequences = {
  together: [
    ["Waiting","Waiting","One substitution remains. Two players are ready."],
    ["Reads 1","Reads 1","Both requests check the same remaining place."],
    ["Approved","Reads 1","The first change uses the last place."],
    ["Approved","Approved","The second approval used an old count. Two changes claimed one place."]
  ],
  ordered: [
    ["Waiting","Waiting","One substitution remains. Two players are ready."],
    ["Reads 1","In queue","The official checks the first request while the second waits."],
    ["Approved","Reads 0","The official records the change, then checks the updated count."],
    ["Approved","Held","The second player stays on the bench. One place, one change."]
  ]
} as const;

export function SubstitutionReplay() {
  const [mode,setMode] = useState<keyof typeof sequences>("together");
  const [step,setStep] = useState(0);
  const [playing,setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => {
      setStep(step+1);
      if(step === 2) { setPlaying(false); window.dispatchEvent(new Event("match-cheer")); }
    },1550);
    return () => clearTimeout(id);
  },[step,playing]);
  const [left,right,caption] = sequences[mode][step];
  return <section tabIndex={-1} className="replay-desk" aria-label="Mukwano match simulation">
    <p className="font-broadcast uppercase tracking-widest">Mukwano · Match simulation</p>
    <h3>Two changes. One place.</h3>
    <label>Official’s decision<select value={mode} onChange={e=>{setMode(e.target.value as keyof typeof sequences);setPlaying(false);setStep(0);}}>
      <option value="together">Check both together</option><option value="ordered">Record each in order</option>
    </select></label>
    <div className="bench-board">{[left,right].map((status,i)=><div key={i}><b>{i===0?"14":"22"}</b><span>{status}</span></div>)}</div>
    <p aria-live="polite">{caption}</p>
    <div className="transport"><button disabled={!step} onClick={()=>{setPlaying(false);setStep(step-1);}}>Back</button>
    <button onClick={()=>{if(step===3)setStep(0);setPlaying(!playing);}}>{playing?"Pause":step===3?"Replay":"Play"}</button>
    <button disabled={step===3} onClick={()=>{setPlaying(false);setStep(step+1);if(step===2)window.dispatchEvent(new Event("match-cheer"));}}>Step</button></div>
    {step===3 && <p className="lesson">Mukwano processes a circle’s spending requests in order so each decision uses the updated balance.</p>}
  </section>;
}
