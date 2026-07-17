// src/models/Conversation.js
const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId}], // no index:true here
    lastMessageAt: { type: Date, default: null, index: true },
    meta: { type: Object, default: {} },
  },
  { timestamps: true, collection: 'conversations' }
);


ConversationSchema.index({ participants: 1 });

module.exports = mongoose.model('Conversation', ConversationSchema);
