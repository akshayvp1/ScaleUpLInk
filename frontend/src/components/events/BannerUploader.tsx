import { useRef, useState, type ChangeEvent } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { uploadMedia } from "../../lib/media";

interface BannerUploaderProps {
  id: string;
  label: string;
  helperText: string;
  value: string;
  onChange: (url: string) => void;
  /** Lets the parent block submission while an upload is in flight. */
  onUploadingChange?: (uploading: boolean) => void;
  /** Name used in the upload-failure toast, e.g. "main banner". */
  uploadName?: string;
  folder?: string;
  hasError?: boolean;
  errorMessage?: string;
}

/** Image picker that uploads to Cloudinary and shows a replace/remove preview. */
export function BannerUploader({
  id,
  label,
  helperText,
  value,
  onChange,
  onUploadingChange,
  uploadName = "image",
  folder = "scaleuplink/events",
  hasError,
  errorMessage,
}: BannerUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const setUploading = (uploading: boolean) => {
    setIsUploading(uploading);
    onUploadingChange?.(uploading);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset so choosing the same file again (e.g. after Remove) still fires onChange.
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadMedia(file, { folder });
      onChange(uploaded.url);
    } catch {
      toast.error(`Failed to upload ${uploadName}`);
    } finally {
      setUploading(false);
    }
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {value && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Uploaded
          </span>
        )}
      </div>

      <input ref={inputRef} id={id} type="file" className="hidden" accept="image/*" onChange={handleFileChange} />

      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-border">
          <div className="flex aspect-video w-full items-center justify-center bg-muted">
            <img src={value} alt={`${label} preview`} className="h-full w-full object-cover" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/30 opacity-100 transition-colors duration-200 group-hover:bg-black/40 md:bg-black/0 md:opacity-0 md:group-hover:opacity-100">
            <Button type="button" variant="secondary" size="sm" onClick={openPicker} disabled={isUploading}>
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Replace
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={() => onChange("")} disabled={isUploading}>
              <X className="mr-1.5 h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          disabled={isUploading}
          className={`flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors duration-200 ${
            hasError ? "border-destructive/60 bg-destructive/5" : "border-border hover:border-primary/50 hover:bg-accent/40"
          } disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <p className="text-sm font-medium text-muted-foreground">Uploading...</p>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <ImageIcon className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Click to upload</p>
              <p className="text-xs text-muted-foreground">{helperText}</p>
            </>
          )}
        </button>
      )}

      {hasError && !value && errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
    </div>
  );
}

export default BannerUploader;
