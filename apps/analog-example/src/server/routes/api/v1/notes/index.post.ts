import { createError, defineEventHandler, readBody } from 'h3';
import { addNote } from '../../../../notes';

export default defineEventHandler(async (event) => {
  const body = await readBody<{ note?: unknown }>(event);
  if (typeof body?.note !== 'string' || !body.note.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'note must be a non-empty string' });
  }
  addNote(body.note);
  return { ok: true };
});
