const router = require('express').Router();
const multer = require('multer');
const requireAuth = require('../middleware/requireAuth');
const med = require('../controllers/meddoc.controller');


const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

router.use(requireAuth);


router.post('/upload', upload.single('file'), med.uploadAndParse);

router.get('/mine', med.listMine);

router.delete('/:id', med.deleteDoc);

router.get('/:id', med.getDocById);

router.get('/', med.getDocsByPet);


module.exports = router;
