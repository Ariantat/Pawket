// controllers/pet.controller.js
const Pet = require("../models/Pet");
const User = require("../models/User");

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);


exports.addPet = asyncHandler(async (req, res) => {
  const userId = req.user.id; 
  
  
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  
  const pet = new Pet({
    ...req.body,
    owner: userId,
  });

  await pet.save();

  
  await User.findByIdAndUpdate(
    userId,
    { $push: { pets: pet._id } },
    { new: true }
  );

  res.status(201).json(pet);
});


exports.updatePet = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id; 

  const pet = await Pet.findOneAndUpdate(
    { _id: id, owner: userId }, 
    req.body,
    { new: true, runValidators: true }
  );

  if (!pet) return res.status(404).json({ error: "Pet not found or not yours" });
  res.json(pet);
});


exports.deletePet = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id; 

  const pet = await Pet.findOneAndDelete({ _id: id, owner: userId });
  if (!pet) return res.status(404).json({ error: "Pet not found or not yours" });

  
  await User.findByIdAndUpdate(
    userId,
    { $pull: { pets: pet._id } },
    { new: true }
  );

  res.json({ message: "Pet deleted successfully", pet });
});


exports.getPetsByUser = asyncHandler(async (req, res) => {
  const userId = req.user.id; 
  const pets = await Pet.find({ owner: userId });
  res.json(pets);
});


exports.getPetById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const pet = await Pet.findOne({ _id: id, owner: userId });
  if (!pet) return res.status(404).json({ error: "Pet not found or not yours" });
  
  res.json(pet);
});


exports.getAllPets = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.breed) filter.breed = new RegExp(req.query.breed, 'i');

  const pets = await Pet.find(filter)
    .populate('owner', 'profile.fullName email')
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .lean();

  const totalPets = await Pet.countDocuments(filter);

  res.json({
    pets,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPets / limit),
      totalPets
    }
  });
});

