const express = require('express');
const router = express.Router();
const violationController = require('../controllers/violationController');

router.post('/', violationController.logViolation);
router.get('/student/:student_id', violationController.getViolations);
router.get('/', violationController.getAllViolations);
router.get('/stats/all', violationController.getViolationStats);

module.exports = router;
