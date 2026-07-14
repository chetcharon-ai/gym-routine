import { useState, useEffect, useRef } from "react";

// localStorage adapter (replaces Claude's window.storage)
var storage = {
  get: function(key) {
    return new Promise(function(resolve) {
      try {
        var v = localStorage.getItem(key);
        if (v === null) resolve(null);
        else resolve({ value: v });
      } catch (e) { resolve(null); }
    });
  },
  set: function(key, value) {
    return new Promise(function(resolve) {
      try { localStorage.setItem(key, value); resolve(); } catch (e) { resolve(); }
    });
  }
};

var defaultWorkoutData = {
  1: { label: "Push", focus: "Chest, Shoulders, Triceps", color: "#a78bfa", bg: "rgba(167,139,250,0.12)", exercises: [
    { name: "Barbell Bench Press", sets: 4, reps: "6-8", rest: 150, tip: "Keep shoulder blades retracted and feet flat on the floor." },
    { name: "Incline Dumbbell Press", sets: 3, reps: "8-10", rest: 90, tip: "Control the descent, 2 seconds down." },
    { name: "Cable Lateral Raise", sets: 3, reps: "12-15", rest: 60, tip: "Lead with your elbows, not your wrists." },
    { name: "Overhead Press", sets: 3, reps: "8-10", rest: 90, tip: "Do not flare elbows out, keep them at 45 degrees." },
    { name: "Tricep Rope Pushdown", sets: 3, reps: "12-15", rest: 60, tip: "Fully extend at the bottom and squeeze." },
    { name: "Overhead Tricep Extension", sets: 3, reps: "10-12", rest: 60, tip: "Keep elbows close to your head throughout." }
  ]},
  2: { label: "Pull", focus: "Back, Biceps", color: "#38bdf8", bg: "rgba(56,189,248,0.12)", exercises: [
    { name: "Deadlift", sets: 4, reps: "5-6", rest: 180, tip: "Brace your core hard before each rep." },
    { name: "Pull-Up", sets: 4, reps: "8-10", rest: 90, tip: "Full stretch at the top, pull elbows to hips." },
    { name: "Seated Cable Row", sets: 3, reps: "10-12", rest: 90, tip: "Drive elbows back, squeeze between shoulder blades." },
    { name: "Dumbbell Single-Arm Row", sets: 3, reps: "10-12", rest: 60, tip: "Brace on a bench, rotate slightly at the top." },
    { name: "Barbell Curl", sets: 3, reps: "10-12", rest: 60, tip: "Avoid swinging, control both up and down." },
    { name: "Hammer Curl", sets: 2, reps: "12-15", rest: 60, tip: "Neutral grip hits the brachialis for arm thickness." }
  ]},
  4: { label: "Legs", focus: "Quads, Hamstrings, Glutes, Calves", color: "#4ade80", bg: "rgba(74,222,128,0.12)", exercises: [
    { name: "Barbell Back Squat", sets: 4, reps: "6-8", rest: 180, tip: "Break at hips and knees simultaneously." },
    { name: "Romanian Deadlift", sets: 3, reps: "8-10", rest: 120, tip: "Hinge at hips, feel the hamstring stretch." },
    { name: "Leg Press", sets: 3, reps: "10-12", rest: 90, tip: "High foot placement equals more glutes and hams." },
    { name: "Leg Curl", sets: 3, reps: "12-15", rest: 60, tip: "Curl fully and pause at peak contraction." },
    { name: "Walking Lunges", sets: 3, reps: "12 each", rest: 60, tip: "Keep torso upright and front knee over toe." },
    { name: "Standing Calf Raise", sets: 4, reps: "15-20", rest: 45, tip: "Full range, all the way up and all the way down." }
  ]},
  5: { label: "Upper", focus: "Full Upper Body", color: "#fb923c", bg: "rgba(251,146,60,0.12)", exercises: [
    { name: "Weighted Chin-Up", sets: 4, reps: "6-8", rest: 150, tip: "Supinated grip, great for back and biceps." },
    { name: "Dumbbell Shoulder Press", sets: 3, reps: "8-10", rest: 90, tip: "Press to full lockout, controlled descent." },
    { name: "T-Bar Row", sets: 3, reps: "8-10", rest: 90, tip: "Chest on pad removes low back stress." },
    { name: "Dumbbell Flat Press", sets: 3, reps: "10-12", rest: 90, tip: "Touch dumbbells at the top for a chest squeeze." },
    { name: "Face Pull", sets: 3, reps: "15-20", rest: 60, tip: "Elbows high and wide, great for shoulder health." },
    { name: "EZ-Bar Curl", sets: 2, reps: "10-12", rest: 60, tip: "Easier on wrists. Slow eccentric." },
    { name: "Skullcrusher", sets: 2, reps: "10-12", rest: 60, tip: "Lower to forehead slowly, explode up." }
  ]}
};

function mkWorkout(label, focus, color, bg, ex) {
  return { label: label, focus: focus, color: color, bg: bg, exercises: ex };
}

