// DRAFT, switched off. What the Settings screen reads and saves, as the signed-in parent (docs/drafts/settings/).
import { db } from './data.js';
import { AREAS_ON } from './config.js';

async function rpc(name, args) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw error;
  return data;
}
export const areas = AREAS_ON;   // is renaming and joining switched on?
export const loadSettings = () => rpc('settings_mine');
export const saveSettings = (patch) => rpc('settings_save', { p: patch });
export async function loadAllAreas() {   // joined ones too, so a joining can be taken back
  const { data, error } = await db.from('areas').select('id, name, sort_order, parent_area_id, merged_into').order('sort_order');
  if (error) throw error;
  return data;
}
export const renameArea = (id, name) => rpc('area_rename', { p_id: id, p_name: name });
export const joinArea = (from, into) => rpc('area_merge', { p_from: from, p_into: into });
export const unjoinArea = (id) => rpc('area_unmerge', { p_id: id });
