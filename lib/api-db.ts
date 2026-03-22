import type { Character, Chat, Message, ApiKey, User, Profile } from './db';

export type { Character, Chat, Message, ApiKey, User, Profile };

async function apiCall(store: string, action: string, data?: any): Promise<any> {
  const res = await fetch('/api/db', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ store, action, data }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body && body.error) || `API error: ${res.status}`);
  }
  return res.json();
}

export async function batch(ops: { store: string; action: string; data?: any }[]): Promise<any[]> {
  const res = await fetch('/api/db', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ops }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body && body.error) || `API error: ${res.status}`);
  }
  return res.json();
}

// Characters
export const getCharacter = (id: string) => apiCall('characters', 'get', { id });
export const getPublicCharacters = () => apiCall('characters', 'getPublic');
export const getCharactersByCreator = (creatorId: string) => apiCall('characters', 'getByCreator', { creatorId });
export const addCharacter = (c: Character) => apiCall('characters', 'add', c);
export const putCharacter = (c: Character) => apiCall('characters', 'put', c);
export const deleteCharacter = (id: string) => apiCall('characters', 'delete', { id });

// Chats
export const getChat = (id: string) => apiCall('chats', 'get', { id });
export const getChatsByUser = (userId: string) => apiCall('chats', 'getByUser', { userId });
export const addChat = (c: Chat) => apiCall('chats', 'add', c);
export const putChat = (c: Chat) => apiCall('chats', 'put', c);
export const deleteChat = (id: string) => apiCall('chats', 'delete', { id });
export const createChatWithMessage = (chat: Chat, message: Message) => apiCall('chats', 'createWithMessage', { chat, message });
export const clearChatHistory = (chatId: string, firstMessage: Message, chat: Chat) => apiCall('chats', 'clearHistory', { chatId, firstMessage, chat });

// Messages
export const getMessagesByChat = (chatId: string) => apiCall('messages', 'getByChat', { chatId });
export const addMessage = (m: Message) => apiCall('messages', 'add', m);
export const putMessage = (m: Message) => apiCall('messages', 'put', m);
export const deleteMessage = (id: string) => apiCall('messages', 'delete', { id });

// API Keys
export const getApiKeysByUser = (userId: string) => apiCall('apiKeys', 'getByUser', { userId });
export const addApiKey = (k: ApiKey) => apiCall('apiKeys', 'add', k);
export const deleteApiKey = (id: string) => apiCall('apiKeys', 'delete', { id });

// Users
export const getUserById = (id: string) => apiCall('users', 'getById', { id });
export const getUserByUsername = (username: string) => apiCall('users', 'getByUsername', { username });
export const addUser = (u: User) => apiCall('users', 'add', u);

// Profiles
export const getProfile = (id: string) => apiCall('profiles', 'get', { id });
export const getProfilesByUser = (userId: string) => apiCall('profiles', 'getByUser', { userId });
export const getDefaultProfile = (userId: string) => apiCall('profiles', 'getDefault', { userId });
export const addProfile = (p: Profile) => apiCall('profiles', 'add', p);
export const putProfile = (p: Profile) => apiCall('profiles', 'put', p);
export const deleteProfile = (id: string) => apiCall('profiles', 'delete', { id });
export const setDefaultProfile = (id: string, userId: string) => apiCall('profiles', 'setDefault', { id, userId });

// Legacy compatibility (for existing code that uses getDB())
interface MockTransaction {
  objectStore: (name: string) => any;
  store: any;
  done: Promise<void>;
}

function storeProxy(storeName: string) {
  return {
    add: (data: any) => apiCall(storeName, 'add', data),
    put: (data: any) => apiCall(storeName, 'put', data),
    delete: (id: string) => apiCall(storeName, 'delete', { id }),
    get: (id: string) => apiCall(storeName, 'get', { id }),
    getAll: (value?: any) => {
      if (storeName === 'characters') return apiCall(storeName, 'getPublic');
      return Promise.resolve([]);
    },
    index: (indexName: string) => ({
      getAll: (value: any) => {
        if (storeName === 'characters' && indexName === 'by-public') return apiCall(storeName, 'getPublic');
        if (storeName === 'characters' && indexName === 'by-creator') return apiCall(storeName, 'getByCreator', { creatorId: value });
        if (storeName === 'chats' && indexName === 'by-user') return apiCall(storeName, 'getByUser', { userId: value });
        if (storeName === 'messages' && indexName === 'by-chat') return apiCall(storeName, 'getByChat', { chatId: value });
        if (storeName === 'apiKeys' && indexName === 'by-user') return apiCall(storeName, 'getByUser', { userId: value });
        if (storeName === 'users' && indexName === 'by-username') return apiCall(storeName, 'getByUsername', { username: value });
        return Promise.resolve([]);
      },
      getAllKeys: async (value: any) => {
        const items = await storeProxy(storeName).index(indexName).getAll(value);
        return items.map((item: any) => item.id);
      },
      get: async (value: any) => {
        if (storeName === 'users' && indexName === 'by-username') return apiCall(storeName, 'getByUsername', { username: value });
        const items = await storeProxy(storeName).index(indexName).getAll(value);
        return items[0] ?? null;
      },
    }),
  };
}

export async function getDB() {
  if (typeof window === 'undefined') return null;
  return {
    get: (store: string, id: string) => apiCall(store, 'get', { id }),
    put: (store: string, data: any) => apiCall(store, 'put', data),
    getAllFromIndex: (store: string, index: string, value: any) => storeProxy(store).index(index).getAll(value),
    transaction: (storeNames: string | string[], _mode: string): MockTransaction => {
      const stores = Array.isArray(storeNames) ? storeNames : [storeNames];
      const proxies: Record<string, any> = {};
      for (const s of stores) proxies[s] = storeProxy(s);
      return {
        objectStore: (name: string) => proxies[name] || storeProxy(name),
        store: proxies[stores[0]],
        done: Promise.resolve(),
      };
    },
  };
}
