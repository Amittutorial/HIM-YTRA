import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 200 },
    mimeType: { type: String, required: true, maxlength: 120 },
    size: { type: Number, default: 0 },
    kind: { type: String, enum: ['image', 'text', 'file'], default: 'file' },
    dataUrl: { type: String, default: '' },
    textContent: { type: String, default: '' }
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      default: ''
    },
    attachments: {
      type: [attachmentSchema],
      default: []
    },
    feedback: {
      type: String,
      enum: ['up', 'down', null],
      default: null
    },
    model: {
      type: String,
      default: ''
    },
    stopped: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    guestSessionId: {
      type: String,
      default: null,
      index: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: 'New Chat'
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite'
    },
    messages: {
      type: [messageSchema],
      default: []
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

chatSchema.index({ userId: 1, lastMessageAt: -1 });
chatSchema.index({ guestSessionId: 1, lastMessageAt: -1 });

export const Chat = mongoose.model('Chat', chatSchema);
