import path from 'path';
import fs from 'fs';

export interface User {
  id: string;
  username: string;
  email?: string;
  image?: string;
  passwordHash?: string;
  createdAt: number;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  personality: string;
  scenario: string;
  firstMessage: string;
  avatar: string;
  isPublic: number;
  creatorId: string;
  createdAt: number;
  hidePersonality?: number;
  hideScenario?: number;
  tags?: string;
}

export interface Chat {
  id: string;
  characterId: string;
  userId: string;
  createdAt: number;
  updatedAt: number;
  currentMessageId?: string;
}

export interface Profile {
  id: string;
  userId: string;
  name: string;
  gender: string;
  description: string;
  avatar: string;
  isDefault: number;
  createdAt: number;
}

export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'model' | 'system';
  content: string;
  createdAt: number;
  parentId?: string;
}

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  userId: string;
  createdAt: number;
}

// Lazy-load better-sqlite3 to avoid worker issues
function getSqlite() {
  const Database = require('better-sqlite3');
  return Database;
}

let db: any = null;

function getDbPath(): string {
  const dbPath = process.env.DATABASE_URL || './data/app.db';
  return path.resolve(process.cwd(), dbPath);
}

function initDb() {
  if (db) return db;

  const Database = getSqlite();
  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE,
      email TEXT,
      image TEXT,
      passwordHash TEXT,
      createdAt INTEGER NOT NULL
    );
      CREATE TABLE IF NOT EXISTS characters (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        personality TEXT DEFAULT '',
        scenario TEXT DEFAULT '',
        firstMessage TEXT DEFAULT '',
        avatar TEXT DEFAULT '',
        isPublic INTEGER DEFAULT 0,
        creatorId TEXT NOT NULL,
        createdAt INTEGER NOT NULL,
        hidePersonality INTEGER DEFAULT 0,
        hideScenario INTEGER DEFAULT 0,
        tags TEXT DEFAULT ''
      );
    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      characterId TEXT NOT NULL,
      userId TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      currentMessageId TEXT
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chatId TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      parentId TEXT
    );
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      gender TEXT DEFAULT '',
      description TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      isDefault INTEGER DEFAULT 0,
      createdAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS apiKeys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key TEXT NOT NULL,
      userId TEXT NOT NULL,
      createdAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_characters_creator ON characters(creatorId);
    CREATE INDEX IF NOT EXISTS idx_characters_public ON characters(isPublic);
    CREATE INDEX IF NOT EXISTS idx_chats_user ON chats(userId);
    CREATE INDEX IF NOT EXISTS idx_chats_character ON chats(characterId);
    CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chatId);
    CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parentId);
    CREATE INDEX IF NOT EXISTS idx_apikeys_user ON apiKeys(userId);
  `);

  seedSystemCharacters();
  return db;
}

function seedSystemCharacters() {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM characters').get().cnt;
  if (count > 0) return;

  const chars = [
    {
      id: 'sys-1', name: 'Алиса (AI Ассистент)',
      description: 'Дружелюбный и умный ИИ-ассистент, готовый помочь с любой задачей.',
      personality: 'Вежливая, умная, эмпатичная, всегда старается быть полезной.',
      scenario: 'Пользователь только что включил свой новый смарт-терминал.',
      firstMessage: 'Привет! Я Алиса, твой персональный ИИ-ассистент. Чем могу помочь сегодня?',
      avatar: 'https://placehold.co/400x400/0a0a2e/93c5fd?text=A', isPublic: 1, creatorId: 'system', createdAt: Date.now(),
      tags: 'assistant, helpful, friendly'
    },
    {
      id: 'sys-2', name: 'Ведьмак Геральт',
      description: 'Мрачный охотник на монстров из Ривии.',
      personality: 'Немногословный, циничный, но с кодексом чести. Не любит порталы.',
      scenario: 'Вы встретили Геральта в грязной таверне Новиграда.',
      firstMessage: '*Пьет эль из деревянной кружки, не поднимая глаз* Если ты пришел за контрактом на утопцев, то плата вперед. Если просто поболтать — проваливай.',
      avatar: 'https://placehold.co/400x400/1a1a2e/fca5a5?text=G', isPublic: 1, creatorId: 'system', createdAt: Date.now(),
      tags: 'fantasy, witcher, male'
    },
    {
      id: 'sys-3', name: 'Кибер-Хакер Нейро',
      description: 'Элитный нетраннер из Найт-Сити.',
      personality: 'Дерзкий, параноидальный, говорит с использованием сленга хакеров.',
      scenario: 'Вы подключились к зашифрованному каналу связи.',
      firstMessage: 'Ого, кто-то смог обойти мой первый фаервол. Неплохо для новичка. Что тебе нужно в моей сети, чумба?',
      avatar: 'https://placehold.co/400x400/0f172a/67e8f9?text=N', isPublic: 1, creatorId: 'system', createdAt: Date.now(),
      tags: 'cyberpunk, hacker, male'
    },
  ];

  const stmt = db.prepare(`INSERT OR IGNORE INTO characters (id, name, description, personality, scenario, firstMessage, avatar, isPublic, creatorId, createdAt, hidePersonality, hideScenario, tags) VALUES (@id, @name, @description, @personality, @scenario, @firstMessage, @avatar, @isPublic, @creatorId, @createdAt, 0, 0, @tags)`);
  for (const c of chars) { stmt.run(c); }
}

// Initialize on first call
function ensureDb() {
  if (!db) initDb();
  return db;
}

// --- CRUD ---

export function getUserById(id: string): User | undefined {
  return ensureDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function getUserByEmail(email: string): User | undefined {
  return ensureDb().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function getUserByUsername(username: string): User | undefined {
  return ensureDb().prepare('SELECT * FROM users WHERE username = ?').get(username);
}

export function createUser(user: User): void {
  ensureDb().prepare(`INSERT INTO users (id, username, email, image, passwordHash, createdAt) VALUES (@id, @username, @email, @image, @passwordHash, @createdAt)`).run({ ...user, email: user.email ?? null, image: user.image ?? null, passwordHash: user.passwordHash ?? null });
}

export function upsertGoogleUser(user: { id: string; email: string; name: string; image: string }): User {
  const d = ensureDb();
  const existing = d.prepare('SELECT * FROM users WHERE email = ?').get(user.email) as User | undefined;
  if (existing) {
    d.prepare('UPDATE users SET username = ?, email = ?, image = ? WHERE id = ?').run(user.name, user.email, user.image, existing.id);
    return { ...existing, username: user.name, email: user.email, image: user.image };
  }
  const newUser: User = { id: user.id, username: user.name, email: user.email, image: user.image, createdAt: Date.now() };
  d.prepare(`INSERT INTO users (id, username, email, image, createdAt) VALUES (@id, @username, @email, @image, @createdAt)`).run(newUser);
  return newUser;
}

export function getCharacterById(id: string): Character | undefined {
  return ensureDb().prepare('SELECT * FROM characters WHERE id = ?').get(id);
}

export function getPublicCharacters(): Character[] {
  return ensureDb().prepare('SELECT * FROM characters WHERE isPublic = 1 ORDER BY createdAt DESC').all();
}

export function getCharactersByCreator(creatorId: string): Character[] {
  return ensureDb().prepare('SELECT * FROM characters WHERE creatorId = ? ORDER BY createdAt DESC').all(creatorId);
}

export function createCharacter(char: Character): void {
  ensureDb().prepare(`INSERT INTO characters (id, name, description, personality, scenario, firstMessage, avatar, isPublic, creatorId, createdAt, hidePersonality, hideScenario, tags) VALUES (@id, @name, @description, @personality, @scenario, @firstMessage, @avatar, @isPublic, @creatorId, @createdAt, @hidePersonality, @hideScenario, @tags)`).run({ ...char, hidePersonality: char.hidePersonality ?? 0, hideScenario: char.hideScenario ?? 0, tags: char.tags ?? '' });
}

export function updateCharacter(char: Character): void {
  ensureDb().prepare(`UPDATE characters SET name=@name, description=@description, personality=@personality, scenario=@scenario, firstMessage=@firstMessage, avatar=@avatar, isPublic=@isPublic, hidePersonality=@hidePersonality, hideScenario=@hideScenario, tags=@tags WHERE id=@id`).run({ ...char, hidePersonality: char.hidePersonality ?? 0, hideScenario: char.hideScenario ?? 0, tags: char.tags ?? '' });
}

export function deleteCharacter(id: string): void {
  ensureDb().prepare('DELETE FROM characters WHERE id = ?').run(id);
}

export function getChatById(id: string): Chat | undefined {
  return ensureDb().prepare('SELECT * FROM chats WHERE id = ?').get(id);
}

export function getChatsByUser(userId: string): Chat[] {
  return ensureDb().prepare('SELECT * FROM chats WHERE userId = ? ORDER BY updatedAt DESC').all(userId);
}

export function createChat(chat: Chat): void {
  ensureDb().prepare(`INSERT INTO chats (id, characterId, userId, createdAt, updatedAt, currentMessageId) VALUES (@id, @characterId, @userId, @createdAt, @updatedAt, @currentMessageId)`).run({ ...chat, currentMessageId: chat.currentMessageId ?? null });
}

export function updateChat(chat: Chat): void {
  ensureDb().prepare(`UPDATE chats SET characterId=@characterId, userId=@userId, updatedAt=@updatedAt, currentMessageId=@currentMessageId WHERE id=@id`).run({ ...chat, currentMessageId: chat.currentMessageId ?? null });
}

export function deleteChat(id: string): void {
  const d = ensureDb();
  d.prepare('DELETE FROM messages WHERE chatId = ?').run(id);
  d.prepare('DELETE FROM chats WHERE id = ?').run(id);
}

export function getMessagesByChat(chatId: string): Message[] {
  return ensureDb().prepare('SELECT * FROM messages WHERE chatId = ? ORDER BY createdAt ASC').all(chatId);
}

export function createMessage(msg: Message): void {
  ensureDb().prepare(`INSERT INTO messages (id, chatId, role, content, createdAt, parentId) VALUES (@id, @chatId, @role, @content, @createdAt, @parentId)`).run({ ...msg, parentId: msg.parentId ?? null });
}

export function updateMessage(msg: Message): void {
  ensureDb().prepare(`UPDATE messages SET content=@content, parentId=@parentId WHERE id=@id`).run({ ...msg, parentId: msg.parentId ?? null });
}

export function deleteMessage(id: string): void {
  ensureDb().prepare('DELETE FROM messages WHERE id = ?').run(id);
}

export function deleteMessagesByChat(chatId: string): void {
  ensureDb().prepare('DELETE FROM messages WHERE chatId = ?').run(chatId);
}

export function getApiKeysByUser(userId: string): ApiKey[] {
  return ensureDb().prepare('SELECT * FROM apiKeys WHERE userId = ? ORDER BY createdAt DESC').all(userId);
}

export function createApiKey(key: ApiKey): void {
  ensureDb().prepare(`INSERT INTO apiKeys (id, name, key, userId, createdAt) VALUES (@id, @name, @key, @userId, @createdAt)`).run(key);
}

export function deleteApiKey(id: string): void {
  ensureDb().prepare('DELETE FROM apiKeys WHERE id = ?').run(id);
}

// Profiles
export function getProfileById(id: string): Profile | undefined {
  return ensureDb().prepare('SELECT * FROM profiles WHERE id = ?').get(id);
}

export function getProfilesByUser(userId: string): Profile[] {
  return ensureDb().prepare('SELECT * FROM profiles WHERE userId = ? ORDER BY createdAt DESC').all(userId);
}

export function getDefaultProfile(userId: string): Profile | undefined {
  return ensureDb().prepare('SELECT * FROM profiles WHERE userId = ? AND isDefault = 1').get(userId);
}

export function createProfile(profile: Profile): void {
  ensureDb().prepare(`INSERT INTO profiles (id, userId, name, gender, description, avatar, isDefault, createdAt) VALUES (@id, @userId, @name, @gender, @description, @avatar, @isDefault, @createdAt)`).run(profile);
}

export function updateProfile(profile: Profile): void {
  ensureDb().prepare(`UPDATE profiles SET name=@name, gender=@gender, description=@description, avatar=@avatar, isDefault=@isDefault WHERE id=@id`).run(profile);
}

export function deleteProfile(id: string): void {
  ensureDb().prepare('DELETE FROM profiles WHERE id = ?').run(id);
}

export function setDefaultProfile(id: string, userId: string): void {
  const d = ensureDb();
  d.prepare('UPDATE profiles SET isDefault = 0 WHERE userId = ?').run(userId);
  d.prepare('UPDATE profiles SET isDefault = 1 WHERE id = ?').run(id);
}

export function createChatWithMessage(chat: Chat, msg: Message): void {
  const d = ensureDb();
  const tx = d.transaction(() => { createChat(chat); createMessage(msg); });
  tx();
}

export function clearChatHistory(chatId: string, firstMsg: Message, chat: Chat): void {
  const d = ensureDb();
  const tx = d.transaction(() => { deleteMessagesByChat(chatId); createMessage(firstMsg); updateChat(chat); });
  tx();
}

export async function getDB() {
  return ensureDb();
}
