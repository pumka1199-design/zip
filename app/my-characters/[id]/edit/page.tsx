'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDB, Character } from '@/lib/api-db';
import { CharacterForm } from '@/components/character-form';
import { useAuthStore } from '@/lib/store';

export default function EditCharacterPage() {
  const { id } = useParams();
  const [character, setCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    async function loadCharacter() {
      if (!id || typeof id !== 'string') return;
      const db = await getDB();
      if (!db) return;
      
      const tx = db.transaction('characters', 'readonly');
      const char = await tx.store.get(id);
      
      if (!char) {
        setLoading(false);
        return;
      }
      if (char.creatorId !== user?.id) {
        router.push('/my-characters');
        return;
      }
      setCharacter(char);
      setLoading(false);
    }
    
    if (user) {
      loadCharacter();
    }
  }, [id, user, router]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[50vh] text-zinc-500">Loading...</div>;
  }

  if (!character) {
    return <div className="text-center py-20 text-zinc-500">Character not found.</div>;
  }

  return <CharacterForm initialData={character} isEditing />;
}
