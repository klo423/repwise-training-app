(function(global){
  const defaults=['Dumbbells','TRX','Ab roller','Bodyweight'];
  const catalog=[
    {name:'Goblet squat',muscle:'Quadriceps',equipment:'Dumbbells'},{name:'Dumbbell reverse lunge',muscle:'Quadriceps',equipment:'Dumbbells'},{name:'TRX split squat',muscle:'Quadriceps',equipment:'TRX'},{name:'Bodyweight split squat',muscle:'Quadriceps',equipment:'Bodyweight'},
    {name:'Dumbbell Romanian deadlift',muscle:'Hamstrings & glutes',equipment:'Dumbbells'},{name:'TRX hamstring curl',muscle:'Hamstrings & glutes',equipment:'TRX'},{name:'Glute bridge',muscle:'Hamstrings & glutes',equipment:'Bodyweight'},
    {name:'Dumbbell floor press',muscle:'Chest',equipment:'Dumbbells'},{name:'TRX chest press',muscle:'Chest',equipment:'TRX'},{name:'Push-up',muscle:'Chest',equipment:'Bodyweight'},
    {name:'Dumbbell overhead press',muscle:'Shoulders',equipment:'Dumbbells'},{name:'Pike push-up',muscle:'Shoulders',equipment:'Bodyweight'},
    {name:'One-arm dumbbell row',muscle:'Back',equipment:'Dumbbells'},{name:'TRX row',muscle:'Back',equipment:'TRX'},
    {name:'Dumbbell biceps curl',muscle:'Biceps',equipment:'Dumbbells'},{name:'TRX biceps curl',muscle:'Biceps',equipment:'TRX'},
    {name:'Dumbbell triceps extension',muscle:'Triceps',equipment:'Dumbbells'},{name:'Ab roller rollout',muscle:'Core',equipment:'Ab roller'},{name:'Dead bug',muscle:'Core',equipment:'Bodyweight'},{name:'Plank',muscle:'Core',equipment:'Bodyweight'}
  ];
  function availableEquipment(profile={}){return Array.isArray(profile.equipment)&&profile.equipment.length?profile.equipment:defaults}
  function compatible(item,profile){const enabled=availableEquipment(profile).map(value=>value.toLowerCase());return enabled.some(value=>item.equipment.toLowerCase().includes(value)||value.includes(item.equipment.toLowerCase()))}
  function substitutions(name,profile={}){const current=catalog.find(item=>item.name===name),avoided=new Set((profile.avoidExercises||[]).map(value=>value.toLowerCase()));return catalog.filter(item=>item.name!==name&&compatible(item,profile)&&(!current||item.muscle===current.muscle)&&!avoided.has(item.name.toLowerCase())).map(item=>({...item}))}
  function exercises(profile={}){const avoided=new Set((profile.avoidExercises||[]).map(value=>value.toLowerCase())),preferred=(profile.preferredExerciseTypes||[]).map(value=>value.toLowerCase());return catalog.filter(item=>{const type=item.equipment==='Dumbbells'?'dumbbell':item.equipment==='Ab roller'?'ab roller':item.equipment.toLowerCase();return compatible(item,profile)&&!avoided.has(item.name.toLowerCase())&&(!preferred.length||preferred.includes(type)||type==='ab roller')}).map(item=>({...item}))}
  global.RepwiseExerciseRecommendations={catalog,defaults,availableEquipment,substitutions,exercises};
})(window);
