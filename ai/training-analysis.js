(function(global){
  const DAY=86400000;
  const muscleRules=[
    [/goblet squat|reverse lunge|split squat|squat/i,'Quadriceps'],
    [/romanian deadlift|hamstring curl|glute bridge/i,'Hamstrings & glutes'],
    [/floor press|chest press|push-up/i,'Chest'],
    [/overhead press|pike push-up/i,'Shoulders'],
    [/row/i,'Back'],
    [/biceps curl|trx biceps/i,'Biceps'],
    [/triceps extension/i,'Triceps'],
    [/ab roller|dead bug|plank/i,'Core']
  ];
  const directMuscle=name=>muscleRules.find(([pattern])=>pattern.test(name))?.[1]||'Other';
  const workoutExercises=log=>Array.isArray(log?.exercises)?log.exercises:[];
  const workSets=exercise=>(exercise?.sets||[]).filter(set=>Number(set.reps)>0);
  const setVolume=set=>(Number(set.weight)||0)*(Number(set.reps)||0);
  const exerciseMetric=exercise=>{
    const sets=workSets(exercise);
    return {sets:sets.length,reps:sets.reduce((n,set)=>n+(Number(set.reps)||0),0),volume:sets.reduce((n,set)=>n+setVolume(set),0),rir:sets.filter(set=>set.rir!==undefined&&set.rir!==null&&set.rir!=='').map(set=>Number(set.rir)),bestE1rm:sets.reduce((best,set)=>{const weight=Number(set.weight)||0,reps=Number(set.reps)||0;return weight&&reps?Math.max(best,weight*(1+reps/30)):best},0)};
  };
  const within=(log,days,now)=>new Date(log.date)>=new Date(now-DAY*days);
  function balanceOf(logs,weeklyMuscles,profile){
    const sets=Object.fromEntries(Object.entries(weeklyMuscles).map(([muscle,value])=>[muscle,value.directSets]));
    const priorities=profile.priorities||[],priorityMap={Chest:['Chest'],Back:['Back'],Shoulders:['Shoulders'],Arms:['Biceps','Triceps'],Core:['Core'],Legs:['Quadriceps','Hamstrings & glutes'],Quadriceps:['Quadriceps'],'Hamstrings & glutes':['Hamstrings & glutes']};
    const neglected=logs.length?priorities.filter(priority=>(priorityMap[priority]||[priority]).every(muscle=>!sets[muscle])):[];
    const highVolume=Object.entries(sets).filter(([,count])=>count>12).map(([muscle,directSets])=>({muscle,directSets}));
    const push=(sets.Chest||0)+(sets.Shoulders||0)+(sets.Triceps||0),pull=(sets.Back||0)+(sets.Biceps||0),combined=push+pull;
    const datesByMuscle={};logs.forEach(log=>workoutExercises(log).forEach(exercise=>{if(!workSets(exercise).length)return;const muscle=exercise.muscle||directMuscle(exercise.name||'');(datesByMuscle[muscle]||=new Set()).add(new Date(log.date).toDateString())}));
    const closeRecovery=[];for(const [muscle,dates] of Object.entries(datesByMuscle)){const ordered=[...dates].map(value=>new Date(value)).sort((a,b)=>a-b);for(let i=1;i<ordered.length;i++)if(ordered[i]-ordered[i-1]<DAY)closeRecovery.push(muscle)}
    return {neglected,highVolume,pushSets:push,pullSets:pull,pushPullImbalance:combined>=6&&(push===0||pull===0||Math.max(push,pull)/Math.max(1,Math.min(push,pull))>=2.5),closeRecovery:[...new Set(closeRecovery)],coreTrainingDays:datesByMuscle.Core?.size||0,legTrainingDays:new Set([...(datesByMuscle.Quadriceps||[]),...(datesByMuscle['Hamstrings & glutes']||[])]).size};
  }
  function analyze(logs=[],recoveryEntries=[],profile={},now=Date.now()){
    const history=logs.filter(log=>log&&log.date&&Array.isArray(log.exercises));
    const summarize=selected=>{
      const exercises=selected.flatMap(workoutExercises),sets=exercises.flatMap(workSets),rirs=sets.filter(set=>set.rir!==undefined&&set.rir!==null&&set.rir!=='').map(set=>Number(set.rir));
      return {workouts:selected.length,workingSets:sets.length,repetitions:sets.reduce((sum,set)=>sum+(Number(set.reps)||0),0),volume:sets.reduce((sum,set)=>sum+setVolume(set),0),averageRir:rirs.length?rirs.reduce((sum,n)=>sum+n,0)/rirs.length:null,minutes:selected.reduce((sum,log)=>sum+(Number(log.duration)||0),0)};
    };
    const windows={last7:summarize(history.filter(log=>within(log,7,now))),last14:summarize(history.filter(log=>within(log,14,now))),last28:summarize(history.filter(log=>within(log,28,now))),last8Weeks:summarize(history.filter(log=>within(log,56,now))),allTime:summarize(history)};
    const fourWeekFrequency=windows.last28.workouts/4;
    const weeklyMuscles={};
    history.filter(log=>within(log,7,now)).forEach(log=>workoutExercises(log).forEach(exercise=>{
      const muscle=exercise.muscle||directMuscle(exercise.name||'');
      const metrics=exerciseMetric(exercise);
      if(!weeklyMuscles[muscle])weeklyMuscles[muscle]={directSets:0,volume:0,exposures:0};
      weeklyMuscles[muscle].directSets+=metrics.sets;weeklyMuscles[muscle].volume+=metrics.volume;if(metrics.sets)weeklyMuscles[muscle].exposures++;
    }));
    const names=[...new Set(history.flatMap(log=>workoutExercises(log).map(exercise=>exercise.name).filter(Boolean)))];
    const exerciseTrends=names.map(name=>{
      const sessions=history.filter(log=>workoutExercises(log).some(exercise=>exercise.name===name)).map(log=>({date:log.date,exercise:workoutExercises(log).find(exercise=>exercise.name===name),metrics:exerciseMetric(workoutExercises(log).find(exercise=>exercise.name===name))})).sort((a,b)=>new Date(a.date)-new Date(b.date));
      const tail=sessions.slice(-4),values=tail.map(session=>session.metrics.bestE1rm).filter(Boolean),plateau=tail.length>=4&&values.length>=4&&((Math.max(...values)-Math.min(...values))/Math.max(...values)<.025);
      const previous=tail.slice(0,2).map(item=>item.metrics.bestE1rm),recent=tail.slice(-2).map(item=>item.metrics.bestE1rm),performanceDrop=tail.length>=4&&previous.every(Boolean)&&recent.every(Boolean)&&recent.reduce((a,b)=>a+b,0)/2<(previous.reduce((a,b)=>a+b,0)/2)*.92;
      return {name,sessions:sessions.length,last:sessions.at(-1)||null,plateau,performanceDrop,trend:sessions.slice(-6).map(item=>({date:item.date,e1rm:item.metrics.bestE1rm,volume:item.metrics.volume,reps:item.metrics.reps,sets:item.metrics.sets}))};
    });
    const weeks=new Map();history.forEach(log=>{const d=new Date(log.date),monday=new Date(d);monday.setDate(d.getDate()-((d.getDay()+6)%7));monday.setHours(0,0,0,0);const key=monday.toISOString().slice(0,10);weeks.set(key,(weeks.get(key)||0)+1)});
    const recentRecovery=recoveryEntries.filter(entry=>within({date:entry.date},14,now)).sort((a,b)=>new Date(b.date)-new Date(a.date));
    const recoveryMeans=recentRecovery.length?['sleep','energy','soreness','motivation','fatigue'].reduce((out,key)=>{const values=recentRecovery.map(entry=>Number(entry[key])).filter(Number.isFinite);out[key]=values.length?values.reduce((a,b)=>a+b,0)/values.length:null;return out},{ }):null;
    const weeklyBalance=balanceOf(history.filter(log=>within(log,7,now)),weeklyMuscles,profile);
    return {generatedAt:new Date(now).toISOString(),windows,fourWeekFrequency,weeklyMuscles,weeklyBalance,exerciseTrends,weeklyHistory:[...weeks].sort((a,b)=>a[0].localeCompare(b[0])).slice(-8).map(([week,workouts])=>({week,workouts})),recentRecovery:recoveryMeans,profile:{goal:profile.goal||'strength and muscle',daysPerWeek:Number(profile.daysPerWeek)||4}};
  }
  function summarizeForPrompt(analysis){return {periods:analysis.windows,weeklyFrequency:analysis.fourWeekFrequency,muscleGroups:analysis.weeklyMuscles,weeklyBalance:analysis.weeklyBalance,exerciseTrends:analysis.exerciseTrends.map(({name,sessions,plateau,performanceDrop,trend})=>({name,sessions,plateau,performanceDrop,trend})),recentRecovery:analysis.recentRecovery,weeklyHistory:analysis.weeklyHistory}}
  global.RepwiseAnalysis={analyze,directMuscle,exerciseMetric,summarizeForPrompt};
})(window);
