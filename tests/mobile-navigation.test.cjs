const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
function createApp() {
  const mount = { innerHTML: '' };
  const document = {
    getElementById: () => mount,
    addEventListener() {},
    querySelectorAll: () => [],
    documentElement: { dataset: {} }
  };
  const window = { DISHES: [], addEventListener() {}, scrollTo() {} };
  const location = { pathname: '/' };
  const context = vm.createContext({
    window, document, location, history: {}, console, Date, setTimeout, clearTimeout,
    localStorage: { getItem: () => null, setItem() {} }
  });
  const run = source => vm.runInContext(source, context);
  run(fs.readFileSync(path.join(root, 'dishes.js'), 'utf8'));
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  run(app.split('/* ---------- Init ---------- */')[0]);
  run("users.tester={username:'tester',xp:0,coins:20,streak:1,completed:[]};" +
      "currentUser='tester';screen='app';loadApprovedRecipes=()=>{};" +
      "loadLeaderboard=()=>{};loadChallengeData=()=>{};");
  return { run, mount, location };
}

test('each view highlights one of the five primary tabs', () => {
  const { run, mount } = createApp();
  const expected = {
    home: 'Home', browse: 'Browse', schedule: 'Browse', path: 'Path',
    leaderboard: 'Leaderboard', challenges: 'Leaderboard', shop: 'Shop'
  };
  for (const [view, tab] of Object.entries(expected)) {
    run(`switchAppView('${view}')`);
    assert.equal((mount.innerHTML.match(/class="primary-tab(?: active)?"/g) || []).length, 5);
    assert.equal((mount.innerHTML.match(/class="primary-tab active"/g) || []).length, 1);
    assert.match(mount.innerHTML, new RegExp(`class="primary-tab active"[\\s\\S]*?<span>${tab}</span></button>`));
    if (view === 'browse' || view === 'schedule') assert.match(mount.innerHTML, /browse-subnav/);
  }
});

test('nested routes and legacy routes resolve to the same views', () => {
  const { run, location } = createApp();
  for (const [url, view, canonical] of [
    ['/browse/schedule', 'schedule', '/browse/schedule'],
    ['/schedule', 'schedule', '/browse/schedule'],
    ['/leaderboard/challenges', 'challenges', '/leaderboard/challenges'],
    ['/challenges', 'challenges', '/leaderboard/challenges'],
    ['/browse/upload', 'upload', '/browse/upload'],
    ['/leaderboard/groups', 'groups', '/leaderboard/groups']
  ]) {
    location.pathname = url;
    assert.equal(run('snapshotFromLocation().appView'), view);
    assert.equal(run(`routeForSnapshot({screen:'app',appView:'${view}'})`), canonical);
  }
});

test('schedule can select multiple days and open recipe selection', () => {
  const { run, mount } = createApp();
  run("switchAppView('schedule');toggleScheduleDay('2026-12-30');toggleScheduleDay('2026-12-31');");
  assert.equal(run('selectedScheduleDays.size'), 2);
  run('browseForSchedule()');
  assert.match(mount.innerHTML, /openScheduleRecipePicker/);
  run("openScheduleRecipePicker(String(DISHES[0].id))");
  assert.equal(run('schedulePickerDays.size'), 2);
  assert.match(mount.innerHTML, /schedule-picker-modal/);
});
