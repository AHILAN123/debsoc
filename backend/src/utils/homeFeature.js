import prisma from '../config/db.js';

// The homepage choice is the newest HOME_FEATURE audit row, so it needs no table of its own.
// targetId is "event:<id>" for an active event, a bare id for an archive (history) entry
// (choices saved before events could be featured are bare archive ids), or "default".
const ACTION = 'HOME_FEATURE';
const DEFAULT = 'default';
const EVENT_PREFIX = 'event:';

// { kind: 'event' | 'history', id } shown on the homepage, or null for the default window.
export async function getHomeFeature() {
  const latest = await prisma.auditLog.findFirst({
    where: { action: ACTION },
    orderBy: { createdAt: 'desc' },
    select: { targetId: true }
  });
  if (!latest || latest.targetId === DEFAULT) return null;
  return latest.targetId.startsWith(EVENT_PREFIX)
    ? { kind: 'event', id: latest.targetId.slice(EVENT_PREFIX.length) }
    : { kind: 'history', id: latest.targetId };
}

// Archive id shown on the homepage (null when an event or the default is shown).
export async function getHomeFeatureId() {
  const feature = await getHomeFeature();
  return feature?.kind === 'history' ? feature.id : null;
}

// feature: { kind, id } or null for the default window.
export async function setHomeFeature(feature, actorId) {
  const targetId = !feature ? DEFAULT : feature.kind === 'event' ? EVENT_PREFIX + feature.id : feature.id;
  await prisma.auditLog.create({ data: { actorId, action: ACTION, targetId } });
}

// Photos picked for the homepage circles, in circle order: the newest HOME_PHOTOS audit row.
const PHOTOS_ACTION = 'HOME_PHOTOS';
export const HOME_PHOTOS_MAX = 5;

// { photos: [{ src, title, look }], eventPlain, stickers: [{ id, size, turn }] }. No photos means the homepage picks them itself.
// look: { shape, back, tone, size, ratio, crop }, see assets/js/photo-look.js. eventPlain: the event window's photo in real colour.
export async function getHomePhotos() {
  const latest = await prisma.auditLog.findFirst({
    where: { action: PHOTOS_ACTION },
    orderBy: { createdAt: 'desc' },
    select: { metadata: true }
  });
  const saved = latest?.metadata;
  return { photos: Array.isArray(saved?.photos) ? saved.photos : [], eventPlain: saved?.eventPlain === true, stickers: cleanStickers(saved?.stickers) };
}

export async function setHomePhotos({ photos, eventPlain, stickers }, actorId) {
  await prisma.auditLog.create({
    data: { actorId, action: PHOTOS_ACTION, targetId: photos.length ? 'custom' : DEFAULT, metadata: { photos, eventPlain, stickers } }
  });
}

const SHAPES = ['circle', 'torn', 'cut', 'person', 'stamp', 'print', 'rangoli', 'jharokha', 'truck', 'phulkari', 'matchbox', 'hoarding',
  'perf', 'snap', 'arch', 'teeth', 'lattice', 'bulbs'];
const BACKS = ['disc', 'rays', 'rangoli', 'jharokha', 'none'];
// Frames that were taken out, and the one that replaces each.
const RETIRED = { scallop: 'rangoli', garland: 'rangoli' };
const STICKERS = ['marigold', 'rangoli', 'paisley', 'peacock', 'nimbu', 'diya', 'chai', 'taxi', 'auto', 'horn', 'tiger', 'fish', 'mic', 'dhol', 'bridge'];

// Keeps only known values, so the homepage never receives anything else. Same rules as clean() in photo-look.js.
export function cleanLook(look) {
  const { shape, back, tone, size, ratio, crop } = look && typeof look === 'object' ? look : {};
  const parts = crop && typeof crop === 'object' ? [crop.x, crop.y, crop.w, crop.h] : [];
  const cropped = parts.length === 4 && parts.every((v) => typeof v === 'number' && v >= 0 && v <= 1) && crop.w >= 0.02 && crop.h >= 0.02;
  return {
    shape: SHAPES.includes(RETIRED[shape] || shape) ? RETIRED[shape] || shape : 'circle',
    back: BACKS.includes(RETIRED[back] || back) ? RETIRED[back] || back : 'disc',
    tone: ['auto', 'red', 'yellow', 'pink', 'white', 'real'].includes(tone) ? tone : 'auto',
    size: typeof size === 'number' && size > 0 ? Math.min(1.8, Math.max(0.6, size)) : 1,
    ratio: typeof ratio === 'number' && ratio > 0 ? Math.min(2, Math.max(0.5, ratio)) : 1,
    crop: cropped ? { x: crop.x, y: crop.y, w: crop.w, h: crop.h } : null
  };
}

// Same rules as cleanStickers() in photo-look.js.
export function cleanStickers(list) {
  const limit = (v, min, max, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : otherwise);
  return (Array.isArray(list) ? list : []).filter((s) => s && STICKERS.includes(s.id)).slice(0, 6)
    .map(({ id, size, turn }) => ({ id, size: limit(size, 0.6, 1.8, 1), turn: limit(turn, -45, 45, 0) }));
}
