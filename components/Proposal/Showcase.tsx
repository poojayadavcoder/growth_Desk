import Image from "next/image";

export type ImageType = "phone" | "character" | "wide";
export interface ShowcaseImage {
  src: string;
  alt: string;
  type?: ImageType;
}

interface ShowcaseProps {
  images: ShowcaseImage[];
}

const Showcase = ({ images }: ShowcaseProps) => {
  let heightClass = "h-[250px]";
  if (images.length <= 3) heightClass = "h-[300px]";
  else if (images.length === 4) heightClass = "h-[300px]";

  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isPdfMode = searchParams?.get('mode') === 'pdf';

  return (
    <div className="w-full flex flex-wrap justify-center gap-8 px-2">
      {images.map((img, index) => (
        <div
          key={index}
          className={`relative flex-1 min-w-[180px] max-w-[200px] ${heightClass} rounded-2xl overflow-hidden ${!isPdfMode ? 'transition-transform duration-300 hover:scale-[1.02]' : ''}`}
        >
          <Image
            src={img.src}
            alt={img.alt}
            fill
            className="object-contain"
            priority={isPdfMode || index < 2}
            unoptimized={isPdfMode}
          />
        </div>
      ))}
    </div>
  );
};


export default Showcase;
