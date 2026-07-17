const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    to: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }], // recipients (for 1:1 include the other user)
    text: { type: String, default: '' },
    attachments: [{ url: String, kind: String }], // optional
    status: { type: String, enum: ['sent', 'delivered', 'read'], default: 'sent', index: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true, collection: 'messages' }
);

MessageSchema.index({ conversation: 1, createdAt: -1 });

module.exports = mongoose.model('Message', MessageSchema);
