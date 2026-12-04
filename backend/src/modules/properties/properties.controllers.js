import { uploadToCloudinary } from "../../utils/uploadToCloudinary.js";
import Property from "../models/Property.js";
import mongoose from "mongoose";
import { deleteFromCloudinary } from "../../utils/deleteFromCloudinary.js";
import { v2 as cloudinary } from "cloudinary";
const MAX_IMAGES = 5;
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const NO_ROOMS = ["land", "car", "other"];

// Best-effort cleanup: a failed delete should never fail the whole update
const destroyAsset = async (publicId, resourceType = "image") => {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  } catch (error) {
    console.error(`Failed to delete Cloudinary ${resourceType}:`, publicId, error);
  }
};


export async function addProperty(req, res) {
  try {
    const { title, description, propertyType, listingType, price, bedrooms, bathrooms, location, } = req.body;

    const images = req.files?.images || [];
    const video = req.files?.video?.[0] || null;

    // Make sure at least one image was uploaded
    if (images.length === 0) {
      return res.status(400).json({
        message: "Please upload at least one property image.",
      });
    }

    // Upload all images to Cloudinary
    const uploadedImages = await Promise.all(
      images.map((file) =>
        uploadToCloudinary(
          file.buffer,
          "greenspringhomes/properties"
        )
      )
    );

    // Extract image URLs and public IDs
    const imageUrls = uploadedImages.map((image) => ({
      url: image.secure_url,
      publicId: image.public_id,
    }));

    // Upload video to Cloudinary if provided
    let videoData = null;

    if (video) {
      const uploadedVideo = await uploadToCloudinary(
        video.buffer,
        "greenspringhomes/videos",
        "video"
      );

      videoData = {
        url: uploadedVideo.secure_url,
        publicId: uploadedVideo.public_id,
      };
    }

    // Create property
    const property = new Property({
      owner: req.user.id,
      title,
      description,
      propertyType,
      listingType,
      price,
      bedrooms,
      bathrooms,
      location,
      images: imageUrls,
      video: videoData,
      status: "active",
      verificationStatus: "pending",
    });

    await property.save();

    return res.status(201).json({
      message: "Property added successfully.",
      property,
    });

  } catch (error) {
    console.error("ADD PROPERTY ERROR:", error);

    return res.status(500).json({
      message: "Unable to add property.",
      error: error.message,
    });
  }
}


export async function getProperties(req, res) {
  try {
    const userId = req.user.id;
    const properties = await Property.find({
      owner: userId
    });

    return res.status(200).json({
      success: true,
      count: properties.length,
      properties
    });

  } catch (error) {
    console.error("Get properties error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get properties"
    });
  }
}

export async function getAllProperties(req, res) {
  try {
    const properties = await Property.find();

    return res.status(200).json({
      success: true,
      count: properties.length,
      properties,
    });
  } catch (error) {
    console.error("Get all properties error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get all properties",
    });
  }
}
export const getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property ID",
      });
    }

    // Fetch property and populate owner information
    const property = await Property.findById(id).populate(
      "owner",
      "firstname lastname phoneNumber whatsappNumber contactVisibility"
    );

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    // Convert Mongoose document to plain object
    const propertyData = property.toObject();

    // Protect owner's private contact information
    if (propertyData.owner) {
      const owner = propertyData.owner;

      propertyData.owner = {
        _id: owner._id,
        firstname: owner.firstname,
        lastname: owner.lastname,

        // Only expose contact details if visibility is enabled
        phoneNumber:
          owner.contactVisibility === true
            ? owner.phoneNumber ?? null
            : null,

        whatsappNumber:
          owner.contactVisibility === true
            ? owner.whatsappNumber ?? null
            : null,
      };
    }

    return res.status(200).json({
      success: true,
      property: propertyData,
    });
  } catch (error) {
    console.error("Get property by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve property",
    });
  }
};

export async function deleteProperty(req, res) {
  try {
    const { id } = req.params;

    // Validate property ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid property ID",
      });
    }

    // Find property
    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found",
      });
    }

    // Check ownership
    if (property.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        message: "You are not authorized to delete this property",
      });
    }

    const images = property.images || [];
    const video = property.video;

    // Validate image public IDs
    if (images.some((image) => !image.publicId)) {
      return res.status(409).json({
        message: "Some images are missing Cloudinary public IDs",
      });
    }

    // Validate video public ID if a video exists
    if (video?.url && !video.publicId) {
      return res.status(409).json({
        message: "Property video is missing its Cloudinary public ID",
      });
    }

    // Prepare Cloudinary deletion tasks
    const deletionTasks = [
      ...images.map((image) =>
        deleteFromCloudinary(image.publicId, "image")
      ),
    ];

    if (video?.publicId) {
      deletionTasks.push(
        deleteFromCloudinary(video.publicId, "video")
      );
    }

    // Delete all media from Cloudinary
    const results = await Promise.allSettled(deletionTasks);

    // Check deletion results
    const failed = results.some(
      (result) =>
        result.status === "rejected" ||
        !["ok", "not found"].includes(result.value?.result)
    );

    if (failed) {
      console.error("CLOUDINARY DELETE RESULTS:", results);

      return res.status(502).json({
        message: "Some property media could not be deleted. Please retry.",
      });
    }

    // Delete property from MongoDB
    await Property.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Property, images and video deleted successfully",
    });

  } catch (error) {
    console.error("DELETE PROPERTY ERROR:", error);

    return res.status(500).json({
      message: "Unable to delete property",
    });
  }
}

