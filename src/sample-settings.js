// Made-up settings for ?sample. Answers as data-settings.js does; nothing is saved anywhere.
import { SAMPLE_AREAS } from './sample.js';

export function sampleSettings() {
  let mine = { list_times: ['07:15', '13:00', '17:45'], watched: false, minutes: [75, 45, 75, 45, 30, 120, 0], quiet: { from: '20:15', until: '06:15' }, other_quiet: { name: 'Parent Two', from: '22:00', until: '06:30' },
    house: { nothing_from: '22:30', nothing_until: '04:30', no_sound_until: '06:00', phone_until: '07:30' },   // made up, not the real ones
    sources: [{ key: 'email', on: true }] };
  const areas = SAMPLE_AREAS.map((a) => ({ merged_into: null, ...a }));
  const of = (id) => areas.find((a) => a.id === id);
  return {
    areas: true,
    loadSettings: async () => mine,
    saveSettings: async (p) => {
      mine = { ...mine, ...p, sources: p.sources ? mine.sources.map((x) => ({ ...x, on: p.sources.includes(x.key) })) : mine.sources };
      return mine;
    },
    loadAllAreas: async () => areas.map((a) => ({ ...a })),
    renameArea: async (id, name) => { of(id).name = name; },
    joinArea: async (from, into) => { of(from).merged_into = into; },
    unjoinArea: async (id) => { of(id).merged_into = null; },
  };
}
