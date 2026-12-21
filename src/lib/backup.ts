// Export/import progress as a JSON file, and import question files.

import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { exportProgress, importProgress, upsertQuestions } from './db';
import { parseQuestionFile } from './questionImport';

/** Writes a backup file and opens the share sheet (save to Files, AirDrop, email...). */
export async function shareBackup(db: SQLiteDatabase): Promise<void> {
  const data = await exportProgress(db);
  const file = new File(Paths.cache, `uplink-backup-${new Date().toISOString().slice(0, 10)}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(data));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Uplink backup', UTI: 'public.json' });
}

async function pickJsonText(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled) return null;
  return new File(res.assets[0].uri).text();
}

/** Returns false if the user cancelled. Throws with a readable message on bad files. */
export async function restoreBackup(db: SQLiteDatabase): Promise<boolean> {
  const text = await pickJsonText();
  if (text === null) return false;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  await importProgress(db, data);
  return true;
}

/** Imports a questions JSON file. Returns counts, or null if cancelled. */
export async function importQuestionFile(db: SQLiteDatabase): Promise<{ added: number; errors: string[] } | null> {
  const text = await pickJsonText();
  if (text === null) return null;
  const { questions, errors } = parseQuestionFile(text);
  if (questions.length) await upsertQuestions(db, questions);
  return { added: questions.length, errors };
}
