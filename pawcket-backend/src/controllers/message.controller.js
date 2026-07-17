// src/controllers/message.controller.js
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const Provider = require('../models/Provider');

const asyncH = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

async function manualPopulateParticipants(conversationParticipants) {
  const participantIds = conversationParticipants.map(String);
  
  const users = await User.find({ _id: { $in: participantIds } })
    .select('email username profile.fullName profile.avatarUrl')
    .lean();

  const providers = await Provider.find({ _id: { $in: participantIds } })
    .select('displayName email')
    .lean();
    
  const participantMap = new Map();
  
  users.forEach(doc => {
    participantMap.set(String(doc._id), doc);
  });
  
  providers.forEach(doc => {
    participantMap.set(String(doc._id), {
      _id: doc._id,
      email: doc.email,
      displayName: doc.displayName,
      profile: { fullName: doc.displayName }
    });
  });
  
  // ✅ Return in original order with original IDs
  return participantIds.map(id => participantMap.get(id)).filter(Boolean);
}

// exports.createGroup = asyncH(async (req, res) => {
//   const { participantIds = [] } = req.body;
//   const me = String(req.user.id);
// 
//   const cleanIds = participantIds
//     .map((x) => String(x).trim())
//     .filter((x) => x && mongoose.isValidObjectId(x));
// 
//   const unique = Array.from(new Set([me, ...cleanIds]));
//   const meta = unique.length > 2 ? { title: 'Group' } : undefined;
// 
//   const conv = await Conversation.create({
//     participants: unique.map((x) => new mongoose.Types.ObjectId(x)),
//     meta
//   });
// 
//   const populated = await Conversation.findById(conv._id)
//     .populate('participants', 'email username profile.fullName profile.avatarUrl')
//     .lean();
// 
//   // Check if requester is provider and enrich their data
//   const provider = await Provider.findById(me).select('displayName email').lean();
//   if (provider) {
//     populated.participants = populated.participants.map(p => {
//       if (String(p._id) === me) {
//         return {
//           _id: provider._id,
//           email: provider.email,
//           displayName: provider.displayName,
//           profile: { fullName: provider.displayName }
//         };
//       }
//       return p;
//     });
//   }
// 
//   return res.status(201).json(populated);
// });


exports.createGroup = asyncH(async (req, res) => {
  const { participantIds = [] } = req.body;
  const me = String(req.user.id);

  const cleanIds = participantIds
    .map((x) => String(x).trim())
    .filter((x) => x && mongoose.isValidObjectId(x));

  const unique = Array.from(new Set([me, ...cleanIds]));
  const meta = unique.length > 2 ? { title: 'Group' } : undefined;

  const conv = await Conversation.create({
    participants: unique.map((x) => new mongoose.Types.ObjectId(x)),
    meta
  });

  // Get raw conversation without populate, then manually enrich
  const rawConv = await Conversation.findById(conv._id).lean();
  rawConv.participants = await manualPopulateParticipants(rawConv.participants);

  return res.status(201).json(rawConv);
});

exports.addParticipants = asyncH(async (req, res) => {
  const { id } = req.params;
  const { participantIds = [] } = req.body || {};
  const me = String(req.user.id);

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const cleanIds = participantIds
    .map((x) => String(x).trim())
    .filter((x) => x && mongoose.isValidObjectId(x));


  const conv = await Conversation.findOne({ _id: id, participants: me });
  if (!conv) return res.status(403).json({ error: 'Forbidden' });


  await Conversation.updateOne(
    { _id: id },
    { $addToSet: { participants: { $each: cleanIds.map((x) => new mongoose.Types.ObjectId(x)) } } }
  );

  const updated = await Conversation.findById(id);
  return res.json(updated);
});


