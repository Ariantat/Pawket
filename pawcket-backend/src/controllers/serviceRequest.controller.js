// src/controllers/serviceRequest.controller.js
const ServiceRequest = require('../models/ServiceRequest');
const Pet = require('../models/Pet');
const Provider = require('../models/Provider');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function ensureFuture(dateStr) {
  const t = new Date(dateStr).getTime();
  return Number.isFinite(t) && t > Date.now();
}


exports.create = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;
  const {
    service_type, pets, start_time, duration_minutes,
    location_text, budget, description
  } = req.body || {};


  if (!service_type || !Array.isArray(pets) || pets.length === 0 ||
    !start_time || !duration_minutes || !location_text || !budget) {
    return res.status(400).json({ error: 'Missing required fields' });
  }


  if (!ensureFuture(start_time)) return res.status(400).json({ error: 'start_time must be in the future' });
  if (Number(duration_minutes) <= 0) return res.status(400).json({ error: 'duration must be > 0' });
  if (Number(budget) <= 0) return res.status(400).json({ error: 'budget must be > 0' });


  const count = await Pet.countDocuments({ _id: { $in: pets }, owner: ownerId });
  if (count !== pets.length) return res.status(400).json({ error: 'One or more pets do not belong to you' });

  const doc = await ServiceRequest.create({
    owner: ownerId,
    pets,
    service_type,
    start_time,
    duration_minutes,
    location_text,
    budget,
    description: description || '',
    status: 'open',
  });

  res.status(201).json(doc);
});


exports.listOpen = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { status: 'open' };
  if (req.query.service_type) filter.service_type = req.query.service_type;

  const [items, total] = await Promise.all([
    ServiceRequest.find(filter)
      .populate('owner', 'profile email')
      .populate('pets', 'name type breed gender')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter),
  ]);


  res.json({
    items,
    pagination: { page, pages: Math.ceil(total / limit), total }
  });
});


exports.listMine = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { owner: ownerId };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    ServiceRequest.find(filter)
      .populate('pets', 'name type')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter),
  ]);

  res.json({ items, pagination: { page, pages: Math.ceil(total / limit), total } });
});

// 
// exports.getById = asyncHandler(async (req, res) => {
//   const item = await ServiceRequest.findById(req.params.id)
//     .populate('owner', 'profile.fullName')
//     .populate('pets', 'name type breed gender')
//     .populate('assigned_provider', 'displayName type rating rating_count')
//     .lean();
//   if (!item) return res.status(404).json({ error: 'Not found' });
//   res.json({ item });
// });


exports.getById = asyncHandler(async (req, res) => {
  const item = await ServiceRequest.findById(req.params.id)
    .populate('owner', 'profile.fullName email')
    .populate('pets', 'name type breed gender')
    .populate('assigned_provider', 'displayName email avatarUrl rating rating_count')
    .lean();
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json({ item });
});

exports.update = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;

  const doc = await ServiceRequest.findOne({ _id: req.params.id, owner: ownerId });
  if (!doc) return res.status(404).json({ error: 'Not found or not yours' });
  if (doc.status !== 'open') return res.status(400).json({ error: 'Only open requests can be edited' });

  const up = {};
  const allowed = ['service_type', 'pets', 'start_time', 'duration_minutes', 'location_text', 'budget', 'description'];
  for (const k of allowed) if (req.body[k] !== undefined) up[k] = req.body[k];


  if (up.start_time && !ensureFuture(up.start_time)) {
    return res.status(400).json({ error: 'start_time must be in the future' });
  }
  if (up.duration_minutes !== undefined && Number(up.duration_minutes) <= 0) {
    return res.status(400).json({ error: 'duration must be > 0' });
  }
  if (up.budget !== undefined && Number(up.budget) <= 0) {
    return res.status(400).json({ error: 'budget must be > 0' });
  }
  if (up.pets) {
    const count = await Pet.countDocuments({ _id: { $in: up.pets }, owner: ownerId });
    if (count !== up.pets.length) return res.status(400).json({ error: 'One or more pets do not belong to you' });
  }

  Object.assign(doc, up);
  await doc.save();
  res.json(doc);
});


exports.cancel = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;

  const doc = await ServiceRequest.findOne({ _id: req.params.id, owner: ownerId });
  if (!doc) return res.status(404).json({ error: 'Not found or not yours' });
  if (doc.status !== 'open') return res.status(400).json({ error: 'Only open requests can be cancelled' });

  doc.status = 'cancelled';
  await doc.save();
  res.json({ message: 'Request cancelled', status: doc.status });
});


