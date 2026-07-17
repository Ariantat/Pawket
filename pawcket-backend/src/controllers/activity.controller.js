const Activity = require('../models/Activity.js');

exports.createActivity = async (req, res) => {
  try {
    const data = { ...req.body, user: req.user.id };

    const activity = await Activity.create(data);
    res.status(201).json(activity);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// GET all activities
exports.getActivities = async (req, res) => {
  try {
    const { petId } = req.query;
    const filter = { user: req.user.id };
    if (petId) filter.pet = petId;

    const activities = await Activity.find(filter).populate('pet', 'name');
    res.json(activities);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET activity by ID
exports.getActivityById = async (req, res) => {
  try {
    const activity = await Activity.findOne({ _id: req.params.id, user: req.user.id }).populate('pet', 'name');
    if (!activity) return res.status(404).json({ error: 'Activity not found' });
    res.json(activity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE
exports.updateActivity = async (req, res) => {
  try {
    const activity = await Activity.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true }
    );

    if (!activity) return res.status(404).json({ error: 'Activity not found' });
    res.json(activity);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// DELETE
exports.deleteActivity = async (req, res) => {
  try {
    const activity = await Activity.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!activity) return res.status(404).json({ error: 'Activity not found' });

    res.json({ message: 'Activity deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
