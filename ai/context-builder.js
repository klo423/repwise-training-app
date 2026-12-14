(function(global){
  function buildContext(state,analysis){
    const logs=Array.isArray(state.logs)?state.logs:[];
    return {
      product:'Repwise local training companion',
      privacy:'This context was prepared locally. No workout data is sent until the user manually pastes the prompt into Claude.',
      profile:{experience:state.profile?.experience,goal:state.profile?.goal,daysPerWeek:state.profile?.daysPerWeek,sessionMinutes:state.profile?.sessionMinutes,equipment:state.profile?.equipment,maxDumbbellKg:state.profile?.maxDumbbellKg,priorities:state.profile?.priorities,avoidExercises:state.profile?.avoidExercises},
      analysis:global.RepwiseAnalysis.summarizeForPrompt(analysis),
      recentSessions:logs.slice().sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,6).map(log=>({date:log.date,name:log.name,recovery:log.recovery,exercises:(log.exercises||[]).map(exercise=>({name:exercise.name,muscle:exercise.muscle,sets:(exercise.sets||[]).map(set=>({reps:set.reps,load:set.weight,rir:set.rir,formOk:set.formOk}))}))})),
      limits:['Do not diagnose injury, overtraining or medical conditions.','Do not recommend training through pain.','Treat estimated strength metrics as rough trends.','Do not invent missing history.']
    };
  }
  function buildPrompt(context,question){return `You are helping review a strength-training log. Give cautious, evidence-based suggestions, distinguish observations from uncertainty, and never recommend training through pain. Do not diagnose medical conditions. Use only the supplied record; do not invent missing history. Keep the user in control of exercise and load changes.\n\nUSER QUESTION\n${String(question||'Review my training and suggest one sustainable next step.').trim()}\n\nLOCAL TRAINING CONTEXT\n${JSON.stringify(context,null,2)}\n\nPlease explain what in the provided training record supports each suggestion. If the record is insufficient, say so plainly.`}
  global.RepwiseContextBuilder={buildContext,buildPrompt};
})(window);
