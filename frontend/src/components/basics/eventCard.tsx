import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { AlertCircle, Calendar, CalendarX, Clock, MapPin, Plus, RefreshCw, Share2, Ticket, Users } from 'lucide-react';
import toast from 'react-hot-toast';

import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import EventModal from './EventModal';
import eventService, { type EventStatus, type RawEventProps } from '../../services/event/eventService';
import { getErrorMessage } from '../../lib/apiError';
import { cn } from '../../lib/utils';

type EventTab = 'upcoming' | 'tickets' | 'hosting' | 'past';

const TABS: Array<{ value: EventTab; label: string; empty: string }> = [
  { value: 'upcoming', label: 'Upcoming', empty: 'No upcoming events right now. Check back soon or host your own.' },
  { value: 'tickets', label: 'My tickets', empty: "You haven't booked any events yet." },
  { value: 'hosting', label: 'Hosting', empty: "You haven't created any events yet." },
  { value: 'past', label: 'Past', empty: 'No past events to show.' },
];

type EventType = 'Conference' | 'Concert' | 'Workshop' | 'Exhibition' | 'Meetup' | 'Party';

export interface EventProps {
  id?: string;
  user_id?: string;
  status?: EventStatus;
  rejectionReason?: string;
  eventTitle: string;
  userName: string;
  userImage: string;
  eventDescription: string;
  eventType: EventType;
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime?: string;
  eventVisibility: 'Public' | 'Private';
  venueName: string;
  venueAddress?: string;
  city: string;
  tickets: Array<{ type: string; price: number; quantity: number }>;
  ageRestriction: boolean;
  mainBanner: string;
  promotionalImage?: string;
  createdAt?: string;
  updatedAt?: string;
  attendees: number;
}

