import { generateToken } from "../../utils/generateToken.js";
import User from "../models/Users.js";
import bcrypt from "bcrypt"
import { sendVerificationEmail } from "../../services/emailService.js";
import { generateVerificationCode, hashVerificationCode } from "../../utils/emailVerification.js";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client( process.env.GOOGLE_CLIENT_ID );
export async function googleLogin(req, res) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        message: "Google account could not be verified",
      });
    }

    const existingUser = await User.findOne({
      email: payload.email.toLowerCase(),
    });

    if (!existingUser) {
      return res.status(404).json({
        message: "No account found. Please sign up first.",
        code: "ACCOUNT_NOT_FOUND",
      });
    }

    return res.status(200).json({
      message: "Google login successful",
      token: generateToken(existingUser),
    });
  } catch (error) {
    console.error(
      "Google login failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return res.status(401).json({
      message: "Google authentication failed",
    });
  }
}

export async function googleRegisterTenant(req, res) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required.",
      });
    }

    // 1. Verify Google's ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload?.sub ||
      !payload.email ||
      !payload.email_verified ||
      !payload.given_name ||
      !payload.family_name
    ) {
      return res.status(401).json({
        message: "Google account could not be verified.",
      });
    }

    const email = payload.email.toLowerCase();

    // 2. Check whether the email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in instead.",
        code: "ACCOUNT_ALREADY_EXISTS",
      });
    }

    // 3. Check whether this Google ID is already linked
    const existingGoogleUser = await User.findOne({
      googleId: payload.sub,
    });

    if (existingGoogleUser) {
      return res.status(409).json({
        message: "This Google account is already registered. Please log in.",
        code: "GOOGLE_ACCOUNT_EXISTS",
      });
    }

    // 4. Create the tenant account
    const newTenant = new User({
      firstname: payload.given_name,
      lastname: payload.family_name,
      email,
      googleId: payload.sub,
      role: "tenant",
      isEmailVerified: true,
      onboardingCompleted: false,
    });

    await newTenant.save();

    // 5. Generate your application's JWT
    const token = generateToken(newTenant);

    return res.status(201).json({
      message: "Tenant account created successfully.",
      token,
      user: {
        firstname: newTenant.firstname,
        lastname: newTenant.lastname,
        email: newTenant.email,
        role: newTenant.role,
        onboardingCompleted: newTenant.onboardingCompleted,
      },
    });

  } catch (error) {
    console.error(
      "Google tenant registration error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return res.status(500).json({
      message: "An error occurred while creating your account.",
    });
  }
}

export async function registerTenant(req, res) {
    try {
        const {
            firstname,
            lastname,
            email,
            password
        } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "An account with this email already exists."
            });
        }

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const verificationCode = generateVerificationCode();

const hashedVerificationCode = hashVerificationCode(verificationCode);

const verificationExpires = new Date(
    Date.now() + 10 * 60 * 1000
);
        const newTenant = new User({
    firstname,
    lastname,
    email,
    password: hashedPassword,
    role: "tenant",

    isEmailVerified: false,
    emailVerificationCode: hashedVerificationCode,
    emailVerificationExpires: verificationExpires
});

       await newTenant.save();

try {
    await sendVerificationEmail(
        newTenant.email,
        verificationCode
    );
} catch (emailError) {
    console.error("Verification email error:", emailError);

    await User.findByIdAndDelete(newTenant._id);

    return res.status(500).json({
        message: "Account could not be created because the verification email could not be sent."
    });
}
        return res.status(201).json({
    message: "Account created. Please verify your email.",
    email: newTenant.email
});

    } catch (error) {
        console.error("Tenant registration error:", error);

        return res.status(500).json({
            message: "An error occurred while creating your account."
        });
    }
}

export async function registerPropertyOwner(req, res) {
    try {
        const {
            firstname,
            lastname,
            email,
            password
        } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "An account with this email already exists."
            });
        }

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Generate email verification code
        const verificationCode = generateVerificationCode();

        // Hash verification code before storing it
        const hashedVerificationCode =
            hashVerificationCode(verificationCode);

        // Code expires in 10 minutes
        const verificationExpires = new Date(
            Date.now() + 10 * 60 * 1000
        );

        const newPropertyOwner = new User({
            firstname,
            lastname,
            email,
            password: hashedPassword,
            role: "propertyOwner",

            isEmailVerified: false,
            emailVerificationCode: hashedVerificationCode,
            emailVerificationExpires: verificationExpires
        });

        await newPropertyOwner.save();

        // Send verification email
        try {
            await sendVerificationEmail(
                newPropertyOwner.email,
                verificationCode
            );
        } catch (emailError) {
            console.error(
                "Verification email error:",
                emailError
            );

            // Delete account if email could not be sent
            await User.findByIdAndDelete(newPropertyOwner._id);

            return res.status(500).json({
                message:
                    "Account could not be created because the verification email could not be sent."
            });
        }

        return res.status(201).json({
            message:
                "Account created. Please verify your email.",
            email: newPropertyOwner.email
        });

    } catch (error) {
        console.error(
            "Property owner registration error:",
            error
        );

        return res.status(500).json({
            message:
                "An error occurred while creating your account."
        });
    }
}

