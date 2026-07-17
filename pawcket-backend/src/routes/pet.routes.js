// routes/pet.routes.js
const router = require('express').Router();
const pet = require('../controllers/pet.controller'); 
const requireAuth = require('../middleware/requireAuth');

// Public routes (no authentication required)
router.get('/all',         pet.getAllPets);       

router.use(requireAuth);

router.post('/',           pet.addPet);           
router.get('/my-pets',     pet.getPetsByUser);   
router.get('/:id',         pet.getPetById);      
router.patch('/:id',       pet.updatePet);        
router.delete('/:id',      pet.deletePet);        

module.exports = router;