/** Maps the API shape to what the cards and the details modal render. */
export const toEventProps = (event: RawEventProps): EventProps => ({
  id: event.id,
  user_id: event.user_id,
  status: event.status,
  rejectionReason: event.rejectionReason,
  userName: event.userName || 'Event host',
  userImage: event.userImage || '',
  eventTitle: event.title || 'Untitled event',
  eventDescription: event.description || '',
  eventType: event.type as EventType,
  startDate: new Date(event.startDate),
  startTime: event.startTime || '',
  endingDate: new Date(event.endingDate),
  endingTime: event.endingTime || '',
  eventVisibility: event.eventVisibility || 'Public',
  venueName: event.venueName || 'TBA',
  venueAddress: event.venueAddress,
  city: event.city || '',
  tickets: event.tickets || [],
  ageRestriction: Boolean(event.ageRestriction),
  mainBanner: event.mainBanner || '',
  promotionalImage: event.promotionalImage,
  attendees: event.attendees || 0,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const STATUS_BADGE: Record<EventStatus, { label: string; className: string }> = {
  pending: { label: 'In review', className: 'bg-amber-500 text-white' },
  approve: { label: 'Live', className: 'bg-emerald-600 text-white' },
  rejected: { label: 'Rejected', className: 'bg-destructive text-white' },
  cancelled: { label: 'Cancelled', className: 'bg-muted-foreground text-white' },
  completed: { label: 'Ended', className: 'bg-slate-700 text-white' },
};

const loaders: Record<EventTab, () => Promise<RawEventProps[]>> = {
  upcoming: () => eventService.getEvents('upcoming'),
  tickets: () => eventService.getPaidEvents(),
  hosting: () => eventService.getCreatedByUserEvents(),
  past: () => eventService.getEvents('past'),
};

function EventCardSkeleton() {
  return <Card className="h-80 animate-pulse rounded-2xl border-0 bg-muted" />;
}

interface EventCardProps {
  event: EventProps;
  showStatus: boolean;
  onOpen: (id: string) => void;
}

function EventCard({ event, showStatus, onOpen }: EventCardProps) {
  const { id, status } = event;
  const minPrice = event.tickets.length ? Math.min(...event.tickets.map((ticket) => ticket.price)) : 0;
  const ended = status === 'completed';
  const badge = status ? STATUS_BADGE[status] : null;

  const share = async (clickEvent: MouseEvent) => {
    clickEvent.stopPropagation();
    if (!id) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/events?eventId=${encodeURIComponent(id)}`);
      toast.success('Event link copied');
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => id && onOpen(id)}
      onKeyDown={(keyEvent) => keyEvent.key === 'Enter' && id && onOpen(id)}
      className="group relative h-80 cursor-pointer overflow-hidden rounded-2xl border border-border/60 p-0 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div
        className={cn(
          'absolute inset-0 bg-muted bg-cover bg-center transition-transform duration-700 group-hover:scale-105',
          ended && 'grayscale'
        )}
        style={event.mainBanner ? { backgroundImage: `url(${event.mainBanner})` } : undefined}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/10" />

      <div className="absolute left-4 top-4 z-10 flex size-14 flex-col items-center justify-center rounded-xl bg-card shadow-lg">
        <span className="text-[11px] font-semibold uppercase text-muted-foreground">{format(event.startDate, 'MMM')}</span>
        <span className="text-xl font-bold leading-none">{format(event.startDate, 'd')}</span>
      </div>

      <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-1.5">
        {showStatus && badge && <Badge className={cn('shadow-md', badge.className)}>{badge.label}</Badge>}
        <Badge variant="secondary" className="bg-card text-foreground shadow-md">
          {event.eventType}
        </Badge>
        <Badge variant="outline" className="gap-1 bg-card text-foreground shadow-md">
          <Ticket className="size-3" /> {minPrice > 0 ? `From ₹${minPrice}` : 'Free'}
        </Badge>
        {event.ageRestriction && <Badge variant="destructive">18+</Badge>}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 p-4 text-white">
        <h3 className="line-clamp-1 text-lg font-bold">{event.eventTitle}</h3>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/85">
          <span className="flex items-center gap-1">
            <Calendar className="size-3.5" /> {format(event.startDate, 'EEE, MMM d, yyyy')}
          </span>
          {event.startTime && (
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" /> {event.startTime}
            </span>
          )}
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{[event.venueName, event.city].filter(Boolean).join(', ')}</span>
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5" /> {event.attendees} attending
          </span>
        </div>

        {showStatus && status === 'rejected' && event.rejectionReason && (
          <p className="line-clamp-2 rounded-lg bg-destructive/80 px-2 py-1 text-xs">Reason: {event.rejectionReason}</p>
        )}
        {showStatus && status === 'pending' && (
          <p className="text-xs text-amber-200">Waiting for admin approval before it goes live.</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 border-none bg-card/90 text-foreground hover:bg-card"
            onClick={share}
            aria-label="Copy event link"
            disabled={status !== 'approve' && status !== 'completed'}
          >
            <Share2 />
          </Button>
          <Button type="button" size="sm" className="h-8 px-4">
            {ended ? 'View recap' : 'View details'}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export const EventGallery = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<EventTab>('upcoming');
  const [events, setEvents] = useState<EventProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventProps | null>(null);

  const load = useCallback(async (tab: EventTab) => {
    setIsLoading(true);
    setError(null);
    try {
      const raw = await loaders[tab]();
      setEvents(raw.map(toEventProps));
    } catch (err) {
      setEvents([]);
      setError(getErrorMessage(err, "Couldn't load events."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(activeTab);
  }, [activeTab, load]);

  const openEvent = useCallback(
    async (id: string) => {
      const cached = events.find((event) => event.id === id) ?? null;
      try {
        setSelectedEvent(toEventProps(await eventService.getEventById(id)));
      } catch (err) {
        if (cached) setSelectedEvent(cached);
        else toast.error(getErrorMessage(err, 'This event is no longer available.'));
      }
    },
    [events]
  );

  // Deep links: /events?eventId=...
  const deepLinkEventId = searchParams.get('eventId');
  useEffect(() => {
    if (!deepLinkEventId) return;
    void openEvent(deepLinkEventId);
    const next = new URLSearchParams(searchParams);
    next.delete('eventId');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkEventId]);

  const tabCopy = TABS.find((tab) => tab.value === activeTab) ?? TABS[0];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Events"
        description="Discover meetups, pitch nights and workshops, or host your own."
        actions={
          <Button onClick={() => navigate('/event-create')}>
            <Plus /> Host an event
          </Button>
        }
      />

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as EventTab)}>
        <TabsList className="grid h-auto w-full grid-cols-4 sm:w-auto sm:inline-grid">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="px-2 text-xs sm:px-4 sm:text-sm">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<AlertCircle className="size-6 text-destructive" />}
          title="Something went wrong"
          description={error}
          action={
            <Button variant="outline" onClick={() => void load(activeTab)}>
              <RefreshCw /> Try again
            </Button>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState icon={<CalendarX className="size-6" />} title="No events found" description={tabCopy.empty} />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} showStatus={activeTab === 'hosting' || activeTab === 'tickets'} onOpen={openEvent} />
          ))}
        </div>
      )}

      <EventModal event={selectedEvent} isOpen={selectedEvent !== null} onClose={() => setSelectedEvent(null)} />
    </div>
  );
};

export default EventGallery;
