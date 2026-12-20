import mongoose from 'mongoose';

const preferencesSchema = new mongoose.Schema(
  {
    theme: {
      type: String,
      enum: ['dark', 'light'],
      default: 'dark'
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite'
    },
    streamResponses: {
      type: Boolean,
      default: true
    },
    enterToSend: {
      type: Boolean,
      default: true
    },
    customInstructions: {
      type: String,
      maxlength: 1500,
      default: ''
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    preferences: this.preferences,
    createdAt: this.createdAt
  };
};

export const User = mongoose.model('User', userSchema);