export async function registerServiceProvider(req, res) {
    try {
        const {
            firstname,
            lastname,
            email,
            password
        } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "An account with this email already exists."
            });
        }

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Generate email verification code
        const verificationCode = generateVerificationCode();

        // Hash verification code before storing it
        const hashedVerificationCode =
            hashVerificationCode(verificationCode);

        // Code expires in 10 minutes
        const verificationExpires = new Date(
            Date.now() + 10 * 60 * 1000
        );

        const newServiceProvider = new User({
            firstname,
            lastname,
            email,
            password: hashedPassword,
            role: "serviceProvider",

            isEmailVerified: false,
            emailVerificationCode: hashedVerificationCode,
            emailVerificationExpires: verificationExpires
        });

        await newServiceProvider.save();

        // Send verification email
        try {
            await sendVerificationEmail(
                newServiceProvider.email,
                verificationCode
            );
        } catch (emailError) {
            console.error(
                "Verification email error:",
                emailError
            );

            // Delete account if email could not be sent
            await User.findByIdAndDelete(newServiceProvider._id);

            return res.status(500).json({
                message:
                    "Account could not be created because the verification email could not be sent."
            });
        }

        return res.status(201).json({
            message:
                "Account created. Please verify your email.",
            email: newServiceProvider.email
        });

    } catch (error) {
        console.error(
            "Service provider registration error:",
            error
        );

        return res.status(500).json({
            message:
                "An error occurred while creating your account."
        });
    }
}
export async function googleRegisterServiceProvider(req, res) {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential is required.",
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (
            !payload?.sub ||
            !payload.email ||
            !payload.email_verified
        ) {
            return res.status(401).json({
                message: "Google account could not be verified.",
            });
        }

        const email = payload.email.toLowerCase();

        const fullName = payload.name?.trim().split(/\s+/) ?? [];

        const firstname = payload.given_name || fullName[0];

        const lastname =
            payload.family_name ||
            fullName.slice(1).join(" ") ||
            "Provider";

        if (!firstname) {
            return res.status(400).json({
                message:
                    "Your Google profile does not contain a valid name.",
            });
        }

        // Check whether email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message:
                    "An account with this email already exists. Please log in instead.",
                code: "ACCOUNT_ALREADY_EXISTS",
            });
        }

        // Check whether Google account already exists
        const existingGoogleUser = await User.findOne({
            googleId: payload.sub,
        });

        if (existingGoogleUser) {
            return res.status(409).json({
                message:
                    "This Google account is already registered. Please log in.",
                code: "GOOGLE_ACCOUNT_EXISTS",
            });
        }

        // Create service provider account
        const newServiceProvider = new User({
            firstname,
            lastname,
            email,
            googleId: payload.sub,
            role: "serviceProvider",
            isEmailVerified: true,
            onboardingCompleted: false,
        });

        await newServiceProvider.save();

        // Generate authentication token
        const token = generateToken(newServiceProvider);

        return res.status(201).json({
            message:
                "Service provider account created successfully.",
            token,
            user: {
                firstname: newServiceProvider.firstname,
                lastname: newServiceProvider.lastname,
                email: newServiceProvider.email,
                role: newServiceProvider.role,
                onboardingCompleted:
                    newServiceProvider.onboardingCompleted,
            },
        });

    } catch (error) {
        console.error(
            "Google service provider registration error:",
            error instanceof Error ? error.message : "Unknown error"
        );

        return res.status(500).json({
            message:
                "An error occurred while creating your account.",
        });
    }
}
export async function Login(req, res) {
    try {
        
    const {email, password} = req.body;
    const existingUser = await User.findOne({email})

    if (!existingUser) {
        return res.status(400).json({
            message:"User not found. Create acccount first."
        })
    }
    if (!existingUser.password && existingUser.googleId) {
  return res.status(400).json({
    message: "This account uses Google sign-in. Please continue with Google.",
  });
}
    const isMatch = await bcrypt.compare(password, existingUser.password)

    if (!isMatch) {
        return res.status(400).json({
            message:"Invalid Password"
        })
    }

    return res.status(200).json({
        message:"Login Successful",
        token:generateToken(existingUser)
    })

    } catch (error) {
        return res.status(500).json({
            message:"Internal server Error"
        })
    }
}

