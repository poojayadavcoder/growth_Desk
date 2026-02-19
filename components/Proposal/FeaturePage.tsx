// import { useState, useEffect } from "react"
// import Image from "next/image"
// import { FaArrowRight } from "react-icons/fa";

// interface FeaturePageProps {
//     title: string;
//     imageSrc: string;
//     showLogo?: boolean;
//     onTitleChange?: (newTitle: string) => void;
// }

// const FeaturePage = ({ title, imageSrc, showLogo, onTitleChange }: FeaturePageProps) => {
//     const [isEditing, setIsEditing] = useState(false);
//     const [localTitle, setLocalTitle] = useState(title);

//     useEffect(() => {
//         setLocalTitle(title);
//     }, [title]);

//     const handleBlur = () => {
//         setIsEditing(false);
//         if (onTitleChange && localTitle !== title) {
//             onTitleChange(localTitle);
//         }
//     };

//     const handleKeyDown = (e: React.KeyboardEvent) => {
//         if (e.key === 'Enter') {
//             handleBlur();
//         }
//     };

//     return (
//         <div className="w-[595px] h-[842px] bg-white shadow-2xl relative overflow-hidden flex flex-col p-[50px] pt-[60px]">
//             {/* Header with static arrow and dynamic title */}
//             {showLogo && (
//                 <div className="absolute inset-0 opacity-30 z-10 flex items-center justify-center pointer-events-none">
//                     <div className="w-[200px] h-[200px] relative">
//                         <Image
//                             src="/logo.webp"
//                             alt="logo"
//                             fill
//                             className="object-contain"
//                         />
//                     </div>
//                 </div>
//             )}
//             <div className="flex items-center gap-6 mb-12 ">
//                 <div className="w-[45px] h-[45px] border-[1.5px] border-[#0B0C1D] rounded-full flex justify-center items-center shrink-0">
//                     <FaArrowRight className="text-[#0B0C1D]" size={20} />
//                 </div>
               
//                 <div className="flex-grow">
//                     {onTitleChange ? (
//                         isEditing ? (
//                             <input
//                                 type="text"
//                                 value={localTitle}
//                                 onChange={(e) => setLocalTitle(e.target.value)}
//                                 onBlur={handleBlur}
//                                 onKeyDown={handleKeyDown}
//                                 autoFocus
//                                 className="text-[37px] font-bold text-[#0B0C1D] tracking-tight bg-transparent border-b border-[#0B0C1D]/30 outline-none w-full"
//                             />
//                         ) : (
//                             <h1 
//                                 onClick={() => setIsEditing(true)}
//                                 className="text-[37px] font-bold text-[#0B0C1D] tracking-tight cursor-pointer hover:opacity-80 transition-opacity"
//                             >
//                                 {title}
//                             </h1>
//                         )
//                     ) : (
//                         <h1 className="text-[37px] font-bold text-[#0B0C1D] tracking-tight">
//                             {title}
//                         </h1>
//                     )}
//                 </div>
//             </div>

//             {/* Dynamic List Image */}
//             <div className="flex-grow relative w-full mb-10 z-5">
//                 <Image 
//                     src={imageSrc} 
//                     alt={title} 
//                     fill 
//                     className="object-contain object-top" 
//                 />
//             </div>
//         </div>
//     );
// };

// export default FeaturePage;

"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X, Settings2 } from "lucide-react"; // Using react-icons/ lucide-react
import { uploadImage } from "@/uploadImage";
import { FaArrowRight } from "react-icons/fa";

interface FeaturePageProps {
  title: string;
  imageSrc: string;
  showLogo?: boolean;
  onTitleChange?: (newTitle: string) => void;
  onImageChange?: (newImageSrc: string) => void;
}

