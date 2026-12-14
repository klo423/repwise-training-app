(function(global){
  const scaleKeys=['sleep','energy','soreness','motivation','fatigue'];
  function localDateKey(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
  function assess(entry){
    if(!entry)return {status:'not-logged',score:null,label:'No recovery check-in today',reasons:['Log sleep, energy, soreness, motivation and fatigue for a transparent readiness estimate.'],pain:false};
    const painAreas=Object.entries(entry.painAreas||{}).filter(([,value])=>Boolean(value)).map(([muscle])=>muscle);
    const painText=String(entry.painNote||'').trim();
    if(painAreas.length||painText)return {status:'pain-reported',score:null,label:'Pause affected training',reasons:[...(painAreas.length?[`Pain reported in: ${painAreas.join(', ')}.`]:[]),...(painText?[`Note: ${painText}`]:[]),'Do not train through pain. Stop the affected movement and seek appropriate medical advice if symptoms persist, are sharp, or feel unusual.'],pain:true,painAreas};
    const missing=scaleKeys.filter(key=>!Number.isFinite(Number(entry[key])));
    if(missing.length)return {status:'incomplete',score:null,label:'Check-in incomplete',reasons:[`Missing ratings: ${missing.join(', ')}.`],pain:false};
    const values=scaleKeys.map(key=>Math.max(1,Math.min(5,Number(entry[key]))));
    const [sleep,energy,generalSoreness,motivation,fatigue]=values;
    const localScores=Object.entries(entry.muscleSoreness||{}).map(([muscle,value])=>[muscle,Number(value)]).filter(([,value])=>Number.isFinite(value));
    const localSoreness=localScores.map(([,value])=>value),soreMuscles=localScores.filter(([,value])=>value>=4).map(([muscle])=>muscle);
    const soreness=localSoreness.length?Math.max(generalSoreness,localSoreness.reduce((a,b)=>a+b,0)/localSoreness.length,(Math.max(...localSoreness)+generalSoreness)/2):generalSoreness;
    const score=Math.round(((sleep*0.25+energy*0.25+motivation*0.15+(6-soreness)*0.15+(6-fatigue)*0.20)-1)/4*100);
    const reasons=[];
    if(sleep<=2)reasons.push('Sleep rating is low.');if(energy<=2)reasons.push('Energy is low.');if(generalSoreness>=4)reasons.push('General soreness is high.');if(soreMuscles.length)reasons.push(`Muscle-specific soreness is high in: ${soreMuscles.join(', ')}.`);if(fatigue>=4)reasons.push('General fatigue is high.');if(motivation<=2)reasons.push('Motivation is low.');
    let status=score>=70?'ready':score>=45?'caution':'recover';if(soreMuscles.length&&status==='ready')status='caution';
    return {status,score,label:status==='ready'?'Readiness looks good':status==='caution'?'Consider a lighter or alternate session':'Prioritize recovery',reasons:reasons.length?reasons:['Your ratings are broadly steady today. This is a self-reported check-in, not a medical measure.'],pain:false,soreMuscles};
  }
  function todayEntry(entries=[],date=new Date()){const key=localDateKey(date);return entries.find(entry=>entry.date===key)||null}
  global.RepwiseRecovery={assess,todayEntry,scaleKeys};
})(window);
