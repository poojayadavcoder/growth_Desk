// import Image from "next/image";

// export default function Project() {
//     return (
//         <div className="w-full h-full flex flex-col px-[80px] py-[50px] relative text-[#1a4332]">
//                             {/* Background Logo Watermark */}
//                             <div className="absolute inset-0 flex items-center justify-center opacity-[0.15] pointer-events-none">
//                                 <div className="w-[400px] h-[400px] relative">
//                                     <Image src="/logo.webp" alt="Watermark" fill className="object-contain" />
//                                 </div>
//                             </div>
        
//                             {/* Title */}
//                             <div className="mb-24 z-10">
//                                 <h1 className="text-[45px] font-serif font-normal text-[#1a4332] leading-[1.1]">
//                                     Quality<br />Assurance
//                                 </h1>
//                             </div>
        
//                             {/* Content Sections */}
//                             <div className="space-y-10 z-10 ml-12">
//                                 {/* Process Section */}
//                                 <div className="space-y-6">
//                                     <h2 className="text-[25px] font-bold text-[#1a4332]">Process</h2>
//                                     <ul className="space-y-3">
//                                         <li className="flex items-start gap-4">
//                                             <div className="w-2 h-2 rounded-full bg-[#1a4332] mt-2.5 shrink-0"></div>
//                                             <p className="text-[17px] font-medium leading-relaxed opacity-90">
//                                                 Compliance with industry best practices and security standards.
//                                             </p>
//                                         </li>
//                                         <li className="flex items-start gap-4">
//                                             <div className="w-2 h-2 rounded-full bg-[#1a4332] mt-2.5 shrink-0"></div>
//                                             <p className="text-[17px] font-medium leading-relaxed opacity-90">
//                                                 Regular code reviews and testing cycles.
//                                             </p>
//                                         </li>
//                                     </ul>
//                                 </div>
        
//                                 {/* Procedures Section */}
//                                 <div className="space-y-6">
//                                     <h2 className="text-[25px] font-bold text-[#1a4332]">Procedures</h2>
//                                     <ul className="space-y-6">
//                                         <li className="flex items-start gap-4">
//                                             <div className="w-2 h-2 rounded-full bg-[#1a4332] mt-2.5 shrink-0"></div>
//                                             <p className="text-[17px] font-medium leading-relaxed opacity-90">
//                                                 Automated and manual testing at each development stage.
//                                             </p>
//                                         </li>
//                                         <li className="flex items-start gap-4">
//                                             <div className="w-2 h-2 rounded-full bg-[#1a4332] mt-2.5 shrink-0"></div>
//                                             <p className="text-[17px] font-medium leading-relaxed opacity-90">
//                                                 Continuous feedback and refinement loops.
//                                             </p>
//                                         </li>
//                                     </ul>
//                                 </div>
//                             </div>
//                             <p className="text-[11px] font-medium absolute bottom-3 right-2 text-[#1a4332]">PROJECT PROPOSAL</p>
//                 </div>
//     );
// }


import Image from "next/image";

interface ListSection {
  heading: string;
  items: string[];
}

interface ReusableSectionProps {
  title: string;
  sections: ListSection[];
  showBullet?: boolean;
  showAdminTech?: boolean;
}

export default function ReusableSection({
  title,
  sections,
  showBullet = true,
  showAdminTech=true
}: ReusableSectionProps) {
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isPdfMode = searchParams?.get('mode') === 'pdf';

  return (
    <div 
      className={`w-full h-full flex flex-col px-[80px] py-[50px] relative text-[#1a4332] ${isPdfMode ? 'justify-center' : ''}`}
      style={isPdfMode ? { width: '210mm', height: '297mm', minHeight: '297mm' } : {}}
    >
      {/* Background Logo Watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.15] pointer-events-none">
        <div className="w-[400px] h-[400px] relative">
          <Image 
            src="/logo.webp" 
            alt="Watermark" 
            fill 
            className="object-contain" 
            priority={isPdfMode}
            unoptimized={isPdfMode}
          />
        </div>
      </div>

      {/* Title */}
      <div className="mb-24 z-10">
        <h1 className="text-[45px] font-serif font-normal text-[#1a4332] leading-[1.1]">
          {title.split("\n").map((line, index) => (
            <span key={index}>
              {line}
              <br />
            </span>
          ))}
        </h1>
      </div>

      {/* Content Sections */}
      <div className="space-y-10 z-10 ml-12">
        {sections.map((section, index) => (
          <div key={index} className="space-y-6">
            <h2 className="text-[25px] font-bold text-[#1a4332]">
              {section.heading}
            </h2>

            <ul className="space-y-3">
              {section.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-4">
                  {showBullet && (
                    <div className="w-2 h-2 rounded-full bg-[#1a4332] mt-2.5 shrink-0"></div>
                  )}
                  <p
                    className={`text-[17px] font-medium leading-relaxed opacity-90 ${
                      !showBullet ? "ml-6" : ""
                    }`}
                  >
                    {item}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
{/* Admin Tech */}
      <p className="text-[11px] font-medium absolute bottom-3 right-2 text-[#1a4332]">
        PROJECT PROPOSAL
      </p>
      {
        showAdminTech && (
          <p className="text-[11px] font-medium absolute bottom-3 left-2 text-[#1a4332]">
            Admin Tech
          </p>
        )
      }
    </div>
  );
}
