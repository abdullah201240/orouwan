"use client";

interface ProductShortDescriptionProps {
  shortDescription: string;
  sanitize: (html: string) => string;
  cleanDescription: (text: string) => string;
}

export default function ProductShortDescription({
  shortDescription,
  sanitize,
  cleanDescription,
}: ProductShortDescriptionProps) {
  if (!shortDescription) return null;

  return (
    <div className="mt-6 border-t border-zinc-100 pt-6 pb-4">
      <div className="text-xs font-bold tracking-[0.15em] uppercase text-[#9A7B4D] mb-3">
        Overview
      </div>
      {shortDescription.includes("<") ? (
        <div
          className="rich-text text-base text-zinc-600 leading-[1.8] font-light"
          dangerouslySetInnerHTML={{ __html: sanitize(cleanDescription(shortDescription)) }}
        />
      ) : (
        <div className="text-base text-zinc-600 leading-[1.8] font-light space-y-4 whitespace-pre-line">
          {cleanDescription(shortDescription)}
        </div>
      )}
    </div>
  );
}