var PROGRAMS = [
  { category: "Beginner", color: "#4ade80", items: [
    { name: "StrongLifts 5x5", days: 3, desc: "Full body 3x per week with progressive overload on the big lifts.",
      schedule: { 1:1, 2:"rest", 3:2, 4:"rest", 5:1, 6:"rest", 7:"rest" },
      workouts: {
        1: mkWorkout("Workout A", "Squat, Bench, Row", "#4ade80", "rgba(74,222,128,0.12)", [
          { name:"Barbell Back Squat", sets:5, reps:"5", rest:180, tip:"Drive through heels, chest up." },
          { name:"Barbell Bench Press", sets:5, reps:"5", rest:180, tip:"Retract shoulder blades." },
          { name:"Barbell Row", sets:5, reps:"5", rest:180, tip:"Hinge at hips, pull to lower chest." }
        ]),
        2: mkWorkout("Workout B", "Squat, OHP, Deadlift", "#38bdf8", "rgba(56,189,248,0.12)", [
          { name:"Barbell Back Squat", sets:5, reps:"5", rest:180, tip:"Keep chest up." },
          { name:"Overhead Press", sets:5, reps:"5", rest:180, tip:"Core braced, lock out overhead." },
          { name:"Deadlift", sets:1, reps:"5", rest:180, tip:"Bar over mid-foot, neutral spine." }
        ])
      }
    }
  ]},
  { category: "Intermediate", color: "#38bdf8", items: [
    { name: "PPL", days: 6, desc: "6-day Push Pull Legs split hitting each muscle group twice per week.",
      schedule: { 1:1, 2:2, 3:4, 4:1, 5:2, 6:4, 7:"rest" },
      workouts: {
        1: mkWorkout("Push", "Chest, Shoulders, Triceps", "#a78bfa", "rgba(167,139,250,0.12)", [
          { name:"Barbell Bench Press", sets:4, reps:"6-8", rest:120, tip:"Control descent, explode up." },
          { name:"Overhead Press", sets:3, reps:"8-10", rest:90, tip:"Full lockout at top." },
          { name:"Cable Lateral Raise", sets:4, reps:"12-15", rest:60, tip:"Lead with elbows." },
          { name:"Tricep Rope Pushdown", sets:3, reps:"12-15", rest:60, tip:"Fully extend at bottom." }
        ]),
        2: mkWorkout("Pull", "Back, Biceps", "#38bdf8", "rgba(56,189,248,0.12)", [
          { name:"Deadlift", sets:4, reps:"5", rest:180, tip:"Bar over mid-foot." },
          { name:"Pull-Up", sets:4, reps:"6-10", rest:120, tip:"Full stretch at top." },
          { name:"Seated Cable Row", sets:3, reps:"10-12", rest:90, tip:"Squeeze shoulder blades." },
          { name:"Barbell Curl", sets:3, reps:"10-12", rest:60, tip:"No swinging." }
        ]),
        4: mkWorkout("Legs", "Quads, Hamstrings, Calves", "#4ade80", "rgba(74,222,128,0.12)", [
          { name:"Barbell Back Squat", sets:4, reps:"6-8", rest:180, tip:"Break parallel, chest up." },
          { name:"Romanian Deadlift", sets:3, reps:"10-12", rest:120, tip:"Feel the hamstring stretch." },
          { name:"Leg Press", sets:3, reps:"12-15", rest:90, tip:"High foot placement equals more glutes." },
          { name:"Standing Calf Raise", sets:4, reps:"15-20", rest:45, tip:"Full range of motion." }
        ])
      }
    }
  ]},
  { category: "Powerlifting", color: "#f87171", items: [
    { name: "531 Wendler", days: 4, desc: "5/3/1 wave loading with assistance work.",
      schedule: { 1:1, 2:2, 3:"rest", 4:3, 5:4, 6:"rest", 7:"rest" },
      workouts: {
        1: mkWorkout("Press Day", "OHP + Assistance", "#a78bfa", "rgba(167,139,250,0.12)", [
          { name:"Overhead Press", sets:3, reps:"5/3/1", rest:180, tip:"Wave loading." },
          { name:"Dumbbell Row", sets:5, reps:"10", rest:90, tip:"BBB assistance." },
          { name:"Dips", sets:5, reps:"10", rest:90, tip:"Body or weighted." }
        ]),
        2: mkWorkout("Deadlift Day", "Deadlift + Assistance", "#f87171", "rgba(248,113,113,0.12)", [
          { name:"Deadlift", sets:3, reps:"5/3/1", rest:180, tip:"Top set AMRAP." },
          { name:"Romanian Deadlift", sets:5, reps:"10", rest:120, tip:"BBB assistance." },
          { name:"Hanging Leg Raise", sets:5, reps:"10", rest:60, tip:"Core work." }
        ]),
        3: mkWorkout("Bench Day", "Bench + Assistance", "#38bdf8", "rgba(56,189,248,0.12)", [
          { name:"Barbell Bench Press", sets:3, reps:"5/3/1", rest:180, tip:"AMRAP top set." },
          { name:"Incline Dumbbell Press", sets:5, reps:"10", rest:90, tip:"BBB volume." },
          { name:"Dumbbell Row", sets:5, reps:"10", rest:90, tip:"Back assistance." }
        ]),
        4: mkWorkout("Squat Day", "Squat + Assistance", "#4ade80", "rgba(74,222,128,0.12)", [
          { name:"Barbell Back Squat", sets:3, reps:"5/3/1", rest:180, tip:"Rep PR top set." },
          { name:"Leg Press", sets:5, reps:"10", rest:120, tip:"BBB volume." },
          { name:"Leg Curl", sets:5, reps:"10", rest:60, tip:"Hamstring assist." }
        ])
      }
    }
  ]}
];

var EXERCISE_LIBRARY = [
  { group: "Chest", color: "#a78bfa", items: ["Barbell Bench Press","Incline Barbell Press","Decline Bench Press","Dumbbell Bench Press","Incline Dumbbell Press","Dumbbell Flat Press","Cable Fly","Pec Deck","Push-Up","Dips","Cable Crossover"]},
  { group: "Back", color: "#38bdf8", items: ["Deadlift","Pull-Up","Chin-Up","Lat Pulldown","Seated Cable Row","Bent Over Row","T-Bar Row","Dumbbell Single-Arm Row","Meadows Row","Face Pull","Straight-Arm Pulldown","Shrugs"]},
  { group: "Legs", color: "#4ade80", items: ["Barbell Back Squat","Front Squat","Hack Squat","Leg Press","Bulgarian Split Squat","Walking Lunges","Romanian Deadlift","Leg Curl","Leg Extension","Standing Calf Raise","Seated Calf Raise","Goblet Squat"]},
  { group: "Shoulders", color: "#fb923c", items: ["Overhead Press","Dumbbell Shoulder Press","Arnold Press","Lateral Raise","Cable Lateral Raise","Rear Delt Fly","Upright Row","Front Raise","Face Pull","Landmine Press"]},
  { group: "Arms", color: "#f472b6", items: ["Barbell Curl","EZ-Bar Curl","Hammer Curl","Dumbbell Curl","Preacher Curl","Cable Curl","Tricep Rope Pushdown","Overhead Tricep Extension","Skullcrusher","Close-Grip Bench Press","Dips (Triceps)"]},
  { group: "Core", color: "#fbbf24", items: ["Plank","Hanging Leg Raise","Cable Crunch","Ab Wheel Rollout","Russian Twist","Sit-Up","Dead Bug","Pallof Press"]}
];

var DAY_NAMES = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
var WORKOUT_OPTIONS = [{id:"rest",label:"Rest"},{id:1,label:"Push"},{id:2,label:"Pull"},{id:4,label:"Legs"},{id:5,label:"Upper"}];
var DEFAULT_SCHEDULE = {1:1,2:2,3:"rest",4:4,5:5,6:"rest",7:"rest"};
var CONFETTI_COLORS = ["#a78bfa","#38bdf8","#4ade80","#fb923c","#f472b6","#fbbf24","#f87171","#34d399"];
var WEEKLY_MSGS = [
  "Every rep you completed this week is a deposit in your health bank and you just made a full payment. Your muscles have been challenged, your cardiovascular system strengthened, and your discipline has leveled up. Now lock in next week and make consistency your superpower.",
  "You showed up, you pushed hard, and you finished what you started. That is the mark of a true champion. Each workout boosted your metabolism, built lean muscle, and released endorphins. Do not lose this momentum, schedule next week right now.",
  "Completing your full weekly plan means your body just went through serious positive transformation with stronger muscles, better endurance, and improved mental resilience. Consistent training compounds over time. Set next week and keep that fire burning."
];

var S = {
  bg:"#0f0f13", card:"#1a1a24", cardBorder:"#2a2a3a",
  surface:"#22222e", text:"#f0f0f5", muted:"#6b6b80", subtext:"#9999aa"
};

