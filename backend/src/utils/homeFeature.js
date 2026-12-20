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

// [{ src, title }]; empty means the homepage picks them itself.
export async function getHomePhotos() {
  const latest = await prisma.auditLog.findFirst({
    where: { action: PHOTOS_ACTION },
    orderBy: { createdAt: 'desc' },
    select: { metadata: true }
  });
  return Array.isArray(latest?.metadata?.photos) ? latest.metadata.photos : [];
}

export async function setHomePhotos(photos, actorId) {
  await prisma.auditLog.create({
    data: { actorId, action: PHOTOS_ACTION, targetId: photos.length ? 'custom' : DEFAULT, metadata: { photos } }
  });
}
