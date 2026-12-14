const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const context = { console };
context.window = context;
vm.createContext(context);
for (const name of [
  'training-analysis.js',
  'recovery.js',
  'progression.js',
  'exercise-recommendations.js',
  'workout-generator.js',
  'context-builder.js',
  'providers.js',
  'coach.js'
]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'ai', name), 'utf8'), context, { filename: name });
}

const now = Date.parse('2026-12-14T12:00:00Z');
const profile = { goal: 'strength', daysPerWeek: 4, maxDumbbellKg: 30, dumbbellIncrement: 1, priorities: ['Chest', 'Back', 'Core', 'Legs'], equipment: ['Dumbbells', 'TRX', 'Ab roller', 'Bodyweight'], preferredExerciseTypes: ['dumbbell', 'trx', 'bodyweight'], availableDays: ['Mon', 'Tue', 'Thu', 'Sat'], avoidExercises: [] };
const squatSets = (weight = 8) => Array.from({ length: 3 }, () => ({ reps: 12, weight, rir: 2, formOk: true }));
function log(id, daysAgo, name = 'Full body A', weight = 8) {
  return { id, name, date: new Date(now - daysAgo * 86400000).toISOString(), recovery: 4, duration: 40, setCount: 3, exercises: [{ name: 'Goblet squat', muscle: 'Quadriceps', sets: squatSets(weight) }] };
}

 test('analysis computes windows, workload and direct muscle balance from saved sets', () => {
  const logs = [log('recent', 1), log('fortnight', 10), log('old', 70)];
  const result = context.RepwiseAnalysis.analyze(logs, [], profile, now);
  assert.equal(result.windows.last7.workouts, 1);
  assert.equal(result.windows.last14.workouts, 2);
  assert.equal(result.windows.allTime.workouts, 3);
  assert.equal(result.windows.last7.repetitions, 36);
  assert.equal(result.windows.last7.volume, 288);
  assert.equal(result.weeklyMuscles.Quadriceps.directSets, 3);
  assert.ok(result.weeklyBalance.neglected.includes('Chest'));
});

test('readiness reports a pause when pain is present even with otherwise good ratings', () => {
  const entry = { sleep: 5, energy: 5, soreness: 1, motivation: 5, fatigue: 1, painAreas: { Chest: true } };
  const result = context.RepwiseRecovery.assess(entry);
  assert.equal(result.status, 'pain-reported');
  assert.equal(result.score, null);
  assert.equal(result.pain, true);
});

test('double progression requires repeated top-range, good-form, 1-3 RIR sessions', () => {
  const history = [log('older', 4), log('previous', 2)];
  const exercise = { name: 'Goblet squat', targetSets: 3, repMin: 8, repMax: 12, sets: squatSets() };
  const advice = context.RepwiseProgression.getAdvice({ exercise, history, profile, readiness: { pain: false, score: 80 } });
  assert.equal(advice.status, 'ready-to-review');
  assert.equal(advice.suggestedLoad, 9);
  assert.equal(context.RepwiseProgression.getAdvice({ exercise, history: [], profile, readiness: { pain: false, score: 80 } }).status, 'confirm-next-session');
});

test('progression stops for pain or dumbbell cap and honors a user rejection', () => {
  const history = [log('older', 4), log('previous', 2)];
  const exercise = { name: 'Goblet squat', targetSets: 3, repMin: 8, repMax: 12, sets: squatSets(30) };
  assert.equal(context.RepwiseProgression.getAdvice({ exercise, history, profile, readiness: { pain: true } }).status, 'pause');
  assert.equal(context.RepwiseProgression.getAdvice({ exercise, history, profile, readiness: { pain: false, score: 80 } }).status, 'load-limit');
  const rejected = context.RepwiseProgression.getAdvice({ exercise: { ...exercise, sets: squatSets(8) }, history, profile, decision: { status: 'rejected', logCount: 2 }, readiness: { pain: false, score: 80 } });
  assert.equal(rejected.status, 'rejected');
});

test('exercise suggestions respect equipment and avoid lists', () => {
  const available = context.RepwiseExerciseRecommendations.exercises({ equipment: ['TRX', 'Bodyweight'], preferredExerciseTypes: ['trx', 'bodyweight'], avoidExercises: ['TRX row'] });
  assert.ok(available.length > 0);
  assert.ok(available.every(item => ['TRX', 'Bodyweight'].includes(item.equipment)));
  assert.ok(available.every(item => item.name !== 'TRX row'));
});

test('default profile declares four days and does not expose automatic workout generation', () => {
  assert.equal(context.RepwiseWorkoutGenerator.DEFAULT_PROFILE.daysPerWeek, 4);
  assert.deepEqual(Array.from(context.RepwiseWorkoutGenerator.DEFAULT_PROFILE.availableDays), ['Mon', 'Tue', 'Thu', 'Sat']);
  assert.equal(context.RepwiseWorkoutGenerator.prepareNext, undefined);
  assert.equal(context.RepwiseWorkoutGenerator.buildWeeklyPlan, undefined);
});

test('provider statuses distinguish offline, manual Claude and disabled API', async () => {
  assert.equal(context.RepwiseProviders.offline.getStatus().available, true);
  assert.equal(context.RepwiseProviders.claudeManual.getStatus().available, true);
  assert.equal(context.RepwiseProviders.futureClaudeAPI.getStatus().available, false);
  const response = await context.RepwiseProviders.offline.generateResponse({ analysis: { periods: { last28: { workouts: 0, workingSets: 0 } }, weeklyFrequency: 0, exerciseTrends: [] } }, 'review my log');
  assert.match(response.text, /not enough saved history/i);
});
