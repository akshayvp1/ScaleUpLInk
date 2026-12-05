import { getAttachmentName } from "../../utils/fileAttachment";
import { FileCard, VideoCard } from "./message/AttachmentCards";
import { AudioMessage } from "./message/AudioMessage";
import { Caption } from "./message/Caption";
import { ImageMessage } from "./message/ImageMessage";
import type { MessageContentData } from "./message/messageFormat";
import { EventCard, PostCard } from "./message/SharedCards";

interface MessageContentProps {
  message: MessageContentData;
  isMe: boolean;
}

export default function MessageContent({ message, isMe }: MessageContentProps) {
  const type = message.type ?? "text";
  const { fileUrl } = message;

  if (type === "sticker") {
    return (
      <div className="flex items-center justify-center px-2 py-1">
        <span className="text-5xl leading-none" role="img" aria-label="Sticker">
          {message.text}
        </span>
      </div>
    );
  }

  if (type === "event" && message.eventId) return <EventCard message={message} isMe={isMe} />;
  if (type === "post" && message.postId) return <PostCard message={message} isMe={isMe} />;

  if (type === "audio" && fileUrl) {
    const name = getAttachmentName(message.fileName, "Audio");
    return (
      <div className="space-y-1">
        <AudioMessage src={fileUrl} name={name} duration={message.duration} isMe={isMe} isVoice={/^voice message/i.test(name)} />
        <Caption text={message.text} />
      </div>
    );
  }

  if (type === "image" && fileUrl) {
    return <ImageMessage fileUrl={fileUrl} fileName={message.fileName} text={message.text} />;
  }

  if ((type === "video" || type === "file") && fileUrl) {
    const Card = type === "video" ? VideoCard : FileCard;
    return (
      <Card
        fileUrl={fileUrl}
        fileName={message.fileName}
        fileSize={message.fileSize}
        mimeType={message.mimeType}
        text={message.text}
        isMe={isMe}
      />
    );
  }

  return <p className="whitespace-pre-wrap">{message.text}</p>;
}
