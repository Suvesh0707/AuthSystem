import asyncHandler from "express-async-handler";
import Perfume from "../models/perfume.model.js";
import cloudinary from "../utils/cloudinary.js";
import fs from "fs";
import path from "path";

/* =========================
   ADD PERFUME (ADMIN)
========================= */
export const addPerfume = asyncHandler(async (req, res) => {
  const { name, price, fragrance, intensity, volume, stock, description, inspiredBy, isActive = true } = req.body;

  // Validate required fields
  if (!name || !price || !fragrance || !intensity || !volume || !stock) {
    return res.status(400).json({ 
      success: false, 
      message: "Please fill all required fields" 
    });
  }

  // Validate images
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ 
      success: false, 
      message: "Please upload at least one image" 
    });
  }

  // Upload images to Cloudinary
  const images = [];
  try {
    for (const file of req.files) {
      try {
        const result = await cloudinary.uploader.upload(file.path, { 
          folder: "perfumes",
          resource_type: "auto"
        });
        images.push(result.secure_url);
        
        // Delete local file after upload
        fs.unlinkSync(file.path);
      } catch (uploadError) {
        console.error("Cloudinary upload error:", uploadError);
        throw new Error(`Failed to upload image: ${uploadError?.message || 'Unknown error'}`);
      }
    }
  } catch (error) {
    // Clean up any uploaded files
    req.files.forEach(file => {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (e) {
          console.error("Error deleting file:", e);
        }
      }
    });
    return res.status(500).json({ 
      success: false, 
      message: error?.message || "Error uploading images" 
    });
  }

  const perfume = await Perfume.create({
    name,
    price,
    fragrance,
    intensity,
    volume,
    stock,
    description,
    inspiredBy,
    images,
    isActive,
    createdBy: req.user._id,
  });

  return res.status(201).json({ success: true, perfume });
});



/* =========================
   UPDATE PERFUME (ADMIN)
========================= */
export const updatePerfume = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    return res.status(400).json({ 
      success: false, 
      message: "Perfume ID is required" 
    });
  }

  const perfume = await Perfume.findById(id);

  if (!perfume) {
    return res.status(404).json({ 
      success: false, 
      message: "Perfume not found" 
    });
  }

  const {
    name,
    price,
    fragrance,
    intensity,
    volume,
    stock,
    description,
    inspiredBy,
    isActive,
  } = req.body;

  // Validate price if provided
  if (price !== undefined && (isNaN(price) || price < 0)) {
    return res.status(400).json({ 
      success: false, 
      message: "Price must be a valid positive number" 
    });
  }

  // Validate stock if provided
  if (stock !== undefined && (isNaN(stock) || stock < 0)) {
    return res.status(400).json({ 
      success: false, 
      message: "Stock must be a valid positive number" 
    });
  }

  // Validate volume if provided
  if (volume !== undefined && (isNaN(volume) || volume < 0)) {
    return res.status(400).json({ 
      success: false, 
      message: "Volume must be a valid positive number" 
    });
  }

  // Update fields if provided (only non-empty values)
  if (name && name.trim()) perfume.name = name;
  if (price !== undefined && price > 0) perfume.price = price;
  if (fragrance) perfume.fragrance = fragrance;
  if (intensity) perfume.intensity = intensity;
  if (volume !== undefined && volume > 0) perfume.volume = volume;
  if (stock !== undefined && stock >= 0) perfume.stock = stock;
  if (description) perfume.description = description;
  if (inspiredBy) perfume.inspiredBy = inspiredBy;
  if (isActive !== undefined) perfume.isActive = isActive;

  // Handle image upload if images exist
  if (req.files && req.files.length > 0) {
    try {
      const uploadedImages = [];
      for (const file of req.files) {
        try {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: "perfumes",
            resource_type: "auto"
          });
          uploadedImages.push(result.secure_url);
          
          // Delete local file after upload
          fs.unlinkSync(file.path);
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError);
          throw new Error(`Failed to upload image: ${uploadError?.message || 'Unknown error'}`);
        }
      }
      perfume.images = uploadedImages;
    } catch (error) {
      // Clean up any uploaded files
      if (req.files) {
        req.files.forEach(file => {
          if (fs.existsSync(file.path)) {
            try {
              fs.unlinkSync(file.path);
            } catch (e) {
              console.error("Error deleting file:", e);
            }
          }
        });
      }
      return res.status(500).json({ 
        success: false, 
        message: error?.message || "Error uploading images" 
      });
    }
  }

  await perfume.save();

  return res.json({
    success: true,
    perfume,
  });
});


/* =========================
   DELETE PERFUME (ADMIN)
========================= */
export const deletePerfume = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const perfume = await Perfume.findById(id);
  if (!perfume) {
    res.status(404);
    throw new Error("Perfume not found");
  }

  await perfume.deleteOne();

  res.json({
    success: true,
    message: "Perfume deleted successfully",
  });
});

/* =========================
   GET ALL PERFUMES (USER)
========================= */
export const getAllPerfumes = asyncHandler(async (req, res) => {
  const perfumes = await Perfume.find({ isActive: true }).sort({ createdAt: -1 });
  res.json({
    success: true,
    perfumes,
  });
});

/* =========================
   GET SINGLE PERFUME (USER)
========================= */
export const getPerfumeById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const perfume = await Perfume.findById(id);

  if (!perfume || !perfume.isActive) {
    res.status(404);
    throw new Error("Perfume not found");
  }

  res.json({
    success: true,
    perfume,
  });
});

/* =========================
   TRENDING PERFUMES (TOP SOLD)
========================= */
export const getTrendingPerfumes = asyncHandler(async (req, res) => {
  const perfumes = await Perfume.find({ isActive: true })
    .sort({ sold: -1 })
    .limit(4);

  res.json({
    success: true,
    perfumes,
  });
});