exports.joinGroup = asyncH(async (req, res) => {
  const { id } = req.params;
  const me = String(req.user.id);

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const conv = await Conversation.findById(id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const already = conv.participants.map(String).includes(me);
  if (!already) {
    conv.participants.push(new mongoose.Types.ObjectId(me));
    await conv.save();
  }

  return res.json(conv);
});

// exports.listConversations = asyncH(async (req, res) => {
//   const me = String(req.user.id);
// 
//   const convs = await Conversation.find({ participants: me })
//     .populate('participants', 'email username profile.fullName profile.avatarUrl')
//     .sort({ lastMessageAt: -1 })
//     .lean();
// 
//   // Add last message for each conversation - Connie
//   for (let conv of convs) {
//     const lastMsg = await Message.findOne({ conversation: conv._id })
//       .sort({ createdAt: -1 })
//       .select('text')
//       .lean();
//     conv.lastMessage = lastMsg?.text || '';
//   }
// 
//   return res.json({ results: convs });
// });
async function enrichParticipants(participants) {
  const enriched = [];
  for (let p of participants) {
    console.log('Processing participant:', p);
    if (!p.profile && !p.username) {
      const provider = await Provider.findById(p._id)
        .select('displayName email')
        .lean();
      console.log('Found provider:', provider);
      if (provider) {
        const enrichedProvider = {
          _id: provider._id,
          email: provider.email,
          displayName: provider.displayName,
          profile: { fullName: provider.displayName }
        };
        console.log('Enriched provider:', enrichedProvider);
        enriched.push(enrichedProvider);
      } else {
        enriched.push(p);
      }
    } else {
      enriched.push(p);
    }
  }
  console.log('Final enriched participants:', enriched);
  return enriched;
}

// exports.listConversations = asyncH(async (req, res) => {
//   const me = String(req.user.id);
//   
//   const convs = await Conversation.find({ participants: me })
//     .populate('participants', 'email username profile.fullName profile.avatarUrl')
//     .sort({ lastMessageAt: -1 })
//     .lean();
// 
//   // Check if requester is a provider
//   const isProvider = await Provider.findById(me);
//   
//   if (isProvider) {
//     // Filter to only show conversations with at least one User (pet owner)
//     const filtered = [];
//     for (let conv of convs) {
//       const hasUser = await User.exists({ 
//         _id: { $in: conv.participants.map(p => p._id) } 
//       });
//       if (hasUser) {
//         const lastMsg = await Message.findOne({ conversation: conv._id })
//           .sort({ createdAt: -1 })
//           .select('text')
//           .lean();
//         conv.lastMessage = lastMsg?.text || '';
//         filtered.push(conv);
//       }
//     }
//     return res.json({ results: filtered });
//   }
// 
//   // For regular users, show all conversations
//   for (let conv of convs) {
//     const lastMsg = await Message.findOne({ conversation: conv._id })
//       .sort({ createdAt: -1 })
//       .select('text')
//       .lean();
//     conv.lastMessage = lastMsg?.text || '';
//   }
// 
//   return res.json({ results: convs });
// });

// src/controllers/message.controller.js (exports.listConversations)
exports.listConversations = asyncH(async (req, res) => {
  const me = String(req.user.id);

  const convs = await Conversation.find({ participants: me })
    // *** REMOVE .populate('participants', 'email username profile.fullName profile.avatarUrl') ***
    .sort({ lastMessageAt: -1 })
    .lean();

  const isProvider = await Provider.findById(me);
  const filtered = [];

  // 
  //   console.log(`RAW conversations for ${me}:`, convs.map(c => ({
  //   id: c._id,
  //   participants: c.participants.map(String)
  //   })));
  
  for (let conv of convs) {
    const hasUser = await User.exists({
      _id: { $in: conv.participants.map(String) }
    });

    // Filtering logic remains the same
    if (!isProvider || hasUser) {
      // *** MANUAL POPULATION HERE ***
      conv.participants = await manualPopulateParticipants(conv.participants); 
      
      const lastMsg = await Message.findOne({ conversation: conv._id })
        .sort({ createdAt: -1 })
        .select('text')
        .lean();
      conv.lastMessage = lastMsg?.text || '';
      filtered.push(conv);
    }
  }

  return res.json({ results: filtered });
});

exports.sendMessage = asyncH(async (req, res) => {
  const { id } = req.params;
  const { text = '', to = [] } = req.body || {};
  const me = String(req.user.id);

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const conv = await Conversation.findById(id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  if (!conv.participants.map(String).includes(me)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const recipients =
    Array.isArray(to) && to.length
      ? to
        .map((x) => String(x).trim())
        .filter((x) => x && mongoose.isValidObjectId(x))
        .map((x) => new mongoose.Types.ObjectId(x))
      : conv.participants.map((x) => String(x)).filter((x) => x !== me).map((x) => new mongoose.Types.ObjectId(x));

  const msg = await Message.create({
    conversation: conv._id,
    from: new mongoose.Types.ObjectId(me),
    to: recipients,
    text: String(text || ''),
    status: 'sent',
  });

  conv.lastMessageAt = new Date();
  await conv.save();

  return res.status(201).json(msg);
});


exports.getMessages = asyncH(async (req, res) => {
  const { id } = req.params;
  const { page = 1, limit = 30 } = req.query;
  const me = String(req.user.id);

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const conv = await Conversation.findById(id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  if (!conv.participants.map(String).includes(me)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const p = Math.max(1, Number(page));
  const lim = Math.max(1, Number(limit));
  const skip = (p - 1) * lim;

  const msgs = await Message.find({ conversation: id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim)
    .lean();

  // Manually enrich ALL senders (both User and Provider)
  for (let msg of msgs) {
    const senderId = String(msg.from);
    
    // Try User first
    let sender = await User.findById(senderId)
      .select('email username profile.fullName profile.avatarUrl')
      .lean();
    
    if (sender) {
      msg.from = sender;
    } else {
      // Try Provider
      sender = await Provider.findById(senderId)
        .select('displayName email avatarUrl')
        .lean();
      
      if (sender) {
        msg.from = {
          _id: sender._id,
          email: sender.email,
          profile: { 
            fullName: sender.displayName,
            avatarUrl: sender.avatarUrl 
          }
        };
      }
    }
  }

  return res.json({ results: msgs.reverse(), page: p, limit: lim });
});

exports.deleteConversation = asyncH(async (req, res) => {
  const { id } = req.params;
  const me = String(req.user.id);

  console.log('DELETE attempt:', { 
    conversationId: id, 
    requestingUser: me 
  });

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }

  const conv = await Conversation.findById(id);
  console.log('Found conversation:', {
    exists: !!conv,
    participants: conv?.participants.map(String)
  });

  const isParticipant = conv?.participants.some(p => String(p) === me);
  console.log('Is participant?', isParticipant);

  if (!conv || !isParticipant) {
    return res.status(404).json({ error: 'Not found' });
  }

  await Conversation.findByIdAndDelete(id);
  await Message.deleteMany({ conversation: id });
  
  return res.json({ deleted: true });
});

exports.joinGroup = asyncH(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid conversation id' });
  }
  const me = String(req.user.id);

  const conv = await Conversation.findById(id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  if (!conv.participants.map(String).includes(me)) {
    conv.participants.push(new mongoose.Types.ObjectId(me));
    await conv.save();
  }

  return res.json(conv);
});
