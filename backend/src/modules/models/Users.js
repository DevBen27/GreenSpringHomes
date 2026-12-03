
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstname: {
      type: String,
      required: true,
      trim: true,
    },

    lastname: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    role: {
      type: String,
      enum: [
        "tenant",
        "propertyOwner",
        "serviceProvider",
        "admin",
      ],
      required: true,
    },

    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerificationCode: {
      type: String,
    },

    emailVerificationExpires: {
      type: Date,
    },

    phoneNumber: {
      type: String,
      trim: true,
      default: null,
    },

    whatsappNumber: {
      type: String,
      trim: true,
      default: null,
    },

    contactVisibility: {
      type: Boolean,
      default: false,
    },

    // Public Property Owner Profile
    publicProfile: {
      slug: {
        type: String,
        lowercase: true,
        trim: true,
        unique: true,
        sparse: true,
      },

      isPublic: {
        type: Boolean,
        default: true,
      },

      bio: {
        type: String,
        trim: true,
        maxlength: 300,
        default: "",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