// Provider applies to a request
exports.apply = async (req, res) => {
  try {
    const { id } = req.params;
    const providerId = req.user.id;

    const serviceRequest = await ServiceRequest.findById(id);

    // Check duplicates
    const alreadyApplied = serviceRequest.applicants.some(
      (a) => a.user.toString() === providerId
    );

    if (alreadyApplied) {
      return res.status(400).json({ message: "Already applied" });
    }

    serviceRequest.applicants.push({ user: providerId });

    await serviceRequest.save();

    res.json({ message: "Applied successfully", serviceRequest });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Provider removes application
exports.removeApplication = asyncHandler(async (req, res) => {
  const providerId = req.user.id;
  const requestId = req.params.id;

  const doc = await ServiceRequest.findById(requestId);
  if (!doc) return res.status(404).json({ error: 'Request not found' });

  doc.applicants = doc.applicants.filter(a => a.user.toString() !== providerId);
  await doc.save();

  res.json({ message: 'Application removed' });
});


//// Assign a provider to a request (owner action)
// exports.assignProvider = asyncHandler(async (req, res) => {
//   const ownerId = req.user.id;
//   const { providerId } = req.body || {};
//   if (!providerId) return res.status(400).json({ error: 'providerId is required' });
// 
//   const [doc, provider] = await Promise.all([
//     ServiceRequest.findOne({ _id: req.params.id, owner: ownerId }),
//     Provider.findById(providerId),
//   ]);
// 
//   if (!doc) return res.status(404).json({ error: 'Not found or not yours' });
//   if (!provider) return res.status(404).json({ error: 'Provider not found' });
//   if (doc.status !== 'open') return res.status(400).json({ error: 'Only open requests can be assigned' });
// 
//   doc.assigned_provider = providerId;
//   doc.status = 'in-progress';
//   await doc.save();
// 
//   res.json({ message: 'Provider assigned', status: doc.status, assigned_provider: doc.assigned_provider });
// });

// Mark a request completed (owner action)
exports.complete = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;
  const doc = await ServiceRequest.findOne({ _id: req.params.id, owner: ownerId });
  if (!doc) return res.status(404).json({ error: 'Not found or not yours' });
  if (doc.status !== 'in-progress') return res.status(400).json({ error: 'Only in-progress requests can be completed' });
  if (!doc.assigned_provider) return res.status(400).json({ error: 'No provider assigned to this request' });

  doc.status = 'completed';
  await doc.save();
  res.json({ message: 'Request marked as completed', status: doc.status });
});

// Owner views applicants
// exports.getApplicants = async (req, res) => {
//   try {
//     const { id } = req.params;
//     
//     const serviceRequest = await ServiceRequest.findById(id)
//       .populate('applicants.user', 'displayName email');
//     
//     if (!serviceRequest) {
//       return res.status(404).json({ message: 'Request not found' });
//     }
//     
//     const formattedApplicants = serviceRequest.applicants
//       .filter(a => a.user)
//       .map(a => ({
//         _id: a.user._id,
//         profile: {
//           fullName: a.user.displayName // Map displayName to fullName
//         },
//         email: a.user.email,
//         appliedAt: a.appliedAt
//       }));
//     
//     res.json({ applicants: formattedApplicants });
//   } catch (err) {
//     console.error('Get applicants error:', err);
//     res.status(500).json({ message: err.message });
//   }
// };

exports.getApplicants = async (req, res) => {
  try {
    const { id } = req.params;

    const serviceRequest = await ServiceRequest.findById(id)
      .populate('applicants.user', 'displayName email avatarUrl');

    if (!serviceRequest) {
      return res.status(404).json({ message: 'Request not found' });
    }



    const formattedApplicants = serviceRequest.applicants
      .filter(a => a.user)
      .map(a => {
        return {
          _id: a.user._id,
          profile: {
            fullName: a.user.displayName
          },
          email: a.user.email,
          appliedAt: a.appliedAt
        };
      });

    res.json({ applicants: formattedApplicants });
  } catch (err) {
    console.error('Get applicants error:', err);
    res.status(500).json({ message: err.message });
  }
};

/**============================
 * Status changed operations
 ==============================*/
// Assign provider (owner action)
exports.assignProvider = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;
  const { providerId } = req.body;
  
  if (!providerId) return res.status(400).json({ error: 'providerId required' });

  const doc = await ServiceRequest.findOne({ _id: req.params.id, owner: ownerId });
  if (!doc) return res.status(404).json({ error: 'Not found' });
  if (doc.status !== 'open') return res.status(400).json({ error: 'Can only assign open requests' });

  // Verify provider applied
  const applied = doc.applicants.some(a => a.user.toString() === providerId);
  if (!applied) return res.status(400).json({ error: 'Provider must apply first' });

  doc.assigned_provider = providerId;
  doc.status = 'in-progress';
  await doc.save();

  res.json({ message: 'Provider assigned', request: doc });
});

// Provider requests completion
exports.requestCompletion = asyncHandler(async (req, res) => {
  const providerId = req.user.id;
  
  const doc = await ServiceRequest.findOne({ 
    _id: req.params.id, 
    assigned_provider: providerId,
    status: 'in-progress'
  });
  
  if (!doc) return res.status(404).json({ error: 'Not found or not assigned to you' });
  
  doc.completion_request = {
    requested_by: providerId,
    requested_at: new Date(),
    status: 'pending'
  };
  await doc.save();
  
  res.json({ message: 'Completion requested', request: doc });
});

// Owner accepts completion
exports.acceptCompletion = asyncHandler(async (req, res) => {
  const ownerId = req.user.id;
  
  const doc = await ServiceRequest.findOne({ 
    _id: req.params.id, 
    owner: ownerId,
    status: 'in-progress'
  });
  
  if (!doc) return res.status(404).json({ error: 'Not found' });
  if (!doc.completion_request || doc.completion_request.status !== 'pending') {
    return res.status(400).json({ error: 'No pending completion request' });
  }
  
  doc.status = 'completed';
  doc.completion_request.status = 'accepted';
  await doc.save();
  
  res.json({ message: 'Service completed', request: doc });
});

// Get provider's assigned requests
exports.getMyAssignments = asyncHandler(async (req, res) => {
  const providerId = req.user.id;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;

  const filter = { assigned_provider: providerId };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    ServiceRequest.find(filter)
      .populate('owner', 'profile.fullName profile.avatarUrl email')
      .populate('pets', 'name type breed')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ServiceRequest.countDocuments(filter)
  ]);

  res.json({ items, pagination: { page, pages: Math.ceil(total / limit), total } });
});