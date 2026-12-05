import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Dialog, DialogContent } from '../../components/ui/dialog';
import ShareEventModal from '../chat/ShareEventModal';
import { useAppSelector } from '../../redux/hooks';
import { EventHero } from '../events/modal/EventHero';
import { EventModalToolbar, type EventModalTab } from '../events/modal/EventModalToolbar';
import { EventDetailsTab } from '../events/modal/EventDetailsTab';
import { EventSeatsTab } from '../events/modal/EventSeatsTab';
import { useEventSeats } from '../events/modal/useEventSeats';
import { getBookingBlockedReason, type EventModalEvent } from '../events/modal/eventModalUtils';

interface EventModalProps {
  event: EventModalEvent | null;
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: string | null;
}

const EventModal: React.FC<EventModalProps> = ({ event, isOpen, onClose, currentUserId = null }) => {
  const [activeTab, setActiveTab] = useState<EventModalTab>('details');
  const [isShareOpen, setIsShareOpen] = useState(false);

  const reduxUserId = useAppSelector((state) => state.auth.user?._id ?? state.auth.user?.id ?? null);
  const viewerId = currentUserId ?? reduxUserId;
  const bookingBlockedReason = event ? getBookingBlockedReason(event) : null;

  // Seats are fetched only while the seats tab is open, so we don't hit the
  // API for every event card the user glances at.
  const { seats, isLoadingSeats, isHolding, refreshSeats, continueToPayment } = useEventSeats({
    event,
    active: activeTab === 'seats' && !bookingBlockedReason,
    onClose,
  });

  useEffect(() => {
    if (event) setActiveTab('details');
  }, [event]);

  if (!event) return null;

  const handleOpenShareToChat = () => {
    if (!event.id) {
      toast.error('This event cannot be shared yet.');
      return;
    }
    setIsShareOpen(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="flex h-full max-h-[100dvh] w-full flex-col overflow-hidden rounded-2xl border-border bg-card p-0 shadow-float sm:max-w-3xl md:h-5/6 md:max-w-4xl md:flex-row lg:max-w-6xl">
          <EventHero event={event} onClose={onClose} />

          <div className="flex min-h-0 w-full flex-1 flex-col md:h-full md:w-3/5 md:flex-none">
            <EventModalToolbar
              event={event}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              bookingBlocked={!!bookingBlockedReason}
              onSendToChat={handleOpenShareToChat}
            />

            <div className="flex-grow overflow-y-auto p-6">
              {activeTab === 'details' ? (
                <EventDetailsTab event={event} seats={seats} onOpenProfile={onClose} />
              ) : (
                <EventSeatsTab
                  event={event}
                  bookingBlockedReason={bookingBlockedReason}
                  seats={seats}
                  isLoadingSeats={isLoadingSeats}
                  isHolding={isHolding}
                  viewerId={viewerId}
                  onContinue={continueToPayment}
                  onRefreshSeats={refreshSeats}
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {isShareOpen && event.id && (
        <ShareEventModal
          event={{
            id: event.id,
            title: event.eventTitle,
            image: event.mainBanner,
            startDate: event.startDate,
            startTime: event.startTime,
            venue: event.venueName,
            city: event.city,
          }}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </>
  );
};

export default EventModal;
