import prisma from '../config/db.js';

// The homepage choice is the newest HOME_FEATURE audit row, so it needs no table of its own.
const ACTION = 'HOME_FEATURE';
const DEFAULT = 'default';

// Archive id shown on the homepage, or null for the default window.
export async function getHomeFeatureId() {
  const latest = await prisma.auditLog.findFirst({
    where: { action: ACTION },
    orderBy: { createdAt: 'desc' },
    select: { targetId: true }
  });
  return latest && latest.targetId !== DEFAULT ? latest.targetId : null;
}

export async function setHomeFeatureId(historyId, actorId) {
  await prisma.auditLog.create({
    data: { actorId, action: ACTION, targetId: historyId ?? DEFAULT }
  });
}
