import { NextRequest, NextResponse } from 'next/server';
import {
  getDB,
  getCharacterById,
  getPublicCharacters,
  getCharactersByCreator,
  createCharacter,
  updateCharacter,
  deleteCharacter,
  getChatById,
  getChatsByUser,
  createChat,
  updateChat,
  deleteChat,
  getMessagesByChat,
  createMessage,
  updateMessage,
  deleteMessage,
  deleteMessagesByChat,
  getApiKeysByUser,
  createApiKey,
  deleteApiKey,
  getUserById,
  getUserByUsername,
  getUserByEmail,
  createUser,
  createChatWithMessage,
  clearChatHistory,
  getProfileById,
  getProfilesByUser,
  getDefaultProfile,
  createProfile,
  updateProfile,
  deleteProfile,
  setDefaultProfile,
} from '@/lib/db';

function executeOp(store: string, action: string, data: any): any {
  if (store === 'characters') {
    if (action === 'get') return getCharacterById(data.id) ?? null;
    if (action === 'getPublic') return getPublicCharacters();
    if (action === 'getByCreator') return getCharactersByCreator(data.creatorId);
    if (action === 'add') { createCharacter(data); return { ok: true }; }
    if (action === 'put') { updateCharacter(data); return { ok: true }; }
    if (action === 'delete') { deleteCharacter(data.id); return { ok: true }; }
  }
  if (store === 'chats') {
    if (action === 'get') return getChatById(data.id) ?? null;
    if (action === 'getByUser') return getChatsByUser(data.userId);
    if (action === 'add') { createChat(data); return { ok: true }; }
    if (action === 'put') { updateChat(data); return { ok: true }; }
    if (action === 'delete') { deleteChat(data.id); return { ok: true }; }
    if (action === 'createWithMessage') { createChatWithMessage(data.chat, data.message); return { ok: true }; }
    if (action === 'clearHistory') { clearChatHistory(data.chatId, data.firstMessage, data.chat); return { ok: true }; }
  }
  if (store === 'messages') {
    if (action === 'getByChat') return getMessagesByChat(data.chatId);
    if (action === 'add') { createMessage(data); return { ok: true }; }
    if (action === 'put') { updateMessage(data); return { ok: true }; }
    if (action === 'delete') { deleteMessage(data.id); return { ok: true }; }
    if (action === 'deleteByChat') { deleteMessagesByChat(data.chatId); return { ok: true }; }
  }
  if (store === 'apiKeys') {
    if (action === 'getByUser') return getApiKeysByUser(data.userId);
    if (action === 'add') { createApiKey(data); return { ok: true }; }
    if (action === 'delete') { deleteApiKey(data.id); return { ok: true }; }
  }
  if (store === 'users') {
    if (action === 'getById') return getUserById(data.id) ?? null;
    if (action === 'getByUsername') return getUserByUsername(data.username) ?? null;
    if (action === 'getByEmail') return getUserByEmail(data.email) ?? null;
    if (action === 'add') { createUser(data); return { ok: true }; }
  }
  if (store === 'profiles') {
    if (action === 'get') return getProfileById(data.id) ?? null;
    if (action === 'getByUser') return getProfilesByUser(data.userId);
    if (action === 'getDefault') return getDefaultProfile(data.userId) ?? null;
    if (action === 'add') { createProfile(data); return { ok: true }; }
    if (action === 'put') { updateProfile(data); return { ok: true }; }
    if (action === 'delete') { deleteProfile(data.id); return { ok: true }; }
    if (action === 'setDefault') { setDefaultProfile(data.id, data.userId); return { ok: true }; }
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  try {
    await getDB();
    const body = await req.json();

    // Batch mode: { ops: [{ store, action, data }, ...] }
    if (body.ops) {
      const results = body.ops.map((op: any) => {
        return executeOp(op.store, op.action, op.data);
      });
      return NextResponse.json(results);
    }

    // Single operation mode
    const { store, action, data } = body;
    try {
      const result = executeOp(store, action, data);
      if (result === undefined) {
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
      }
      return NextResponse.json(result ?? null);
    } catch (opErr: any) {
      console.error('DB operation error:', { store, action, error: opErr?.message, stack: opErr?.stack });
      return NextResponse.json({ error: opErr?.message || 'Operation failed' }, { status: 500 });
    }
  } catch (err: any) {
    console.error('DB API error:', err?.message || err);
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 });
  }
}