export async function googleRegisterPropertyOwner(req, res) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required.",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload?.sub ||
      !payload.email ||
      !payload.email_verified
    ) {
      return res.status(401).json({
        message: "Google account could not be verified.",
      });
    }

    const email = payload.email.toLowerCase();

    const fullName = payload.name?.trim().split(/\s+/) ?? [];

    const firstname = payload.given_name || fullName[0];
    const lastname =
      payload.family_name || fullName.slice(1).join(" ") || "Owner";

    if (!firstname) {
      return res.status(400).json({
        message: "Your Google profile does not contain a valid name.",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message:
          "An account with this email already exists. Please log in instead.",
        code: "ACCOUNT_ALREADY_EXISTS",
      });
    }

    const existingGoogleUser = await User.findOne({
      googleId: payload.sub,
    });

    if (existingGoogleUser) {
      return res.status(409).json({
        message:
          "This Google account is already registered. Please log in.",
        code: "GOOGLE_ACCOUNT_EXISTS",
      });
    }

    const newPropertyOwner = new User({
      firstname,
      lastname,
      email,
      googleId: payload.sub,
      role: "propertyOwner",
      isEmailVerified: true,
      onboardingCompleted: false,
    });

    await newPropertyOwner.save();

    const token = generateToken(newPropertyOwner);

    return res.status(201).json({
      message: "Property owner account created successfully.",
      token,
      user: {
        firstname: newPropertyOwner.firstname,
        lastname: newPropertyOwner.lastname,
        email: newPropertyOwner.email,
        role: newPropertyOwner.role,
        onboardingCompleted: newPropertyOwner.onboardingCompleted,
      },
    });
  } catch (error) {
    console.error(
      "Google property owner registration error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return res.status(500).json({
      message: "An error occurred while creating your account.",
    });
  }
}

export async function getCurrentUser(req, res) {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -emailVerificationCode -emailVerificationExpires"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      user,
    });
  } catch (error) {
    console.error("GET CURRENT USER ERROR:", error);

    return res.status(500).json({
      message: "An error occurred on the server",
    });
  }
}

