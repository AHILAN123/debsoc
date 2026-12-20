import express from 'express';
import prisma from '../config/db.js';
import { getHomeFeature, getHomePhotos } from '../utils/homeFeature.js';

const router = express.Router();

// GET /api/history - Public endpoint for history page
router.get('/history', async (req, res) => {
  try {
    const archives = await prisma.history.findMany({
      orderBy: { eventDate: 'desc' },
      include: {
        achievements: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                username: true,
                profileImage: true,
                selectedStyle: true
              }
            }
          }
        }
      }
    });

    res.json(archives);
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: 'Failed to retrieve archive history.' });
  }
});

// GET /api/history/home-photos - Photos picked for the homepage circles; an empty list means automatic.
router.get('/history/home-photos', async (req, res) => {
  try {
    res.json({ photos: await getHomePhotos() });
  } catch (error) {
    console.error('Error fetching homepage photos:', error);
    res.status(500).json({ error: 'Failed to retrieve the homepage photos.' });
  }
});

// GET /api/history/featured - Event or archive shown on the homepage, or null for the default.
// kind says which, so the homepage links to event.html or history.html.
router.get('/history/featured', async (req, res) => {
  try {
    const feature = await getHomeFeature();
    if (!feature) return res.json(null);

    if (feature.kind === 'event') {
      const event = await prisma.event.findUnique({
        where: { id: feature.id },
        select: { id: true, title: true, description: true, location: true, eventDate: true, coverImage: true, images: true }
      });
      // An event that was deleted falls back to the default window.
      return res.json(event ? { ...event, kind: 'event', awardCount: 0, awards: [] } : null);
    }

    const id = feature.id;
    const featured = await prisma.history.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        eventDate: true,
        coverImage: true,
        images: true,
        awardCount: true,
        achievements: { orderBy: { awardedAt: 'asc' }, select: { position: true } }
      }
    });
    if (!featured) return res.json(null);

    const { achievements, ...event } = featured;
    res.json({
      ...event,
      kind: 'history',
      awardCount: event.awardCount ?? achievements.length,
      awards: achievements.map((a) => a.position)
    });
  } catch (error) {
    console.error('Error fetching featured history:', error);
    res.status(500).json({ error: 'Failed to retrieve the featured event.' });
  }
});

export default router;