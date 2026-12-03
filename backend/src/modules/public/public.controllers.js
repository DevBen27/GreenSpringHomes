import Property from "../models/Property.js";
import PropertyOwnerProfile from "../models/PropertyOwnerProfile.js";
import User from "../models/Users.js";

export const getPublicOwnerProfile = async (req, res) => {
  try {
    const { slug } = req.params;

    // Find the property owner
    const owner = await User.findOne({
      "publicProfile.slug": slug.toLowerCase(),
      role: "propertyOwner",
      isActive: true,
    }).select("firstname lastname publicProfile contactVisibility");

    if (!owner) {
      return res.status(404).json({
        message: "Property owner profile not found",
      });
    }

    // Check public profile visibility
    if (!owner.publicProfile?.isPublic) {
      return res.status(404).json({
        message: "This property owner's profile is unavailable",
      });
    }

    // Retrieve the owner's additional profile information
    const ownerProfile = await PropertyOwnerProfile.findOne({
      user: owner._id,
    }).select("phone location bio");

    // Retrieve only verified and active properties belonging to this owner
    const properties = await Property.find({
      owner: owner._id,
      status: "active",
      verificationStatus: "verified",
    })
      .select(
        "title description propertyType listingType price bedrooms bathrooms location images video status verificationStatus isFeatured priority createdAt"
      )
      .sort({ isFeatured: -1, priority: -1, createdAt: -1 })
      .lean();

    // Public owner information
    const publicOwner = {
      firstname: owner.firstname,
      lastname: owner.lastname,
      slug: owner.publicProfile.slug,
      bio: ownerProfile?.bio || owner.publicProfile.bio || "",
      location: ownerProfile?.location || "",
      ...(owner.contactVisibility && {
        phone: ownerProfile?.phone || null,
      }),
    };

    return res.status(200).json({
      message: "Property owner's public profile retrieved successfully",
      owner: publicOwner,
      properties,
      totalProperties: properties.length,
    });

  } catch (error) {
    console.error("Get public owner profile error:", error);

    return res.status(500).json({
      message: "Failed to retrieve property owner's profile",
    });
  }
};
