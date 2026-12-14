const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const routineMatch=html.match(/const routines=\[([\s\S]*?)\n    \];\n    const weekdays=/);
assert.ok(routineMatch,'routine list should be present');
const getNames=[...html.matchAll(/\{name:'([^']+)',sets:\d+,reps:/g)].map(match=>match[1]);

const expected={
  monday:['Dumbbell floor press','Dumbbell squeeze press','Dumbbell floor fly','Dumbbell lateral raise','Dumbbell shoulder press','Overhead dumbbell triceps extension','Dumbbell triceps kickback'],
  tuesday:['Single-arm dumbbell row','TRX row','Dumbbell reverse fly','Dumbbell biceps curl','Hammer curl','Ab roller rollout','Reverse crunch','Plank'],
  thursday:['Goblet squat','Dumbbell Romanian deadlift','Dumbbell reverse lunge','Standing dumbbell calf raise','Dumbbell lateral raise','Dumbbell rear-delt raise','Reverse crunch','Dead bug','Plank'],
  saturday:['Dumbbell floor press','Dumbbell squeeze press','TRX chest press','Alternating dumbbell curl','Hammer curl','Overhead dumbbell triceps extension','Close-grip dumbbell floor press']
};

test('preloaded routine IDs and days match the fixed split',()=>{
  for(const id of ['monday-chest-shoulders-triceps','tuesday-back-biceps-abs','thursday-legs-shoulders-abs','saturday-chest-arms'])assert.match(html,new RegExp(`id:'${id}'`));
  for(const day of ['Mon','Tue','Thu','Sat'])assert.match(html,new RegExp(`day:'${day}'`));
});

test('all exact movement names are present',()=>{for(const movements of Object.values(expected))for(const name of movements)assert.ok(getNames.includes(name)||html.includes(`name:'${name}'`),`${name} missing`)});

test('fixed reps and set counts are represented',()=>{
  const exact=['sets:4,reps:\'8–12\'','sets:3,reps:\'10–12\'','sets:3,reps:\'10–15\'','sets:3,reps:\'12–15\'','sets:3,reps:\'30–60 sec\'','sets:3,reps:\'10 per side\'','sets:3,reps:\'10 per leg\'','sets:3,reps:\'15–20\'','sets:4,reps:\'10–12\'','sets:4,reps:\'8–12 per side\''];
  for(const token of exact)assert.ok(html.includes(token),`${token} missing`);
});

test('no bench or cable requirement and no blank workout mode',()=>{assert.doesNotMatch(html,/Start a blank workout/i);assert.doesNotMatch(html,/Full body [AB]/i);assert.match(html,/no bench or cable machine required/i);assert.match(html,/Upper chest without a bench/i)});

test('automatic workout generation controls are removed from UI and app modules',()=>{assert.doesNotMatch(html,/prepareWorkout|preparedWorkout|startPreparedWorkout|RepwiseWorkoutGenerator\.prepareNext/i);assert.doesNotMatch(fs.readFileSync('ai/workout-generator.js','utf8'),/prepareNext|buildWeeklyPlan/);assert.match(html,/FIXED PROGRAMME/i)});
