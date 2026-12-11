import { defineEventHandler } from 'h3';
import { notes } from '../../../../notes';

export default defineEventHandler(() => notes);
