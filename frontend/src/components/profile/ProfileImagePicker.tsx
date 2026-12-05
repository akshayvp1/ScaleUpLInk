import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "react-hot-toast";
import { UploadCloud } from "lucide-react";

import { uploadMedia } from "../../lib/media";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface ProfileImagePickerProps {
  src?: string;
  onUploaded: (url: string) => void;
}

/** Round profile photo that uploads a replacement when clicked. */
export function ProfileImagePicker({ src, onUploaded }: ProfileImagePickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  // Tracks which URL failed so a newly uploaded image is shown again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const pickFile = () => fileInputRef.current?.click();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image size should be less than 5MB");
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadMedia(file, { folder: "scaleuplink/profile" });
      onUploaded(uploaded.url);
      toast.success("Profile image uploaded successfully!");
    } catch (error) {
      console.error("Image upload error:", error);
      toast.error("Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex justify-center mb-6 md:mb-0">
      <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFile} className="hidden" />
      {src && failedSrc !== src ? (
        <div className="relative">
          <img
            src={src}
            alt="Profile"
            className="w-40 h-40 rounded-full object-cover border-2 border-border cursor-pointer"
            onError={() => setFailedSrc(src)}
            onClick={pickFile}
          />
          <span className="absolute bottom-2 right-2 bg-muted text-foreground text-xs px-2 py-1 rounded">
            {isUploading ? "Uploading..." : "Change"}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={pickFile}
          disabled={isUploading}
          className="w-40 h-40 rounded-full border-2 border-dashed border-border bg-muted flex flex-col items-center justify-center hover:bg-muted/80"
        >
          {isUploading ? (
            <UploadCloud className="w-12 h-12 text-muted-foreground animate-spin" />
          ) : (
            <>
              <UploadCloud className="w-12 h-12 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Upload Photo</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

export default ProfileImagePicker;
