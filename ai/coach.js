(function(global){
  function analyzeState(state){return global.RepwiseAnalysis.analyze(state.logs||[],state.recoveryEntries||[],state.profile||{},Date.now())}
  function insights(state,analysis=analyzeState(state)){
    const items=[],week=analysis.windows.last7,month=analysis.windows.last28;
    if(!month.workouts)items.push({type:'getting-started',title:'Build a baseline first',detail:'There is no saved workout history yet. Complete a few sessions before changing volume or loads.',confidence:'high'});
    else items.push({type:'consistency',title:`${month.workouts} sessions in 28 days`,detail:`That is ${analysis.fourWeekFrequency.toFixed(1)} sessions per week on average. Your profile target is ${state.profile?.daysPerWeek||4}; adjust the plan to fit your actual schedule.`,confidence:'high'});
    const plateaus=global.RepwiseProgression.detectPlateaus(analysis.exerciseTrends);
    plateaus.forEach(item=>items.push({type:'plateau',title:`Review ${item.exercise}`,detail:item.reason,confidence:item.confidence,actions:item.options}));
    const dropping=analysis.exerciseTrends.filter(item=>item.performanceDrop);
    dropping.forEach(item=>items.push({type:'performance',title:`Recent performance dipped: ${item.name}`,detail:'The last two comparable sessions are lower than the two before. Check logging consistency, technique and recovery before changing the program.',confidence:'medium'}));
    const recovery=global.RepwiseRecovery.assess(global.RepwiseRecovery.todayEntry(state.recoveryEntries||[]));
    if(recovery.status==='pain-reported')items.unshift({type:'safety',title:'Pause affected training',detail:recovery.reasons.join(' '),confidence:'high'});
    else if(recovery.status==='recover'||recovery.status==='caution')items.push({type:'recovery',title:recovery.label,detail:recovery.reasons.join(' '),confidence:'medium'});
    const balance=analysis.weeklyBalance;
    if(week.workouts&&balance.neglected.length)items.push({type:'balance',title:'Priority areas not trained this week',detail:`No direct working sets logged for ${balance.neglected.join(', ')}. This is a distribution observation, not a prompt to add volume; consider rotating priorities next week if recovery and schedule allow.`,confidence:'medium'});
    if(balance.highVolume.length)items.push({type:'balance',title:'Review concentrated weekly volume',detail:`${balance.highVolume.map(item=>`${item.muscle}: ${item.directSets} direct sets`).join('; ')}. This is a cue to check effort and recovery, not an automatic instruction to add or remove sets.`,confidence:'medium'});
    if(balance.pushPullImbalance)items.push({type:'balance',title:'Push/pull work is uneven',detail:`This week has ${balance.pushSets} direct push sets and ${balance.pullSets} direct pull sets. Review the distribution over several weeks before changing the plan.`,confidence:'medium'});
    if(balance.closeRecovery.length)items.push({type:'recovery',title:'Repeated muscle work close together',detail:`${balance.closeRecovery.join(', ')} appear on sessions less than 24 hours apart. Consider spacing demanding work if performance or soreness is affected.`,confidence:'medium'});
    if(week.workouts>=2&&balance.coreTrainingDays===0)items.push({type:'balance',title:'No direct core work logged this week',detail:'Add core work only if it matches your goals and recovery; compound lifts also require trunk bracing but are not counted as direct core sets.',confidence:'low'});
    if(week.workouts>=2&&balance.legTrainingDays===0)items.push({type:'balance',title:'No direct leg work logged this week',detail:'Your recent logged sessions did not include direct quadriceps or hamstring/glute sets. Consider a lower-body variation if it fits your priorities and comfort.',confidence:'medium'});
    if(week.workouts&&!Object.keys(analysis.weeklyMuscles).length)items.push({type:'balance',title:'Review training balance',detail:'Your recent workouts do not include enough completed set details to estimate direct muscle-group work.',confidence:'low'});
    return {items,recovery,analysis};
  }
  global.RepwiseCoach={analyzeState,insights};
})(window);