const FeaturePage = ({ title, imageSrc, showLogo, onTitleChange, onImageChange }: FeaturePageProps) => {
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isPdfMode = searchParams?.get('mode') === 'pdf';

  const [isEditing, setIsEditing] = useState(false);
  const [localTitle, setLocalTitle] = useState(title);
  const [localImage, setLocalImage] = useState(imageSrc);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
 

  useEffect(() => setLocalTitle(title), [title]);
  useEffect(() => setLocalImage(imageSrc), [imageSrc]);

  const handleBlur = () => {
    setIsEditing(false);
    if (onTitleChange && localTitle !== title) onTitleChange(localTitle);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleBlur();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return alert("Please select a file first");
    setUploading(true);
    try {
      const downloadURL = await uploadImage(file, "feature-images");
      setLocalImage(downloadURL);
      if (onImageChange) onImageChange(downloadURL);
      setFile(null);
      setShowModal(false);
      alert("Image uploaded successfully!");
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className={`bg-white ${isPdfMode ? 'shadow-none' : 'shadow-2xl'} relative overflow-hidden flex flex-col p-[50px] pt-[60px] ${!isPdfMode ? 'hover:shadow-2xl transition-shadow' : ''}`}
      style={{ 
        ...(isPdfMode ? { width: '210mm', height: '297mm', minHeight: '297mm', display: 'flex', flexDirection: 'column', justifyContent: 'center' } : { width: '595px', height: '842px' }),
        WebkitPrintColorAdjust: 'exact', 
        printColorAdjust: 'exact' 
      } as any}
      onMouseEnter={() => !isPdfMode && setIsHovered(true)}
      onMouseLeave={() => !isPdfMode && setIsHovered(false)}
    >
      {/* Top-right settings icon */}
      {isHovered && !isPdfMode && (
        <button
          onClick={() => setShowModal(true)}
          className="absolute top-4 right-4 z-10 bg-white shadow-md rounded-full p-2 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <Settings2 size={20} />
        </button>
      )}
                

      {/* Logo */}
      {showLogo && (
        <div className="absolute inset-0 opacity-30 z-7 flex items-center justify-center pointer-events-none">
          <div className="w-[200px] h-[200px] relative">
            <Image 
              src="/logo.webp" 
              alt="logo" 
              fill 
              className="object-contain" 
              priority
              unoptimized={isPdfMode}
            />
          </div>
        </div>
      )}

      {/* Header with title */}
      <div className={`flex items-center gap-6 ${isPdfMode ? 'mb-8' : 'mb-12'} z-10 relative`}>
        <div className="w-[45px] h-[45px] border-[1.5px] border-[#0B0C1D] rounded-full flex justify-center items-center shrink-0">
              <FaArrowRight className="text-[#0B0C1D]" size={20} />    
        </div> 
        <div className="flex-grow z-10 relative">
          {onTitleChange ? (
            isEditing ? (
              <input
                type="text"
                value={localTitle}
                onChange={(e) => setLocalTitle(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                autoFocus
                className="text-[37px] font-bold text-[#0B0C1D] tracking-tight bg-transparent border-b border-[#0B0C1D]/30 outline-none w-full"
              />
            ) : (
              <h1
                onClick={() => setIsEditing(true)}
                className="text-[37px] font-bold text-[#0B0C1D] tracking-tight cursor-pointer hover:opacity-80 transition-opacity"
              >
                {title}
              </h1>
            )
          ) : (
            <h1 className="text-[37px] font-bold text-[#0B0C1D] tracking-tight">{title}</h1>
          )}
        </div>
      </div>

      {/* Image */}
      <div className={`relative w-full ${isPdfMode ? 'h-[60%] mb-4' : 'flex-grow mb-4'} z-5`}>
        <Image 
          src={localImage} 
          alt={title} 
          fill 
          className={`object-contain ${isPdfMode ? 'object-center' : 'object-top'}`} 
          priority
          unoptimized={isPdfMode}
        />
      </div>

      {/* Modal inside page */}
      {showModal && (
        <div className="absolute top-12 right-4 z-20 bg-white p-4 rounded-2xl shadow-lg w-[300px]">
          <button
            onClick={() => setShowModal(false)}
            className="absolute top-2 right-2 text-gray-500 hover:text-red-500 cursor-pointer"
          >
            <X size={18} />
          </button>
          <h3 className="text-md font-bold mb-2">Upload Image</h3>
          <input type="file" accept="image/*" onChange={handleFileChange} className="mb-3 w-full border-[1px] border-gray-300 px-2 rounded-[5px] text-[13px] cursor-pointer" />
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      )}
    </div>
  );
};

export default FeaturePage;
