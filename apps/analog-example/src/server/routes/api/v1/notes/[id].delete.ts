import { defineEventHandler, getRouterParam } from 'h3';
import { removeNote } from '../../../../notes';

export default defineEventHandler((event) => {
  removeNote(Number(getRouterParam(event, 'id')));
  return { ok: true };
});
