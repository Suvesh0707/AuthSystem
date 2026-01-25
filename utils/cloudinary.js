import { v2 as cloudinary } from "cloudinary";

let configured = false;

function initCloudinary() {
  if (!configured) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    console.log("Cloudinary Init - Received values:");
    console.log("  cloud_name:", cloudName);
    console.log("  api_key:", apiKey ? apiKey.substring(0, 5) + "..." : "undefined");
    console.log("  api_secret:", apiSecret ? apiSecret.substring(0, 5) + "..." : "undefined");

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });

    configured = true;
    console.log("✓ Cloudinary configured");
  }

  return cloudinary;
}

// Initialize on first access
export default new Proxy(cloudinary, {
  get(target, prop) {
    initCloudinary();
    return Reflect.get(target, prop);
  },
});
