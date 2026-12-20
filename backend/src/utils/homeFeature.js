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

// { photos: [{ src, title, look }], eventPlain }. No photos means the homepage picks them itself.
// look: { shape, tone, size, crop }, see assets/js/photo-look.js. eventPlain: the event window's photo in real colour.
export async function getHomePhotos() {
  const latest = await prisma.auditLog.findFirst({
    where: { action: PHOTOS_ACTION },
    orderBy: { createdAt: 'desc' },
    select: { metadata: true }
  });
  const saved = latest?.metadata;
  return { photos: Array.isArray(saved?.photos) ? saved.photos : [], eventPlain: saved?.eventPlain === true };
}

export async function setHomePhotos({ photos, eventPlain }, actorId) {
  await prisma.auditLog.create({
    data: { actorId, action: PHOTOS_ACTION, targetId: photos.length ? 'custom' : DEFAULT, metadata: { photos, eventPlain } }
  });
}

// Keeps only known values, so the homepage never receives anything else. Same rules as clean() in photo-look.js.
export function cleanLook(look) {
  const { shape, tone, size, crop } = look && typeof look === 'object' ? look : {};
  const parts = crop && typeof crop === 'object' ? [crop.x, crop.y, crop.w, crop.h] : [];
  const cropped = parts.length === 4 && parts.every((v) => typeof v === 'number' && v >= 0 && v <= 1) && crop.w >= 0.02 && crop.h >= 0.02;
  return {
    shape: ['circle', 'torn', 'cut', 'person'].includes(shape) ? shape : 'circle',
    tone: ['auto', 'red', 'yellow', 'pink', 'white', 'real'].includes(tone) ? tone : 'auto',
    size: typeof size === 'number' && size > 0 ? Math.min(1.8, Math.max(0.6, size)) : 1,
    crop: cropped ? { x: crop.x, y: crop.y, w: crop.w, h: crop.h } : null
  };
}
