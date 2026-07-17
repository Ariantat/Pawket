const Feedback = require('../models/Feedback');
const Provider = require('../models/Provider');
const ServiceRequest = require('../models/ServiceRequest');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/feedback
exports.create = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { providerId, serviceRequestId, rating, comment } = req.body || {};

  if (!providerId || rating === undefined || !comment || String(comment).trim().length === 0) {
    return res.status(400).json({ error: 'providerId, rating and comment are required' });
  }

  const numericRating = Number(rating);
  if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'rating must be between 1 and 5' });
  }

  const provider = await Provider.findById(providerId);
  if (!provider) return res.status(404).json({ error: 'Provider not found' });

  let serviceRequest = null;
  if (serviceRequestId) {
    serviceRequest = await ServiceRequest.findById(serviceRequestId);
    if (!serviceRequest || String(serviceRequest.owner) !== String(userId)) {
      return res.status(404).json({ error: 'Service request not found or not owned by you' });
    }
    if (serviceRequest.status !== 'completed') {
      return res.status(400).json({ error: 'You can only leave feedback after the request is completed' });
    }
    if (serviceRequest.assigned_provider && String(serviceRequest.assigned_provider) !== String(providerId)) {
      return res.status(400).json({ error: 'Provider does not match the assigned provider for this request' });
    }
    const existing = await Feedback.findOne({ user: userId, serviceRequest: serviceRequestId });
    if (existing) {
      return res.status(400).json({ error: 'You already submitted feedback for this request' });
    }
  }

  const feedback = await Feedback.create({
    user: userId,
    provider: providerId,
    serviceRequest: serviceRequestId || undefined,
    rating: numericRating,
    comment: comment.trim(),
  });

  // Update provider aggregates (running average)
  const newCount = (provider.rating_count || 0) + 1;
  const newRating = ((provider.rating || 0) * (provider.rating_count || 0) + numericRating) / newCount;
  provider.rating = newRating;
  provider.rating_count = newCount;
  await provider.save();

  res.status(201).json({ feedback });
});

// GET /api/feedback/mine
exports.listMine = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Feedback.find({ user: userId })
      .populate('provider', 'displayName type rating rating_count')
      .populate('serviceRequest', 'service_type start_time status assigned_provider')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Feedback.countDocuments({ user: userId }),
  ]);

  res.json({
    items,
    pagination: { page, pages: Math.ceil(total / limit), total },
  });
});

// GET /api/feedback/provider/:providerId
exports.listForProvider = asyncHandler(async (req, res) => {
  const providerId = req.params.providerId;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const provider = await Provider.findById(providerId).lean();
  if (!provider) return res.status(404).json({ error: 'Provider not found' });

  const [items, total] = await Promise.all([
    Feedback.find({ provider: providerId })
      .populate('user', 'profile.fullName email')
      .populate('serviceRequest', 'service_type start_time status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Feedback.countDocuments({ provider: providerId }),
  ]);

  res.json({
    provider: { id: provider._id, displayName: provider.displayName, rating: provider.rating, rating_count: provider.rating_count },
    items,
    pagination: { page, pages: Math.ceil(total / limit), total },
  });
});
