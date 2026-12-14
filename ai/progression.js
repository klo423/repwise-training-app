(function(global){
  const validRir=set=>Number.isFinite(Number(set.rir))&&Number(set.rir)>=1&&Number(set.rir)<=3;
  const goodForm=set=>set.formOk===true||set.form==='good';
  const activeSets=exercise=>(exercise?.sets||[]).filter(set=>Number(set.reps)>0);
  const topSet=sets=>sets.length>0&&sets.every(set=>Number(set.reps)>=Number(set.repMax||0));
  function estimate(set){return Number(set.weight)>0&&Number(set.reps)>0?Number(set.weight)*(1+Number(set.reps)/30):0}
  function getAdvice({exercise,history=[],profile={},readiness=null,approvedWeight=null,decision=null}){
    const sets=activeSets(exercise),min=Number(exercise.repMin)||8,max=Number(exercise.repMax)||12,targetSets=Number(exercise.targetSets)||sets.length||3,cap=Number(profile.maxDumbbellKg)||30;
    const matching=history.flatMap(log=>(log.exercises||[]).filter(item=>item.name===exercise.name).map(item=>({date:log.date,sets:activeSets(item)}))).filter(item=>item.sets.length).sort((a,b)=>new Date(a.date)-new Date(b.date));
    const previous=matching.at(-1)||null,complete=sets.length>=targetSets,allAtTop=complete&&sets.slice(0,targetSets).every(set=>Number(set.reps)>=max),goodEffort=complete&&sets.slice(0,targetSets).every(set=>goodForm(set)&&validRir(set));
    const isDumbbell=/dumbbell|goblet/i.test(exercise.name||''),currentLoad=sets.length?Math.max(...sets.map(set=>Number(set.weight)||0)):0,atCap=isDumbbell&&currentLoad>=cap-0.01;
    let status='build-reps',confidence='medium',suggestedLoad=null,reason='';
    if(!complete){status='more-sets';reason=`Log ${targetSets} working sets before reviewing progression.`}
    else if(!allAtTop){status='build-reps';reason=`Keep the load and add clean reps toward ${max} per working set, staying within ${min}–${max}.`}
    else if(!goodEffort){status='repeat-load';reason='Repeat this load until every set has good form and about 1–3 RIR. Failure is not required.'}
    else if(readiness?.pain){status='pause';reason='Pain was reported. Skip progression and pause the affected movement.'}
    else if(readiness&&readiness.score!==null&&readiness.score<45){status='recover';reason='Readiness ratings are low today. Keep the load or choose recovery; do not progress this session.'}
    else if(decision?.status==='rejected'&&history.length<=Number(decision.logCount||0)){status='rejected';reason='You chose to keep this load. Repeat it and log another comparable session before reviewing an increase again.'}
    else if(atCap){status='load-limit';confidence='high';reason=`At the ${cap} kg dumbbell cap. Keep the load and try unilateral work, a 3-second eccentric, a pause, safer longer range, or add reps gradually up to ${max+4}.`}
    else {
      const priorTop=previous&&previous.sets.length>=targetSets&&previous.sets.slice(0,targetSets).every(set=>Number(set.reps)>=max&&validRir(set)&&goodForm(set));
      if(!priorTop){status='confirm-next-session';reason='Top-end reps and form look ready. Repeat once more at this load before considering an increase.'}
      else {status='ready-to-review';confidence='high';const step=Number(profile.dumbbellIncrement)||1;suggestedLoad=Math.min(cap,currentLoad+step);reason=`You reached ${max} reps on all working sets with good form and 1–3 RIR in two comparable sessions. A small increase to ${suggestedLoad} kg per dumbbell is reasonable to consider.`}
    }
    return {exercise:exercise.name,status,confidence,previous:previous?{date:previous.date,sets:previous.sets.map(set=>({reps:Number(set.reps)||0,weight:Number(set.weight)||0,rir:set.rir??null}))}:null,current:sets.map(set=>({reps:Number(set.reps)||0,weight:Number(set.weight)||0,rir:set.rir??null,formOk:goodForm(set)})),suggestedLoad,approvedLoad:approvedWeight,reason,topRepTarget:max};
  }
  function detectPlateaus(trends=[],window=4){return trends.filter(item=>item.sessions>=window&&item.plateau).map(item=>({exercise:item.name,confidence:'medium',reason:`No clear estimated-strength improvement across the last ${window} comparable sessions. Review technique, recovery and consistency before changing the plan.`,options:['Review technique and log consistency','Check sleep, fatigue and soreness','Try a new rep range or equipment-compatible variation','Reduce working sets temporarily if fatigue is also elevated']}))}
  global.RepwiseProgression={getAdvice,detectPlateaus,estimate};
})(window);
