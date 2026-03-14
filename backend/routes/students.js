const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');

router.post('/register', studentController.registerStudent);
router.get('/:id', studentController.getStudent);
router.get('/', studentController.getAllStudents);
router.post('/:id/end', studentController.endExam);
router.get('/:id/report', studentController.getCredibilityReport);

module.exports = router;
