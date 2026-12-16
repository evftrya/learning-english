import { getSetting, setSetting } from '../storage/repository.js';
const ADMIN_PASSWORD = 'Admin29';
export async function verifyPassword(pw) {
  return pw === ADMIN_PASSWORD;
}
export async function isAdmin() {
  return (await getSetting('admin_enabled')) === true;
}
export async function setAdmin(bool) {
  await setSetting('admin_enabled', bool);
}
export async function isUnlockAll() {
  return (await getSetting('admin_unlock_all')) === true;
}
export async function setUnlockAll(bool) {
  await setSetting('admin_unlock_all', bool);
}