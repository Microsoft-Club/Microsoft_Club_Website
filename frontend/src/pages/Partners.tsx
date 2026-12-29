import { useEffect, useMemo, useRef, useState } from 'react';
import Seo from '../components/Seo';
import LoadState from '../components/board/LoadState';
import PixelButton from '../components/PixelButton';
import SearchFilter from '../components/SearchFilter';
import WindowCard from '../components/WindowCard';
import WindowControls from '../components/desktop/WindowControls';
import { useApiList } from '../hooks/useApiList';
import type { Collaboration } from '../services/api';
import { resolveImageUrl } from '../utils/image';
import { safeExternalUrl } from '../utils/url';

const TONES = ['blue', 'lime', 'yellow', 'coral'] as const;
const AUTO_SWIPE_INTERVAL_MS = 4000;
const DESCRIPTION_PREVIEW_LIMIT = 140;

const PartnerLogo = ({ partner }: { partner: Collaboration }) => {
  const [failed, setFailed] = useState(false);
  const logo = partner.logoUrl ? resolveImageUrl(partner.logoUrl) : '';

  if (!logo || failed) {
    return (
      <div
        className="grid h-24 w-24 shrink-0 place-items-center border-2 border-black bg-paper-2 shadow-retro"
        aria-label={`${partner.name} logo unavailable`}
      >
        <i className="icon-share-alt text-4xl text-blue" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden border-2 border-black bg-white shadow-retro">
      <img
        src={logo}
        alt={`${partner.name} logo`}
        loading="lazy"
        className="h-full w-full object-cover object-center"
        onError={() => setFailed(true)}
      />
    </div>
  );
};

const PartnerImageCarousel = ({ partner }: { partner: Collaboration }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<number>>(new Set());
  const images = (partner.images || [])
    .map((url) => resolveImageUrl(url))
    .filter(Boolean);
  const imageKey = (partner.images || []).join('\u0000');
  const isMulti = images.length > 1;

  useEffect(() => {
    setCurrentIndex(0);
    setFailedImages(new Set());
    scrollRef.current?.scrollTo({ left: 0 });
  }, [imageKey]);

  useEffect(() => {
    if (!isMulti || !scrollRef.current) return;
    const element = scrollRef.current;
    const interval = window.setInterval(() => {
      const next = (currentIndex + 1) % images.length;
      setCurrentIndex(next);
      element.scrollTo({
        left: element.clientWidth * next,
        behavior: 'smooth',
      });
    }, AUTO_SWIPE_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [currentIndex, isMulti, images.length]);

  const handleScroll = () => {
    if (!scrollRef.current || !isMulti) return;
    const index = Math.round(
      scrollRef.current.scrollLeft / scrollRef.current.clientWidth
    );
    setCurrentIndex(Math.min(index, images.length - 1));
  };

  const goToSlide = (index: number) => {
    if (!scrollRef.current) return;
    setCurrentIndex(index);
    scrollRef.current.scrollTo({
      left: scrollRef.current.clientWidth * index,
      behavior: 'smooth',
    });
  };

  if (!images.length) return null;

  return (
    <div className="relative mt-4 aspect-video w-full overflow-hidden border-2 border-black bg-white shadow-retro">
      <div
        ref={scrollRef}
        className={`flex h-full w-full ${isMulti ? 'overflow-x-auto scroll-snap-swipe' : ''}`}
        onScroll={handleScroll}
      >
        {images.map((src, index) => (
          <div
            key={`${src}-${index}`}
            className="relative h-full w-full flex-shrink-0"
            style={isMulti ? { scrollSnapAlign: 'start' } : undefined}
          >
            {failedImages.has(index) ? (
              <div className="grid h-full w-full place-items-center bg-paper-2">
                <i className="icon-share-alt text-4xl text-blue" aria-hidden="true" />
              </div>
            ) : (
              <img
                src={src}
                alt={`${partner.name} gallery image ${index + 1}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-center"
                onError={() =>
                  setFailedImages((current) => new Set(current).add(index))
                }
              />
            )}
          </div>
        ))}
      </div>
      {isMulti && (
        <>
          <div className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
            {currentIndex + 1} / {images.length}
          </div>
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-2">
            {images.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goToSlide(index)}
                className={`h-2 w-2 rounded-full border border-white/50 transition-all ${
                  index === currentIndex
                    ? 'scale-125 bg-white'
                    : 'bg-white/50 hover:bg-white/70'
                }`}
                aria-label={`Show ${partner.name} gallery image ${index + 1}`}
                aria-pressed={index === currentIndex}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const Partners = () => {
  const { items, status, retry } =
    useApiList<Collaboration>('/api/collaborations');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(
    () => new Set()
  );

  const partners = useMemo(
    () =>
      [...items].sort((a, b) => {
        const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
        const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
        if (orderA !== orderB) return orderA - orderB;
        return (b.date ? new Date(b.date).getTime() : 0) -
          (a.date ? new Date(a.date).getTime() : 0);
      }),
    [items]
  );
  const query = searchTerm.trim().toLowerCase();
  const filteredPartners = partners.filter((partner) =>
    [
      partner.name,
      partner.description || '',
      ...(partner.partneredEvents || []),
    ]
      .join(' ')
      .toLowerCase()
      .includes(query)
  );

  return (
    <div className="space-y-6">
      <Seo
        title="Partners"
        description="Organizations and collaborators who have worked with Microsoft Club GIKI."
        path="/partners"
      />

      <section className="win" aria-labelledby="partners-title">
        <div className="win-bar win-bar--yellow">
          <p className="win-title">partners.dir</p>
          <WindowControls />
        </div>
        <div className="win-body space-y-2">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center border-2 border-black bg-lime shadow-retro">
              <i className="icon-share-alt text-xl" aria-hidden="true" />
            </span>
            <h1 id="partners-title" className="m-0 font-display text-2xl font-bold">
              Our Partners
            </h1>
          </div>
          <p className="m-0 max-w-2xl text-sm leading-6">
            We’re grateful to the organizations and collaborators who support
            Microsoft Club GIKI and our community.
          </p>
          <SearchFilter
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search partners"
            label="Search partners"
            className="w-full !max-w-none"
          />
        </div>
      </section>

      {status !== 'ready' && (
        <section className="win">
          <LoadState
            status={status}
            isEmpty={false}
            what="partners"
            onRetry={retry}
          />
        </section>
      )}

      {status === 'ready' && filteredPartners.length === 0 && (
        <section className="win">
          <div className="win-bar win-bar--coral">
            <p className="win-title">partners — 0 results</p>
            <WindowControls />
          </div>
          <div className="win-body">
            <p className="m-0 text-sm">
              {partners.length === 0
                ? 'Partner information will appear here soon.'
                : 'No partners match your search.'}
            </p>
          </div>
        </section>
      )}

      {status === 'ready' && filteredPartners.length > 0 && (
        <div
          className="grid-layout"
          style={{ alignItems: 'stretch', gridAutoRows: '1fr' }}
        >
          {filteredPartners.map((partner, index) => {
            const website = safeExternalUrl(partner.websiteUrl);
            const description = partner.description || '';
            const isExpanded = expandedDescriptions.has(partner.id);
            const hasLongDescription =
              description.length > DESCRIPTION_PREVIEW_LIMIT;
            const displayedDescription =
              hasLongDescription && !isExpanded
                ? `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}...`
                : description;

            return (
              <WindowCard
                key={partner.id}
                title={
                  partner.partneredEvents?.[0]
                    ? `Partnered at ${partner.partneredEvents[0]}`
                    : 'Partner'
                }
                titleBg={TONES[index % TONES.length]}
                className="flex h-full flex-col"
                bodyClassName="flex flex-1 flex-col"
              >
                <div className="flex items-start gap-4">
                  <PartnerLogo partner={partner} />
                  <div className="min-w-0">
                    <h2 className="m-0 break-words font-display text-2xl font-bold">
                      {partner.name}
                    </h2>
                    {partner.date && (
                      <p className="mt-1 text-xs text-gray-600">
                        {new Date(partner.date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                        })}
                      </p>
                    )}
                  </div>
                </div>
                <PartnerImageCarousel partner={partner} />
                {description && (
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6">
                    {displayedDescription}
                  </p>
                )}
                {(isExpanded || !hasLongDescription) && partner.partneredEvents?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {partner.partneredEvents.map((event, eventIndex) => (
                      <span
                        key={`${event}-${eventIndex}`}
                        className="border border-black bg-lime px-2 py-1 text-xs font-semibold"
                      >
                        {event}
                      </span>
                    ))}
                  </div>
                )}
                {(hasLongDescription || website) && (
                  <div className="mt-auto flex flex-row items-stretch gap-3 pt-4">
                    {hasLongDescription && (
                      <PixelButton
                        type="button"
                        label={isExpanded ? 'View less' : 'View more'}
                        className="h-12 min-h-12 whitespace-nowrap"
                        onClick={() =>
                          setExpandedDescriptions((current) => {
                            const next = new Set(current);
                            if (next.has(partner.id)) next.delete(partner.id);
                            else next.add(partner.id);
                            return next;
                          })
                        }
                      />
                    )}
                    {website && (
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pixel-button inline-flex h-12 min-h-12 whitespace-nowrap"
                      >
                        Visit website
                      </a>
                    )}
                  </div>
                )}
              </WindowCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Partners;