export const searchProperties = async (req, res) => {
  try {
    const { location, propertyType, maxPrice } = req.query;

    const filter = {
      status: "active",
    };

    // Search across location fields
    if (typeof location === "string" && location.trim()) {
      const escapedLocation = location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const locationRegex = new RegExp(escapedLocation, "i");

      filter.$or = [
        { "location.state": locationRegex },
        { "location.city": locationRegex },
        { "location.area": locationRegex },
        { "location.address": locationRegex },
      ];
    }

    // Filter by property type
    if (typeof propertyType === "string" && propertyType.trim()) {
      filter.propertyType = propertyType.trim().toLowerCase();
    }

    // Filter by maximum budget
    if (maxPrice !== undefined && maxPrice !== "") {
      const price = Number(maxPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          message: "Invalid maximum price",
        });
      }

      filter.price = { $lte: price };
    }

    const properties = await Property.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Search completed successfully",
      count: properties.length,
      properties,
    });
  } catch (error) {
    console.error("PROPERTY SEARCH ERROR:", error);

    return res.status(500).json({
      message: "Unable to search properties",
    });
  }
};


export const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid property ID",
      });
    }

    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).json({
        message: "Property not found",
      });
    }

    // Verify ownership
    if (property.owner.toString() !== userId.toString()) {
      return res.status(403).json({
        message: "You are not authorized to update this property",
      });
    }

    // With upload.fields(), files arrive as { images: [...], video: [...] }
    const newImages = req.files?.images || [];
    const newVideo = req.files?.video?.[0] || null;
    const removeVideo = req.body.removeVideo === "true";

    // ---- Validate uploads BEFORE touching the database or Cloudinary ----
    if (property.images.length + newImages.length > MAX_IMAGES) {
      return res.status(400).json({
        message: `A property can have a maximum of ${MAX_IMAGES} images.`,
      });
    }

    if (newVideo && !ALLOWED_VIDEO_TYPES.includes(newVideo.mimetype)) {
      return res.status(400).json({
        message: "Please upload an MP4, WebM or MOV video.",
      });
    }

    // ---- Text fields ----
    const allowedFields = [
      "title",
      "description",
      "propertyType",
      "listingType",
      "price",
      "bedrooms",
      "bathrooms",
      "location",
    ];

    for (const field of allowedFields) {
      if (req.body[field] === undefined) {
        continue;
      }

      if (field === "location") {
        try {
          const location =
            typeof req.body.location === "string"
              ? JSON.parse(req.body.location)
              : req.body.location;

          if (
            !location ||
            typeof location !== "object" ||
            Array.isArray(location)
          ) {
            return res.status(400).json({
              message: "Location must be a valid object",
            });
          }

          property.location = {
            ...property.location.toObject(),
            ...location,
          };
        } catch {
          return res.status(400).json({
            message: "Invalid location JSON",
          });
        }

        continue;
      }

      property[field] = req.body[field];
    }

    // Types without rooms shouldn't keep stale bedroom/bathroom counts
    if (NO_ROOMS.includes(property.propertyType)) {
      property.bedrooms = undefined;
      property.bathrooms = undefined;
    }

    // ---- New images ----
    if (newImages.length) {
      const uploadedImages = await Promise.all(
        newImages.map((file) =>
          uploadToCloudinary(file.buffer, "greenspringhomes/properties")
        )
      );

      property.images.push(
        ...uploadedImages.map((image) => ({
          url: image.secure_url,
          publicId: image.public_id,
        }))
      );
    }

    // ---- Video: replace or remove ----
    const oldVideoPublicId = property.video?.publicId;

    if (newVideo) {
      // Upload the new one first so a failed upload never leaves the listing without a video
      const uploadedVideo = await uploadToCloudinary(
        newVideo.buffer,
        "greenspringhomes/videos",
        "video"
      );

      property.video = {
        url: uploadedVideo.secure_url,
        publicId: uploadedVideo.public_id,
      };

      await property.save();
      await destroyAsset(oldVideoPublicId, "video");
    } else if (removeVideo && oldVideoPublicId) {
      property.video = null;

      await property.save();
      await destroyAsset(oldVideoPublicId, "video");
    } else {
      await property.save();
    }

    return res.status(200).json({
      message: "Property updated successfully",
      property,
    });
  } catch (error) {
    console.error("Update property error:", error);

    return res.status(500).json({
      message: "Failed to update property",
    });
  }
};
