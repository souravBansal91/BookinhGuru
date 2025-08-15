import express from 'express';
import { CitiesController } from '../controllers/citiesController.js';

const router = express.Router();
const citiesController = new CitiesController();

// GET /cities - Fetch and enrich city pollution data
router.get('/', async (req, res, next) => {
  try {
    const cities = await citiesController.getCities();
    res.json({
      success: true,
      count: cities.length,
      data: cities,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

export default router;