function fmtTime(seconds) {
  var s = parseInt(seconds, 10);
  if (isNaN(s) || s < 0) s = 60;
  var m = Math.floor(s / 60);
  var sec = s % 60;
  return m + ":" + (sec < 10 ? "0" : "") + sec;
}

function Modal(props) {
  return (
    <div onClick={props.onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200}}>
      <div onClick={function(e){e.stopPropagation();}} style={{background:S.card,borderRadius:"24px 24px 0 0",padding:"24px 20px 32px",width:"100%",maxWidth:520,border:"1px solid "+S.cardBorder,boxShadow:"0 -20px 60px rgba(0,0,0,0.6)",maxHeight:"88vh",overflowY:"auto"}}>
        {props.children}
      </div>
    </div>
  );
}

function Pill(props) {
  return <span style={{fontSize:11,fontWeight:600,color:S.muted,background:S.surface,borderRadius:6,padding:"3px 8px"}}>{props.children}</span>;
}

function DragHandle() {
  return <div style={{width:40,height:4,background:S.cardBorder,borderRadius:99,margin:"0 auto 20px"}}/>;
}

export default function GymApp() {
  var s1 = useState(1); var activeDay = s1[0]; var setActiveDay = s1[1];
  var s2 = useState({}); var completed = s2[0]; var setCompleted = s2[1];
  var s3 = useState(null); var expandedTip = s3[0]; var setExpandedTip = s3[1];
  var s4 = useState(DEFAULT_SCHEDULE); var scheduleMap = s4[0]; var setScheduleMap = s4[1];
  var s5 = useState(defaultWorkoutData); var workoutData = s5[0]; var setWorkoutData = s5[1];
  var s6 = useState(null); var editingDay = s6[0]; var setEditingDay = s6[1];
  var s7 = useState(null); var editModalIdx = s7[0]; var setEditModalIdx = s7[1];
  var s8 = useState(""); var editNameDraft = s8[0]; var setEditNameDraft = s8[1];
  var s9 = useState(null); var editDetailsIdx = s9[0]; var setEditDetailsIdx = s9[1];
  var s10 = useState(""); var editSetsDraft = s10[0]; var setEditSetsDraft = s10[1];
  var s11 = useState(""); var editRepsDraft = s11[0]; var setEditRepsDraft = s11[1];
  var s12 = useState(""); var editRestDraft = s12[0]; var setEditRestDraft = s12[1];
  var s14 = useState(false); var showSummary = s14[0]; var setShowSummary = s14[1];
  var s15 = useState(false); var showPrograms = s15[0]; var setShowPrograms = s15[1];
  var s16 = useState(null); var selectedCat = s16[0]; var setSelectedCat = s16[1];
  var s17 = useState({}); var history = s17[0]; var setHistory = s17[1];
  var s18 = useState(false); var loaded = s18[0]; var setLoaded = s18[1];
  var s19 = useState(false); var confirmingReset = s19[0]; var setConfirmingReset = s19[1];
  var s20 = useState(false); var showWeekly = s20[0]; var setShowWeekly = s20[1];
  var s21 = useState(""); var weeklyMsg = s21[0]; var setWeeklyMsg = s21[1];
  var s22 = useState([]); var confetti = s22[0]; var setConfetti = s22[1];
  var s23 = useState(false); var weeklyDone = s23[0]; var setWeeklyDone = s23[1];
  var s24 = useState({}); var weights = s24[0]; var setWeights = s24[1];
  var s25 = useState(0); var restRemaining = s25[0]; var setRestRemaining = s25[1];
  var s26 = useState(false); var restActive = s26[0]; var setRestActive = s26[1];
  var s27 = useState(false); var showManual = s27[0]; var setShowManual = s27[1];
  var s28 = useState({ label: "Custom", focus: "", color: "#f472b6", bg: "rgba(244,114,182,0.12)", exercises: [] }); var manualDraft = s28[0]; var setManualDraft = s28[1];
  var s29 = useState(null); var resetCustomDay = s29[0]; var setResetCustomDay = s29[1];
  var timerRef = useRef(null);

  useEffect(function() {
    (async function() {
      try {
        var results = await Promise.allSettled([
          storage.get("gym-schedule"),
          storage.get("gym-workouts"),
          storage.get("workout-history"),
          storage.get("gym-completed"),
          storage.get("gym-weights")
        ]);
        if (results[0].status === "fulfilled" && results[0].value) setScheduleMap(JSON.parse(results[0].value.value));
        if (results[1].status === "fulfilled" && results[1].value) setWorkoutData(JSON.parse(results[1].value.value));
        if (results[2].status === "fulfilled" && results[2].value) setHistory(JSON.parse(results[2].value.value));
        if (results[3].status === "fulfilled" && results[3].value) setCompleted(JSON.parse(results[3].value.value));
        if (results[4].status === "fulfilled" && results[4].value) setWeights(JSON.parse(results[4].value.value));
      } catch(e) {}
      finally { setLoaded(true); }
    })();
  }, []);

  useEffect(function() {
    if (!restActive) return;
    timerRef.current = setInterval(function() {
      setRestRemaining(function(prev) {
        if (prev <= 1) { setRestActive(false); clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
    return function() { clearInterval(timerRef.current); };
  }, [restActive]);

  async function save(k, v) { try { await storage.set(k, JSON.stringify(v)); } catch(e) {} }

  var activeWorkoutDay = scheduleMap[activeDay];
  var workout = activeWorkoutDay !== "rest" ? workoutData[activeWorkoutDay] : null;

  function setDayWorkout(day, id) {
    var n = Object.assign({}, scheduleMap); n[day] = id;
    setScheduleMap(n); save("gym-schedule", n); setEditingDay(null);
  }

  function updateWorkouts(n) { setWorkoutData(n); save("gym-workouts", n); }

  function renameExercise(idx, name) {
    if (!name.trim()) return;
    var n = JSON.parse(JSON.stringify(workoutData));
    n[activeWorkoutDay].exercises[idx].name = name.trim();
    updateWorkouts(n); setEditModalIdx(null);
    var ex = n[activeWorkoutDay].exercises[idx];
    setEditSetsDraft(String(ex.sets)); setEditRepsDraft(ex.reps); setEditRestDraft(String(ex.rest)); setEditDetailsIdx(idx);
  }

  function saveExerciseDetails(idx) {
    var n = JSON.parse(JSON.stringify(workoutData));
    var ex = n[activeWorkoutDay].exercises[idx];
    var num = parseInt(editSetsDraft, 10);
    var restNum = parseInt(editRestDraft, 10);
    ex.sets = isNaN(num) || num < 1 ? ex.sets : num;
    ex.reps = editRepsDraft.trim() || ex.reps;
    ex.rest = isNaN(restNum) || restNum < 0 ? ex.rest : restNum;
    updateWorkouts(n); setEditDetailsIdx(null);
  }

  function deleteExercise(idx) {
    var n = JSON.parse(JSON.stringify(workoutData));
    n[activeWorkoutDay].exercises.splice(idx, 1);
    updateWorkouts(n); setEditModalIdx(null); setExpandedTip(null);
  }

  function moveExercise(idx, dir) {
    var n = JSON.parse(JSON.stringify(workoutData));
    var arr = n[activeWorkoutDay].exercises;
    var newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[newIdx]; arr[newIdx] = tmp;
    updateWorkouts(n);
  }

  function adjustRest(exIdx, delta) {
    var n = JSON.parse(JSON.stringify(workoutData));
    var current = parseInt(n[activeWorkoutDay].exercises[exIdx].rest, 10);
    if (isNaN(current)) current = 60;
    var updated = current + delta;
    if (updated < 0) updated = 0;
    n[activeWorkoutDay].exercises[exIdx].rest = updated;
    updateWorkouts(n);
  }

  function updateWeight(exIdx, setIdx, val) {
    var key = activeDay + "-" + exIdx + "-" + setIdx;
    var n = Object.assign({}, weights);
    if (val) n[key] = val; else delete n[key];
    setWeights(n); save("gym-weights", n);
  }

  function todayKey() { return "day-" + activeDay; }
  async function persistHistory(n) { setHistory(n); save("workout-history", n); }

  function triggerWeeklyCelebration() {
    setWeeklyMsg(WEEKLY_MSGS[Math.floor(Math.random() * WEEKLY_MSGS.length)]);
    var pieces = [];
    for (var i = 0; i < 80; i++) {
      pieces.push({
        id: i, x: Math.random() * 100, delay: Math.random() * 2,
        duration: 2.5 + Math.random() * 2,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 6 + Math.random() * 8,
        shape: Math.random() > 0.5 ? "circle" : "rect"
      });
    }
    setConfetti(pieces); setShowWeekly(true); setWeeklyDone(true);
  }

  function checkWeeklyComplete(newCompleted) {
    if (weeklyDone) return;
    var days = Object.keys(scheduleMap);
    var workoutDays = days.filter(function(d) { return scheduleMap[parseInt(d)] !== "rest"; });
    if (workoutDays.length === 0) return;
    var allDone = workoutDays.every(function(day) {
      var wid = scheduleMap[parseInt(day)];
      var w = workoutData[wid];
      if (!w) return false;
      return w.exercises.every(function(ex, ei) {
        return Array.from({length: ex.sets}, function(_, si) {
          return !!newCompleted[day + "-" + ei + "-" + si];
        }).every(Boolean);
      });
    });
    if (allDone) triggerWeeklyCelebration();
  }

  function toggleSet(ei, si) {
    var fullKey = activeDay + "-" + ei + "-" + si;
    var wasNotDone = !completed[fullKey];
    var n = Object.assign({}, completed); n[fullKey] = !completed[fullKey];
    setCompleted(n); save("gym-completed", n);
    if (wasNotDone && loaded) {
      var dk = todayKey();
      var prev = history[dk] ? history[dk].count : 0;
      var label = workout ? workout.label : "Workout";
      var nh = Object.assign({}, history);
      nh[dk] = { count: prev + 1, label: label, day: activeDay };
      persistHistory(nh);
      if (workout && workout.exercises[ei]) {
        var restVal = parseInt(workout.exercises[ei].rest, 10);
        if (isNaN(restVal) || restVal <= 0) restVal = 60;
        setRestRemaining(restVal); setRestActive(true);
      }
      checkWeeklyComplete(n);
    }
  }

  function isSetDone(ei, si) { return !!completed[activeDay + "-" + ei + "-" + si]; }
  var totalSets = workout ? workout.exercises.reduce(function(a,e){return a+e.sets;},0) : 0;
  var doneSets = workout ? workout.exercises.reduce(function(a,e,ei){
    return a + Array.from({length:e.sets},function(_,si){return isSetDone(ei,si)?1:0;}).reduce(function(x,y){return x+y;},0);
  },0) : 0;
  var progress = totalSets > 0 ? Math.round((doneSets/totalSets)*100) : 0;

  function applyProgram(prog) {
    var nw = JSON.parse(JSON.stringify(defaultWorkoutData));
    Object.keys(prog.workouts).forEach(function(k) { nw[parseInt(k)] = prog.workouts[k]; });
    updateWorkouts(nw);
    setScheduleMap(prog.schedule); save("gym-schedule", prog.schedule);
    setCompleted({}); save("gym-completed", {});
    setShowPrograms(false); setSelectedCat(null); setActiveDay(1);
  }

  if (!loaded) {
    return <div style={{background:S.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:S.muted,fontFamily:"system-ui,sans-serif",fontSize:14}}>Loading your routine...</div>;
  }

  var cat = null;
  for (var ci = 0; ci < PROGRAMS.length; ci++) {
    if (PROGRAMS[ci].category === selectedCat) { cat = PROGRAMS[ci]; break; }
  }

  return (
    <div style={{background:S.bg,minHeight:"100vh",fontFamily:"system-ui,-apple-system,sans-serif",color:S.text,maxWidth:520,margin:"0 auto",padding:"24px 16px 40px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24}}>
        <div>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.12em",color:S.muted,textTransform:"uppercase",marginBottom:4}}>Your Plan</div>
          <div style={{fontSize:26,fontWeight:700,color:S.text,lineHeight:1.1}}>Gym Routine</div>
          <div style={{fontSize:13,color:S.muted,marginTop:4}}>Intermediate, Muscle Building, 4x per week</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={function(){setShowPrograms(true);setSelectedCat(null);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:12,padding:"10px 14px",cursor:"pointer",color:"#f472b6",fontSize:12,fontWeight:600}}>Program</button>
          <button onClick={function(){setShowSummary(true);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:12,padding:"10px 14px",cursor:"pointer",color:"#a78bfa",fontSize:12,fontWeight:600}}>Progress</button>
        </div>
      </div>

      {restActive && (
        <div style={{position:"sticky",top:0,zIndex:50,background:"linear-gradient(135deg,#a78bfa,#7c3aed)",borderRadius:14,padding:"12px 16px",marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 4px 20px rgba(124,58,237,0.4)"}}>
          <div>
            <div style={{fontSize:10,fontWeight:700,letterSpacing:"0.12em",color:"rgba(255,255,255,0.85)",textTransform:"uppercase"}}>Rest Timer</div>
            <div style={{fontSize:24,fontWeight:800,color:"#fff"}}>{fmtTime(restRemaining)}</div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button onClick={function(){setRestRemaining(function(p){return p+30;});}} style={{background:"rgba(255,255,255,0.2)",border:"none",borderRadius:8,padding:"6px 10px",fontSize:11,fontWeight:700,color:"#fff",cursor:"pointer"}}>+30s</button>
            <button onClick={function(){setRestActive(false);setRestRemaining(0);}} style={{background:"rgba(255,255,255,0.9)",border:"none",borderRadius:8,padding:"6px 12px",fontSize:11,fontWeight:700,color:"#7c3aed",cursor:"pointer"}}>Skip</button>
          </div>
        </div>
      )}

      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6,marginBottom:16}}>
        {DAY_NAMES.map(function(dn,idx){
          var day = idx+1;
          var wid = scheduleMap[day];
          var w = wid !== "rest" ? workoutData[wid] : null;
          var isActive = day === activeDay;
          var hasDot = history["day-"+day] && history["day-"+day].count > 0;
          var isCustom = typeof wid === "number" && wid >= 100;
          return (
            <button key={day} onClick={function(){setActiveDay(day);setEditingDay(null);}}
              onDoubleClick={function(){if(isCustom) setResetCustomDay(day);}}
              style={{border:isActive?"1.5px solid "+(w?w.color:"#6b6b80"):"1px solid "+S.cardBorder,borderRadius:12,padding:"10px 4px 8px",background:isActive?(w?w.bg:"rgba(107,107,128,0.1)"):S.card,cursor:"pointer",textAlign:"center",position:"relative"}}>
              {isCustom && <div style={{position:"absolute",top:4,right:4,width:6,height:6,borderRadius:"50%",background:"#f472b6"}}/>}
              {hasDot && !isActive ? <div style={{width:5,height:5,borderRadius:"50%",background:w?w.color:S.muted,margin:"0 auto 4px"}}/> : <div style={{height:9,marginBottom:4}}/>}
              <div style={{fontSize:10,fontWeight:600,letterSpacing:"0.05em",color:isActive?(w?w.color:S.subtext):S.muted,marginBottom:3}}>{dn}</div>
              <div style={{fontSize:11,fontWeight:700,color:isActive?(w?w.color:S.subtext):S.subtext}}>{w?w.label:"-"}</div>
            </button>
          );
        })}
      </div>

      <div style={{marginBottom:20}}>
        {editingDay !== activeDay ? (
          <button onClick={function(){setEditingDay(activeDay);}} style={{fontSize:12,color:S.muted,background:"none",border:"1px solid "+S.cardBorder,borderRadius:8,padding:"5px 12px",cursor:"pointer"}}>
            Change {DAY_NAMES[activeDay-1]} session
          </button>
        ) : (
          <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",background:S.card,border:"1px solid "+S.cardBorder,borderRadius:12,padding:"12px"}}>
            <span style={{fontSize:11,fontWeight:600,color:S.muted,letterSpacing:"0.08em",textTransform:"uppercase",marginRight:4}}>Set as</span>
            {WORKOUT_OPTIONS.map(function(opt){
              var w = opt.id !== "rest" ? workoutData[opt.id] : null;
              var isSel = scheduleMap[activeDay] === opt.id;
              return (
                <button key={opt.id} onClick={function(){setDayWorkout(activeDay,opt.id);}}
                  style={{fontSize:12,fontWeight:600,padding:"5px 12px",borderRadius:8,border:isSel?"1.5px solid "+(w?w.color:S.subtext):"1px solid "+S.cardBorder,background:isSel?(w?w.bg:"rgba(107,107,128,0.15)"):S.surface,color:isSel?(w?w.color:S.subtext):S.subtext,cursor:"pointer"}}>
                  {opt.label}
                </button>
              );
            })}
            <button onClick={function(){
              setManualDraft({ label: "Custom "+DAY_NAMES[activeDay-1], focus: "", color:"#f472b6", bg:"rgba(244,114,182,0.12)", exercises: [] });
              setShowManual(true);
            }} style={{fontSize:12,fontWeight:600,padding:"5px 12px",borderRadius:8,border:"1px solid #f472b650",background:"rgba(244,114,182,0.12)",color:"#f472b6",cursor:"pointer"}}>Manual</button>
            <button onClick={function(){setEditingDay(null);}} style={{fontSize:12,color:S.muted,background:"none",border:"none",cursor:"pointer",marginLeft:"auto"}}>{"\u2715"}</button>
          </div>
        )}
      </div>

      {workout ? (
        <div>
          <div style={{background:"linear-gradient(135deg,"+workout.bg+","+S.card+")",border:"1px solid "+workout.color+"30",borderRadius:20,padding:"20px",marginBottom:16}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
              <div>
                <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:workout.color,textTransform:"uppercase",marginBottom:6}}>{workout.focus}</div>
                <div style={{fontSize:28,fontWeight:800,color:S.text}}>{workout.label} Day</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:32,fontWeight:800,color:workout.color,lineHeight:1}}>{progress}%</div>
                <div style={{fontSize:12,color:S.subtext,marginTop:2}}>{doneSets}/{totalSets} sets</div>
              </div>
            </div>
            <div style={{background:"rgba(255,255,255,0.08)",borderRadius:99,height:6,overflow:"hidden"}}>
              <div style={{width:progress+"%",height:"100%",background:workout.color,borderRadius:99,transition:"width 0.4s ease"}}/>
            </div>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {workout.exercises.map(function(ex,ei){
              var tipOpen = expandedTip === ei;
              var allDone = Array.from({length:ex.sets},function(_,si){return isSetDone(ei,si);}).every(Boolean);
              return (
                <div key={ei} style={{background:allDone?workout.bg:S.card,border:"1px solid "+(allDone?workout.color+"50":S.cardBorder),borderRadius:16,padding:"16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                    <div style={{flex:1}}>
                      <div onDoubleClick={function(){setEditModalIdx(ei);setEditNameDraft(ex.name);}}
                        style={{fontSize:15,fontWeight:700,color:allDone?workout.color:S.text,textDecoration:allDone?"line-through":"none",cursor:"pointer",userSelect:"none",marginBottom:6}}>
                        {ex.name}
                      </div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                        <Pill>{ex.sets} sets</Pill>
                        <Pill>{ex.reps}</Pill>
                        <div style={{display:"inline-flex",alignItems:"center",gap:4,background:S.surface,borderRadius:6,padding:"2px 4px 2px 8px"}}>
                          <span style={{fontSize:11,fontWeight:600,color:S.muted}}>{fmtTime(ex.rest)} rest</span>
                          <button onClick={function(){adjustRest(ei,30);}} style={{background:"none",border:"none",color:S.muted,cursor:"pointer",fontSize:9,padding:"0 3px",lineHeight:1}}>{"\u25B2"}</button>
                          <button onClick={function(){adjustRest(ei,-30);}} style={{background:"none",border:"none",color:S.muted,cursor:"pointer",fontSize:9,padding:"0 3px",lineHeight:1}}>{"\u25BC"}</button>
                        </div>
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:4,marginLeft:8}}>
                      <button onClick={function(){moveExercise(ei,-1);}} disabled={ei===0} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:6,padding:"2px 6px",fontSize:10,color:ei===0?S.cardBorder:S.muted,cursor:ei===0?"default":"pointer"}}>{"\u25B2"}</button>
                      <button onClick={function(){moveExercise(ei,1);}} disabled={ei===workout.exercises.length-1} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:6,padding:"2px 6px",fontSize:10,color:ei===workout.exercises.length-1?S.cardBorder:S.muted,cursor:ei===workout.exercises.length-1?"default":"pointer"}}>{"\u25BC"}</button>
                    </div>
                    <button onClick={function(){setExpandedTip(tipOpen?null:ei);}} style={{background:tipOpen?workout.bg:S.surface,border:"1px solid "+(tipOpen?workout.color+"60":S.cardBorder),borderRadius:8,padding:"5px 10px",fontSize:11,fontWeight:600,color:tipOpen?workout.color:S.muted,cursor:"pointer",whiteSpace:"nowrap",marginLeft:8}}>Tip</button>
                  </div>
                  {tipOpen && (
                    <div style={{background:S.surface,borderRadius:10,padding:"10px 12px",fontSize:13,color:S.subtext,marginBottom:12,borderLeft:"3px solid "+workout.color}}>
                      {ex.tip}
                    </div>
                  )}
                  <div style={{display:"flex",flexDirection:"column",gap:6}}>
                    {Array.from({length:ex.sets},function(_,si){
                      var done = isSetDone(ei,si);
                      var wKey = activeDay + "-" + ei + "-" + si;
                      var weight = weights[wKey] || "";
                      return (
                        <div key={si} style={{display:"flex",gap:8,alignItems:"center"}}>
                          <div style={{fontSize:11,fontWeight:700,color:S.muted,width:24}}>S{si+1}</div>
                          <input type="text" placeholder="kg" value={weight} onChange={function(e){updateWeight(ei,si,e.target.value);}} style={{flex:1,background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,padding:"8px 10px",fontSize:13,color:S.text,outline:"none",boxSizing:"border-box"}}/>
                          <button onClick={function(){toggleSet(ei,si);}} style={{width:44,height:36,borderRadius:8,border:done?"1.5px solid "+workout.color:"1px solid "+S.cardBorder,background:done?workout.color:S.surface,color:done?"#000":S.muted,fontSize:done?16:12,fontWeight:700,cursor:"pointer"}}>{"\u2713"}</button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {progress===100 && (
            <div style={{marginTop:16,background:"rgba(74,222,128,0.1)",border:"1px solid rgba(74,222,128,0.3)",borderRadius:16,padding:"20px",textAlign:"center"}}>
              <div style={{fontSize:32,marginBottom:8}}>{"\uD83C\uDFC6"}</div>
              <div style={{fontSize:18,fontWeight:800,color:"#4ade80",marginBottom:4}}>Workout Complete!</div>
              <div style={{fontSize:13,color:S.subtext}}>Crushed it. Rest up and come back stronger.</div>
            </div>
          )}
        </div>
      ) : (
        <div style={{background:S.card,border:"1px solid "+S.cardBorder,borderRadius:20,padding:"40px 24px",textAlign:"center"}}>
          <div style={{fontSize:20,fontWeight:700,color:S.text,marginBottom:8}}>Rest Day</div>
          <div style={{fontSize:14,color:S.muted,lineHeight:1.6}}>Recovery is where muscle is built. Sleep well and stay hydrated.</div>
        </div>
      )}

      {resetCustomDay !== null && (
        <Modal onClose={function(){setResetCustomDay(null);}}>
          <DragHandle/>
          <div style={{fontSize:18,fontWeight:700,color:S.text,marginBottom:8}}>Custom Session</div>
          <div style={{fontSize:13,color:S.muted,marginBottom:20,lineHeight:1.5}}>Would you like to reset {DAY_NAMES[resetCustomDay-1]}'s session back to the default schedule?</div>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={function(){setResetCustomDay(null);}} style={{background:S.surface,color:S.muted,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button>
            <button onClick={function(){
              var defWid = DEFAULT_SCHEDULE[resetCustomDay];
              var ns = Object.assign({},scheduleMap); ns[resetCustomDay] = defWid;
              setScheduleMap(ns); save("gym-schedule",ns);
              var slotId = 100 + resetCustomDay;
              var stillUsed = Object.keys(ns).some(function(d){return ns[d]===slotId;});
              if (!stillUsed) { var nw = Object.assign({},workoutData); delete nw[slotId]; updateWorkouts(nw); }
              setResetCustomDay(null);
            }} style={{background:"#f472b6",color:"#000",border:"none",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:700,cursor:"pointer"}}>Reset</button>
          </div>
        </Modal>
      )}

      {showManual && (
        <Modal onClose={function(){setShowManual(false);}}>
          <DragHandle/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div style={{fontSize:18,fontWeight:700,color:S.text}}>Build {DAY_NAMES[activeDay-1]}'s Session</div>
            <button onClick={function(){setShowManual(false);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,width:32,height:32,cursor:"pointer",color:S.muted,fontSize:16}}>{"\u2715"}</button>
          </div>
          <div style={{fontSize:13,color:S.muted,marginBottom:16}}>Pick exercises from the library. Defaults: 3 sets, 10 reps, 60 sec rest.</div>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:8}}>Session name</div>
          <input value={manualDraft.label} onChange={function(e){setManualDraft(Object.assign({},manualDraft,{label:e.target.value}));}} style={{width:"100%",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 12px",fontSize:14,color:S.text,outline:"none",boxSizing:"border-box",marginBottom:16}}/>
          {manualDraft.exercises.length > 0 && (
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:manualDraft.color,textTransform:"uppercase",marginBottom:8}}>Selected ({manualDraft.exercises.length})</div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {manualDraft.exercises.map(function(ex,idx){
                  return (
                    <div key={idx} style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,padding:"8px 12px"}}>
                      <span style={{fontSize:13,fontWeight:600,color:S.text}}>{ex.name}</span>
                      <button onClick={function(){ var nd = Object.assign({},manualDraft); nd.exercises = nd.exercises.filter(function(_,i){return i!==idx;}); setManualDraft(nd); }} style={{background:"none",border:"none",color:"#f87171",fontSize:14,cursor:"pointer",padding:"0 4px"}}>{"\u2715"}</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:12}}>Exercise Library</div>
          {EXERCISE_LIBRARY.map(function(grp){
            return (
              <div key={grp.group} style={{marginBottom:16}}>
                <div style={{fontSize:12,fontWeight:700,color:grp.color,marginBottom:8}}>{grp.group}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {grp.items.map(function(name){
                    var alreadyAdded = manualDraft.exercises.some(function(e){return e.name===name;});
                    return (
                      <button key={name} onClick={function(){
                        if (alreadyAdded) return;
                        var nd = Object.assign({},manualDraft);
                        nd.exercises = nd.exercises.concat([{ name:name, sets:3, reps:"10", rest:60, tip:"" }]);
                        setManualDraft(nd);
                      }} style={{fontSize:11,fontWeight:600,padding:"5px 10px",borderRadius:7,border:"1px solid "+(alreadyAdded?grp.color:S.cardBorder),background:alreadyAdded?grp.color+"20":S.surface,color:alreadyAdded?grp.color:S.subtext,cursor:alreadyAdded?"default":"pointer",opacity:alreadyAdded?0.7:1}}>
                        {alreadyAdded?"\u2713 ":""}{name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:8}}>
            <button onClick={function(){setShowManual(false);}} style={{background:S.surface,color:S.muted,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
            <button onClick={function(){
              if (manualDraft.exercises.length === 0) return;
              var slotId = 100 + activeDay;
              var nw = JSON.parse(JSON.stringify(workoutData));
              nw[slotId] = { label: manualDraft.label || "Custom", focus: manualDraft.exercises.map(function(e){return e.name;}).slice(0,3).join(", "), color: manualDraft.color, bg: manualDraft.bg, exercises: manualDraft.exercises };
              updateWorkouts(nw);
              var ns = Object.assign({},scheduleMap); ns[activeDay] = slotId;
              setScheduleMap(ns); save("gym-schedule",ns);
              setShowManual(false); setEditingDay(null);
            }} style={{background:manualDraft.exercises.length===0?S.surface:manualDraft.color,color:manualDraft.exercises.length===0?S.muted:"#000",border:"none",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:700,cursor:manualDraft.exercises.length===0?"default":"pointer"}}>Save ({manualDraft.exercises.length})</button>
          </div>
        </Modal>
      )}

      {editModalIdx !== null && workout && (
        <Modal onClose={function(){setEditModalIdx(null);}}>
          <DragHandle/>
          <div style={{fontSize:18,fontWeight:700,color:S.text,marginBottom:16}}>Edit Exercise</div>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:8}}>Exercise name</div>
          <input value={editNameDraft} onChange={function(e){setEditNameDraft(e.target.value);}} autoFocus style={{width:"100%",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 12px",fontSize:14,color:S.text,outline:"none",boxSizing:"border-box"}}/>
          <div style={{display:"flex",gap:10,marginTop:20,justifyContent:"space-between"}}>
            <button onClick={function(){deleteExercise(editModalIdx);}} style={{background:"rgba(239,68,68,0.15)",color:"#f87171",border:"1px solid rgba(239,68,68,0.3)",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Delete</button>
            <div style={{display:"flex",gap:10}}>
              <button onClick={function(){setEditModalIdx(null);}} style={{background:S.surface,color:S.muted,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
              <button onClick={function(){renameExercise(editModalIdx,editNameDraft);}} style={{background:workout.color,color:"#000",border:"none",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Save</button>
            </div>
          </div>
        </Modal>
      )}

      {editDetailsIdx !== null && workout && (
        <Modal onClose={function(){setEditDetailsIdx(null);}}>
          <DragHandle/>
          <div style={{fontSize:18,fontWeight:700,color:S.text,marginBottom:4}}>Edit Details</div>
          <div style={{fontSize:13,color:workout.color,marginBottom:20,fontWeight:600}}>{workout.exercises[editDetailsIdx] ? workout.exercises[editDetailsIdx].name : ""}</div>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:8}}>Sets</div>
          <input type="number" value={editSetsDraft} onChange={function(e){setEditSetsDraft(e.target.value);}} style={{width:"100%",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 12px",fontSize:14,color:S.text,outline:"none",boxSizing:"border-box",marginBottom:12}}/>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:8}}>Reps</div>
          <input value={editRepsDraft} onChange={function(e){setEditRepsDraft(e.target.value);}} style={{width:"100%",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 12px",fontSize:14,color:S.text,outline:"none",boxSizing:"border-box",marginBottom:12}}/>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.1em",color:S.muted,textTransform:"uppercase",marginBottom:8}}>Rest (seconds)</div>
          <input type="number" value={editRestDraft} onChange={function(e){setEditRestDraft(e.target.value);}} style={{width:"100%",background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 12px",fontSize:14,color:S.text,outline:"none",boxSizing:"border-box",marginBottom:16}}/>
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={function(){setEditDetailsIdx(null);}} style={{background:S.surface,color:S.muted,border:"1px solid "+S.cardBorder,borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Cancel</button>
            <button onClick={function(){saveExerciseDetails(editDetailsIdx);}} style={{background:workout.color,color:"#000",border:"none",borderRadius:10,padding:"10px 18px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Save</button>
          </div>
        </Modal>
      )}

      {showPrograms && (
        <Modal onClose={function(){setShowPrograms(false);setSelectedCat(null);}}>
          <DragHandle/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              {selectedCat && <button onClick={function(){setSelectedCat(null);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,padding:"4px 10px",fontSize:12,color:S.muted,cursor:"pointer"}}>Back</button>}
              <div style={{fontSize:18,fontWeight:700,color:S.text}}>{selectedCat || "Choose a Program"}</div>
            </div>
            <button onClick={function(){setShowPrograms(false);setSelectedCat(null);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,width:32,height:32,cursor:"pointer",color:S.muted,fontSize:16}}>{"\u2715"}</button>
          </div>
          {!selectedCat ? (
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {PROGRAMS.map(function(c){
                return (
                  <button key={c.category} onClick={function(){setSelectedCat(c.category);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:14,padding:"16px",cursor:"pointer",textAlign:"left",width:"100%"}}>
                    <div style={{fontSize:11,fontWeight:700,letterSpacing:"0.1em",color:c.color,textTransform:"uppercase",marginBottom:4}}>{c.category}</div>
                    <div style={{fontSize:14,fontWeight:600,color:S.text,marginBottom:2}}>{c.items.length} program{c.items.length>1?"s":""}</div>
                    <div style={{fontSize:12,color:S.muted}}>{c.items.map(function(p){return p.name;}).join(", ")}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              {cat && cat.items.map(function(prog){
                return (
                  <div key={prog.name} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:14,padding:"16px"}}>
                    <div style={{fontSize:15,fontWeight:700,color:S.text,marginBottom:4}}>{prog.name}</div>
                    <div style={{fontSize:12,color:S.muted,lineHeight:1.6,marginBottom:14}}>{prog.desc}</div>
                    <button onClick={function(){applyProgram(prog);}} style={{width:"100%",background:cat.color+"25",border:"1px solid "+cat.color+"50",borderRadius:10,padding:"11px",fontSize:13,fontWeight:700,color:cat.color,cursor:"pointer"}}>Apply this program</button>
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {showSummary && (
        <Modal onClose={function(){setShowSummary(false);}}>
          <DragHandle/>
          {(function(){
            var entries = Object.entries(history);
            var weekDates = [];
            for (var i = 0; i < 7; i++) { var key = "day-"+(i+1); weekDates.push({key:key,dn:DAY_NAMES[i],count:history[key]?history[key].count:0}); }
            var weekSets = 0, weekDays = 0;
            for (var j = 0; j < weekDates.length; j++) { weekSets += weekDates[j].count; if (weekDates[j].count > 0) weekDays++; }
            var maxCount = 1;
            for (var k = 0; k < weekDates.length; k++) if (weekDates[k].count > maxCount) maxCount = weekDates[k].count;
            var bestDay = {count:0,dn:"None"};
            for (var m = 0; m < weekDates.length; m++) if (weekDates[m].count > bestDay.count) bestDay = weekDates[m];
            return (
              <div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
                  <div style={{fontSize:18,fontWeight:700,color:S.text}}>Progress Summary</div>
                  <button onClick={function(){setShowSummary(false);}} style={{background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:8,width:32,height:32,cursor:"pointer",color:S.muted,fontSize:16}}>{"\u2715"}</button>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:24}}>
                  <div style={{background:"rgba(167,139,250,0.12)",border:"1px solid rgba(167,139,250,0.2)",borderRadius:14,padding:"16px"}}>
                    <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.08em",color:"#a78bfa",textTransform:"uppercase",marginBottom:8}}>This week</div>
                    <div style={{fontSize:28,fontWeight:800,color:S.text}}>{weekSets}</div>
                    <div style={{fontSize:12,color:S.muted,marginTop:2}}>sets, {weekDays} day{weekDays!==1?"s":""} trained</div>
                  </div>
                  <div style={{background:"rgba(74,222,128,0.1)",border:"1px solid rgba(74,222,128,0.2)",borderRadius:14,padding:"16px"}}>
                    <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.08em",color:"#4ade80",textTransform:"uppercase",marginBottom:8}}>Best day</div>
                    <div style={{fontSize:28,fontWeight:800,color:S.text}}>{bestDay.dn}</div>
                    <div style={{fontSize:12,color:S.muted,marginTop:2}}>{bestDay.count} sets logged</div>
                  </div>
                </div>
                <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.08em",color:S.muted,textTransform:"uppercase",marginBottom:14}}>Weekly Activity</div>
                <div style={{display:"flex",alignItems:"flex-end",gap:6,height:90,marginBottom:10}}>
                  {weekDates.map(function(d,i){
                    var wid = scheduleMap[i+1];
                    var w = wid !== "rest" ? workoutData[wid] : null;
                    var isToday = (i+1) === activeDay;
                    var barColor = isToday?(w?w.color:"#a78bfa"):(d.count>0?(w?w.color+"80":"#a78bfa80"):S.surface);
                    return (
                      <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",height:"100%"}}>
                        <div style={{width:"100%",maxWidth:36,height:Math.max(4,(d.count/maxCount)*68)+"px",background:barColor,borderRadius:"6px 6px 4px 4px",marginBottom:8}}/>
                        <div style={{fontSize:10,fontWeight:600,color:isToday?(w?w.color:"#a78bfa"):S.muted}}>{d.dn}</div>
                      </div>
                    );
                  })}
                </div>
                {entries.length===0 && <div style={{fontSize:13,color:S.muted,textAlign:"center",padding:"12px 0"}}>No sets logged yet. Check off a set to start tracking.</div>}
                <button onClick={function(){setShowSummary(false);}} style={{marginTop:20,width:"100%",padding:"10px",borderRadius:10,border:"1px solid "+S.cardBorder,background:S.surface,color:S.subtext,fontSize:13,fontWeight:600,cursor:"pointer"}}>Close</button>
                {entries.length>0 && (confirmingReset ? (
                  <div style={{marginTop:12,display:"flex",gap:8,alignItems:"center",background:"rgba(239,68,68,0.1)",borderRadius:10,padding:"12px",border:"1px solid rgba(239,68,68,0.2)"}}>
                    <span style={{fontSize:12,color:"#f87171",flex:1}}>Reset all history?</span>
                    <button onClick={function(){setConfirmingReset(false);}} style={{fontSize:12,color:S.muted,background:S.surface,border:"1px solid "+S.cardBorder,borderRadius:6,padding:"6px 12px",cursor:"pointer"}}>Cancel</button>
                    <button onClick={function(){persistHistory({});setCompleted({});save("gym-completed",{});setWeights({});save("gym-weights",{});setConfirmingReset(false);}} style={{fontSize:12,fontWeight:600,color:"#fff",background:"rgba(239,68,68,0.8)",border:"none",borderRadius:6,padding:"6px 12px",cursor:"pointer"}}>Reset</button>
                  </div>
                ) : (
                  <button onClick={function(){setConfirmingReset(true);}} style={{marginTop:10,width:"100%",fontSize:12,color:"#f87171",background:"none",border:"none",padding:"8px",cursor:"pointer",opacity:0.7}}>Reset history</button>
                ))}
              </div>
            );
          })()}
        </Modal>
      )}

      {showWeekly && (
        <div style={{position:"fixed",inset:0,zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
          <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.88)"}}/>
          <style>{"@keyframes fall{0%{transform:translateY(-20px);opacity:1}100%{transform:translateY(110vh);opacity:0}}"}</style>
          {confetti.map(function(p){
            return <div key={p.id} style={{position:"absolute",left:p.x+"%",top:"-10px",width:p.shape==="circle"?p.size:p.size*0.6,height:p.shape==="circle"?p.size:p.size*1.4,borderRadius:p.shape==="circle"?"50%":"2px",background:p.color,animation:"fall "+p.duration+"s "+p.delay+"s ease-in infinite",opacity:0}}/>;
          })}
          <div style={{position:"relative",background:"linear-gradient(145deg,#1a1a2e,#16213e,#0f3460)",border:"1px solid rgba(167,139,250,0.4)",borderRadius:24,padding:"36px 28px",maxWidth:420,width:"100%",textAlign:"center",boxShadow:"0 0 60px rgba(167,139,250,0.25)"}}>
            <div style={{fontSize:52,marginBottom:16}}>{"\uD83C\uDF89"}</div>
            <div style={{fontSize:11,fontWeight:700,letterSpacing:"0.15em",textTransform:"uppercase",color:"#fbbf24",marginBottom:10}}>Weekly Goal Achieved</div>
            <div style={{fontSize:24,fontWeight:800,color:"#f0f0f5",lineHeight:1.2,marginBottom:12}}>Congratulations!</div>
            <div style={{fontSize:15,fontWeight:600,color:"#a78bfa",marginBottom:20,lineHeight:1.5,padding:"12px 16px",background:"rgba(167,139,250,0.1)",borderRadius:12,border:"1px solid rgba(167,139,250,0.2)"}}>You have successfully completed your exercise plan for this week. Keep up the good work!</div>
            <div style={{fontSize:13,color:"#9999aa",lineHeight:1.7,marginBottom:28,textAlign:"left"}}>{weeklyMsg}</div>
            <button onClick={function(){setShowWeekly(false);}} style={{width:"100%",padding:"14px",borderRadius:12,border:"none",background:"linear-gradient(135deg,#a78bfa,#7c3aed)",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer"}}>Let's go next week</button>
          </div>
        </div>
      )}

      <div style={{textAlign:"center",marginTop:32,paddingTop:16,borderTop:"1px solid "+S.cardBorder}}>
        <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.12em",color:S.muted,textTransform:"uppercase"}}>Copyright 2026 Created by Mark</div>
      </div>
    </div>
  );
}