export const updateCurrentUser = async (req, res) => {
  try {
    const { firstname, lastname, phoneNumber, whatsappNumber, contactVisibility, } = req.body;

    // Disable email changes until verification is implemented
    if (Object.prototype.hasOwnProperty.call(req.body, "email")) {
      return res.status(400).json({
        message: "Email changes are not available yet",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Update first name
    if (firstname !== undefined) {
      if (typeof firstname !== "string" || !firstname.trim()) {
        return res.status(400).json({
          message: "Valid first name is required",
        });
      }

      user.firstname = firstname.trim();
    }

    // Update last name
    if (lastname !== undefined) {
      if (typeof lastname !== "string" || !lastname.trim()) {
        return res.status(400).json({
          message: "Valid last name is required",
        });
      }

      user.lastname = lastname.trim();
    }

    const contactFieldsProvided =
      phoneNumber !== undefined ||
      whatsappNumber !== undefined ||
      contactVisibility !== undefined;

    // Validate international phone number format
    const phoneRegex = /^\+[1-9]\d{7,14}$/;

    const normalizePhone = (value) => {
      if (value === null) return null;

      if (typeof value !== "string") {
        throw new Error("Phone number must be a string");
      }

      const trimmed = value.trim();

      if (!trimmed) return null;

      const normalized = trimmed.replace(/[\s()-]/g, "");

      if (!phoneRegex.test(normalized)) {
        throw new Error(
          "Use international phone format, e.g. +2348012345678"
        );
      }

      return normalized;
    };

    // Update phone number
    if (phoneNumber !== undefined) {
      try {
        user.phoneNumber = normalizePhone(phoneNumber);
      } catch (error) {
        return res.status(400).json({
          message: error.message,
        });
      }
    }

    // Update WhatsApp number
    if (whatsappNumber !== undefined) {
      try {
        user.whatsappNumber = normalizePhone(whatsappNumber);
      } catch (error) {
        return res.status(400).json({
          message: error.message,
        });
      }
    }

    // Update contact visibility
    if (contactVisibility !== undefined) {
      if (typeof contactVisibility !== "boolean") {
        return res.status(400).json({
          message: "Contact visibility must be true or false",
        });
      }

      user.contactVisibility = contactVisibility;
    }

    // Require at least one contact method before enabling visibility
    if (
      user.role === "propertyOwner" &&
      user.contactVisibility === true &&
      !user.phoneNumber &&
      !user.whatsappNumber
    ) {
      return res.status(400).json({
        message:
          "Add a phone or WhatsApp number before enabling contact visibility",
      });
    }

    await user.save();

    // Exclude sensitive fields from response
    const safeUser = user.toObject();

    delete safeUser.password;
    delete safeUser.emailVerificationCode;
    delete safeUser.emailVerificationExpires;

    return res.status(200).json({
      message: "Profile updated successfully",
      user: safeUser,
    });
  } catch (error) {
    console.error("UPDATE CURRENT USER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "A unique field value is already in use",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid profile information",
      });
    }

    return res.status(500).json({
      message: "An error occurred on the server",
    });
  }
};

export const emailValidation = async (req, res) => {
    try {
        const { email, code } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                message: "Email is already verified."
            });
        }

        if (
            !user.emailVerificationExpires ||
            user.emailVerificationExpires < new Date()
        ) {
            return res.status(400).json({
                message: "Verification code has expired."
            });
        }

        const hashedCode = hashVerificationCode(code);

        if (hashedCode !== user.emailVerificationCode) {
            return res.status(400).json({
                message: "Invalid verification code."
            });
        }

        // Verification successful
        user.isEmailVerified = true;
        user.emailVerificationCode = undefined;
        user.emailVerificationExpires = undefined;

        await user.save();

        return res.status(200).json({
            message: "Email verified successfully.",
            token: generateToken(user),
            user: {
                id: user._id,
                firstname: user.firstname,
                lastname: user.lastname,
                email: user.email,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
                onboardingCompleted: user.onboardingCompleted
            }
        });

    } catch (error) {
     console.error(
    "Verification email error:",
    emailError instanceof Error
        ? emailError.message
        : emailError
);
        return res.status(500).json({
            message: "An error occurred while verifying your email."
        });
    }
};
export const deleteCurrentUser = async ( req, res ) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        message: "Authentication required.",
      });
      return;
    }

    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      res.status(404).json({
        message: "User account not found.",
      });
      return;
    }

    res.status(200).json({
      message: "Your account has been deleted successfully.",
    });
  } catch (error) {
    console.error("Delete account error:", error);

    res.status(500).json({
      message: "Failed to delete account.",
    });
  }
};
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "All password fields are required.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New passwords do not match.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from your current password.",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        message: "Your account does not have a password. Please use Google sign-in.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Current password is incorrect.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    return res.status(200).json({
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);

    return res.status(500).json({
      message: "An error occurred while changing your password.",
    });
  }
};

export const retriveProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select(
      "firstname lastname email role publicProfile"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.role !== "propertyOwner") {
      return res.status(403).json({
        message: "Only property owners can access this profile",
      });
    }

    // Generate a slug if the owner doesn't already have one.
    if (!user.publicProfile?.slug) {
      const baseSlug = `${user.firstname}-${user.lastname}`
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      let slug = baseSlug || "property-owner";
      let counter = 1;

      // Ensure the slug is unique.
      while (
        await User.exists({
          "publicProfile.slug": slug,
          _id: { $ne: user._id },
        })
      ) {
        slug = `${baseSlug || "property-owner"}-${counter}`;
        counter++;
      }

      user.publicProfile = {
        ...(user.publicProfile?.toObject?.() || {}),
        slug,
        isPublic: user.publicProfile?.isPublic ?? true,
        bio: user.publicProfile?.bio || "",
      };

      await user.save();
    }

    const publicUrl = user.publicProfile?.slug
      ? `${process.env.CLIENT_URL}/owner/${user.publicProfile.slug}`
      : null;

    return res.status(200).json({
      message: "Public profile retrieved successfully",
      profile: {
        firstname: user.firstname,
        lastname: user.lastname,
        publicProfile: user.publicProfile,
        publicUrl,
      },
    });
  } catch (error) {
    console.error("Retrieve profile error:", error);

    return res.status(500).json({
      message: "Failed to retrieve public profile",
    });
  }
};
