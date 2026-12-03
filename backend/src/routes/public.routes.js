import express from 'express';
import prisma from '../config/db.js';
import { getHomeFeatureId } from '../utils/homeFeature.js';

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

// GET /api/history/featured - Archived event shown on the homepage, or null for the default
router.get('/history/featured', async (req, res) => {
  try {
    const id = await getHomeFeatureId();
    if (!id) return res.json(null);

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
      awardCount: event.awardCount ?? achievements.length,
      awards: achievements.map((a) => a.position)
    });
  } catch (error) {
    console.error('Error fetching featured history:', error);
    res.status(500).json({ error: 'Failed to retrieve the featured event.' });
  }
});

export default router;