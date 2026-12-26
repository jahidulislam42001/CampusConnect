import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('the demo and the server offer the pages the same methods', () => {
  const box = vm.createContext({ setTimeout, URLSearchParams, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
  box.window = box;
  for (const f of ['core/utils', 'data/constants', 'data/students', 'data/projects', 'data/activity', 'services/store', 'services/api', 'services/server-api']) {
    vm.runInContext(fs.readFileSync(new URL('../public/js/' + f + '.js', import.meta.url), 'utf8'), box);
  }
  const groups = (api) => Object.keys(api).filter((k) => typeof api[k] === 'object').sort();
  const { demoApi, serverApi } = box.CC;
  assert.deepEqual(groups(demoApi), groups(serverApi));
  const ONE_SIDED = ['auth.touch', 'auth.ADMIN_EMAIL', 'messages.simulateReply', 'messages.readMarks', 'auth.resetPassword', 'auth.confirmEmail', 'auth.confirmAdminCode', 'auth.adminRequest', 'auth.adminStatus', 'auth.decideAdmin', 'auth.sendConfirmation', 'messages.listen'];
  for (const g of groups(demoApi)) {
    const names = (api) => Object.keys(api[g]).map((k) => g + '.' + k).filter((k) => !ONE_SIDED.includes(k)).sort();
    assert.deepEqual(names(demoApi), names(serverApi));
  }
});
