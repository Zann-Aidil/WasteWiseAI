/**
 * WasteWise AI – Database Layer
 * - Native (Android/iOS): expo-sqlite
 * - Web: AsyncStorage-based fallback
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateAvatar(name) {
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function hashPassword(password) {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const chr = password.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return `whash_${Math.abs(hash).toString(16)}`;
}

// ─── AsyncStorage Keys (Web fallback) ─────────────────────────────────────────
const KEYS = { USERS: '@wastewise_users' };

async function getUsers() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.USERS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function saveUsers(users) {
  await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(users));
}

// ─── SQLite (Native only) ─────────────────────────────────────────────────────
let _db = null;

async function getDB() {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('wastewise.db');
  await _db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT    NOT NULL,
      email        TEXT    NOT NULL UNIQUE,
      phone        TEXT    DEFAULT '',
      password     TEXT    NOT NULL,
      avatar       TEXT    DEFAULT '',
      level        INTEGER DEFAULT 1,
      level_name   TEXT    DEFAULT 'Eco Starter',
      xp           INTEGER DEFAULT 0,
      xp_max       INTEGER DEFAULT 500,
      green_points INTEGER DEFAULT 0,
      kelurahan    TEXT    DEFAULT '',
      rt           TEXT    DEFAULT '',
      created_at   TEXT    DEFAULT (datetime('now','localtime')),
      last_login   TEXT    DEFAULT ''
    );
  `);
  return _db;
}

// ─── Init ─────────────────────────────────────────────────────────────────────
export async function initDatabase() {
  if (Platform.OS !== 'web') {
    await getDB();
  }
}

// ─── Register ─────────────────────────────────────────────────────────────────
export async function registerUser({ name, email, phone, password, kelurahan, rt }) {
  const hashedPw = hashPassword(password);
  const avatar   = generateAvatar(name);
  const emailKey = email.toLowerCase().trim();

  // ── Web fallback ───────────────────────────────────────────────────────────
  if (Platform.OS === 'web') {
    const users = await getUsers();
    if (users.find(u => u.email === emailKey)) {
      return { success: false, error: 'Email sudah terdaftar. Silakan login.' };
    }
    const newUser = {
      id: Date.now(),
      name: name.trim(), email: emailKey,
      phone: phone?.trim() || '', password: hashedPw, avatar,
      level: 1, level_name: 'Eco Starter', xp: 0, xp_max: 500,
      green_points: 0, kelurahan: kelurahan || '', rt: rt || '',
      created_at: new Date().toISOString(), last_login: '',
    };
    users.push(newUser);
    await saveUsers(users);
    const { password: _pw, ...safeUser } = newUser;
    return { success: true, user: safeUser };
  }

  // ── Native: SQLite ─────────────────────────────────────────────────────────
  try {
    const db = await getDB();
    const existing = await db.getFirstAsync(
      'SELECT id FROM users WHERE email = ?', [emailKey]
    );
    if (existing) {
      return { success: false, error: 'Email sudah terdaftar. Silakan login.' };
    }
    const result = await db.runAsync(
      `INSERT INTO users (name, email, phone, password, avatar, kelurahan, rt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), emailKey, phone?.trim() || '', hashedPw, avatar, kelurahan || '', rt || '']
    );
    const newUser = await db.getFirstAsync(
      `SELECT id, name, email, phone, avatar, level, level_name, xp, xp_max,
              green_points, kelurahan, rt, created_at FROM users WHERE id = ?`,
      [result.lastInsertRowId]
    );
    return { success: true, user: newUser };
  } catch (err) {
    console.error('[DB] registerUser error:', err);
    return { success: false, error: 'Terjadi kesalahan. Coba lagi.' };
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────
export async function loginUser({ email, password }) {
  const hashedPw = hashPassword(password);
  const emailKey = email.toLowerCase().trim();

  // ── Web fallback ───────────────────────────────────────────────────────────
  if (Platform.OS === 'web') {
    const users = await getUsers();
    const found = users.find(u => u.email === emailKey && u.password === hashedPw);
    if (!found) return { success: false, error: 'Email atau password salah.' };
    const { password: _pw, ...safeUser } = found;
    return { success: true, user: safeUser };
  }

  // ── Native: SQLite ─────────────────────────────────────────────────────────
  try {
    const db = await getDB();
    const user = await db.getFirstAsync(
      `SELECT id, name, email, phone, avatar, level, level_name, xp, xp_max,
              green_points, kelurahan, rt, created_at
       FROM users WHERE email = ? AND password = ?`,
      [emailKey, hashedPw]
    );
    if (!user) return { success: false, error: 'Email atau password salah.' };
    await db.runAsync(
      `UPDATE users SET last_login = datetime('now','localtime') WHERE id = ?`,
      [user.id]
    );
    return { success: true, user };
  } catch (err) {
    console.error('[DB] loginUser error:', err);
    return { success: false, error: 'Terjadi kesalahan. Coba lagi.' };
  }
}

// ─── Get User by ID ───────────────────────────────────────────────────────────
export async function getUserById(id) {
  if (Platform.OS === 'web') {
    const users = await getUsers();
    const found = users.find(u => u.id === id);
    if (!found) return null;
    const { password: _pw, ...safeUser } = found;
    return safeUser;
  }
  try {
    const db = await getDB();
    return db.getFirstAsync(
      `SELECT id, name, email, phone, avatar, level, level_name, xp, xp_max,
              green_points, kelurahan, rt, created_at, last_login
       FROM users WHERE id = ?`,
      [id]
    );
  } catch { return null; }
}

// ─── Add XP ───────────────────────────────────────────────────────────────────
export async function addXP(userId, xpGain) {
  const user = await getUserById(userId);
  if (!user) return;

  const newXP = user.xp + xpGain;
  const levelTable = [
    { min: 0,    name: 'Eco Starter',  xpMax: 500 },
    { min: 500,  name: 'Eco Mover',    xpMax: 1200 },
    { min: 1200, name: 'Eco Hero',     xpMax: 3000 },
    { min: 3000, name: 'Eco Champion', xpMax: 6000 },
    { min: 6000, name: 'Eco Legend',   xpMax: 99999 },
  ];
  let level = 1, levelName = 'Eco Starter', xpMax = 500;
  for (let i = levelTable.length - 1; i >= 0; i--) {
    if (newXP >= levelTable[i].min) {
      level = i + 1; levelName = levelTable[i].name; xpMax = levelTable[i].xpMax;
      break;
    }
  }

  if (Platform.OS === 'web') {
    const users = await getUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx >= 0) {
      users[idx] = { ...users[idx], xp: newXP, level, level_name: levelName, xp_max: xpMax };
      await saveUsers(users);
    }
    return;
  }
  try {
    const db = await getDB();
    await db.runAsync(
      'UPDATE users SET xp=?, level=?, level_name=?, xp_max=? WHERE id=?',
      [newXP, level, levelName, xpMax, userId]
    );
  } catch (err) { console.error('[DB] addXP error:', err); }
}

// ─── Session (AsyncStorage — semua platform) ──────────────────────────────────
const SESSION_KEY = '@wastewise_session';

export async function saveSession(user) {
  try {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ userId: user.id, savedAt: Date.now() })
    );
  } catch (err) {
    console.error('[Session] saveSession error:', err);
  }
}

export async function loadSession() {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { userId } = JSON.parse(raw);
    return getUserById(userId);
  } catch { return null; }
}

export async function clearSession() {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
}
