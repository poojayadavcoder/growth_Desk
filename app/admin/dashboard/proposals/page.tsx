// @ts-nocheck
"use client"
import { useState, useRef, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation";
import Image from "next/image"
import { FaArrowRight } from "react-icons/fa";
import { 
    Palette, 
    Target, 
    Monitor, 
    Rocket, 
    Compass, 
    CodeXml, 
    Share2, 
    Bug,
    Server,
    Database,
    Layers,
    Cpu,
    Workflow,
    ShieldCheck,
    Plus, 
    Trash2, 
    Settings2, 
    X,
    Eye,
    EyeOff,
    Copy,
    ChevronUp,
    ChevronDown,
    GripVertical,
    FilePlus,
    Download,
    Loader2,
    Menu
} from "lucide-react";
import FeaturePage from "@/components/Proposal/FeaturePage";
import Showcase, { ShowcaseImage } from "@/components/Proposal/Showcase";
import ReusableSection from "@/components/Proposal/Project";
import { uploadImage } from "@/uploadImage";

const ProposalEditor = () => {
    const searchParams = useSearchParams();
    const isPdfMode = searchParams.get('mode') === 'pdf';
    
    // Responsive States
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [scale, setScale] = useState(1);
    
    useEffect(() => {
        const handleResize = () => {
            if (isPdfMode) {
                setScale(1);
                return;
            }
            
            // Base width of the page component is 595px
            const PAGE_WIDTH = 595;
            // On Desktop (lg), we have sidebar (320px) + content padding (64px approx)
            // On Mobile, we have full width - padding (32px approx)
            
            const isDesktop = window.innerWidth >= 1024;
            const availableWidth = isDesktop 
                ? window.innerWidth - 320 - 80 // Sidebar + Padding
                : window.innerWidth - 32;      // Padding
                
            const newScale = Math.min(availableWidth / PAGE_WIDTH, 1);
            setScale(newScale);
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isPdfMode]);

    // Global States (Shared across pages)
    const [proposalDate, setProposalDate] = useState("AUGUST 2025");
    const [isEditingDate, setIsEditingDate] = useState(false);
    const [presentedTo, setPresentedTo] = useState("Gato Fresh");
    const [isEditingPresentedTo, setIsEditingPresentedTo] = useState(false);
    const [clientName, setClientName] = useState("Mr. Pankaj");
    const [voiceClient,setVoiceClient]=useState("Mr. Pankaj")

    const [isEditingClientName, setIsEditingClientName] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [url, setUrl] = useState<string>("");
    
    const [downloading, setDownloading] = useState(false);

    // Page Configurations State
    const [pageConfigs, setPageConfigs] = useState([
        { id: 'p1', type: 'cover', isVisible: true, name: 'Proposal Cover' },
        { 
            id: 'p2', 
            type: 'showcase', 
            isVisible: true, 
            name: 'App Showcase',
            bg: "#F4C332",
            images: [
                { src: "/gato_app.png", alt: "Gato App", type: "phone" },
                { src: "/phone.png", alt: "Character", type: "character" },
                { src: "/gato.png", alt: "Bottom Image", type: "wide" },
            ]
        },
        { 
            id: 'p3', 
            type: 'greetings', 
            isVisible: true, 
            name: 'Greetings',
            greetingText: "Hello",
            subText: "Greetings For Success Business In The Future",
            mainHeading: "Your {presentedTo} management. Our expertise. One seamless platform.",
            listItems: [
                "Admin adds all Products.",
                "Customers browse Products, order products, and pay online seamlessly.",
                "Delivery Boy log in, view assigned Orders, and System update their status in real-time.",
                "Admin monitors business performance, customer feedback, and revenue insights."
            ],
            bottomImage: "/gato.png",
            bottomText1: "Do you want more",
            bottomText2: "design examples 👇"
        },
        { id: 'p4', type: 'features', isVisible: true, name: 'User App Features', title: "User App Features", imageSrc: "/applist.jpg", showLogo: true },
        { id: 'p5', type: 'features', isVisible: true, name: 'Delivery Boy Features', title: "Delivery boy Features", imageSrc: "/list.png", showLogo: false },
        { id: 'p6', type: 'features', isVisible: true, name: 'Admin Panel Features', title: "Admin Panel Features", imageSrc: "/adminlist.jpg", showLogo: true },
        { id: 'p7', type: 'features', isVisible: true, name: 'Technology Stack', title: "TECHNOLOGY STACK", imageSrc: "/techlist.jpg", showLogo: true },
        { 
            id: 'p8', 
            type: 'invoice', 
            isVisible: true, 
            name: 'Proforma Invoice',
            invoiceDate: "19/12/2025",
            invoicePerson:"Mr. Pankaj",
            items: [
                { description: "Custom Software Development", amount: 50000 }
            ]
        }, 
        { id: 'p9', type: 'process', isVisible: true, name: 'How It Works' },
        { id: 'p10', type: 'qa', isVisible: true, name: 'Quality Assurance' },
        { id: 'p11', type: 'Su', isVisible: true, name: 'Sustainability' },
        { id: 'p12', type: 'contact', isVisible: true, name: 'Contact Info' },
    ]);

    const [isEditingShowcaseId, setIsEditingShowcaseId] = useState<string | null>(null);
    const pageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

    const scrollToPage = (id: string) => {
        pageRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const toggleVisibility = (id: string) => {
        setPageConfigs(prev => prev.map(p => p.id === id ? { ...p, isVisible: !p.isVisible } : p));
    };

    const movePage = (id: string, direction: 'up' | 'down') => {
        const index = pageConfigs.findIndex(p => p.id === id);
        if (index === -1) return;
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === pageConfigs.length - 1) return;

        const newConfigs = [...pageConfigs];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        [newConfigs[index], newConfigs[targetIndex]] = [newConfigs[targetIndex], newConfigs[index]];
        setPageConfigs(newConfigs);
    };

    const duplicatePage = (id: string) => {
        const index = pageConfigs.findIndex(p => p.id === id);
        if (index === -1) return;
        const pageToCopy = pageConfigs[index];
        const newPage = { 
            ...JSON.parse(JSON.stringify(pageToCopy)), 
            id: `p-${Date.now()}`, 
            name: `${pageToCopy.name} (Copy)` 
        };
        const newConfigs = [...pageConfigs];
        newConfigs.splice(index + 1, 0, newPage);
        setPageConfigs(newConfigs);
    };

    const removePage = (id: string) => {
        setPageConfigs(prev => prev.filter(p => p.id !== id));
    };

    const updatePageData = (id: string, field: string, value: any) => {
        setPageConfigs(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
    };

    const addPage = (type: string) => {
        const names: { [key: string]: string } = {
            'features': 'New Feature Page',
            'showcase': 'New Showcase Page',
            'qa': 'New QA Page',
            'Su': 'New Sustainability Page',
            'process': 'New Process Page'
        };
        
        const newPage: any = { 
            id: `p-${Date.now()}`, 
            type, 
            isVisible: true, 
            name: names[type] || `New ${type} Page` 
        };

        if (type === 'features') {
            newPage.title = "New Feature Page";
            newPage.imageSrc = "/list.png";
            newPage.showLogo = true;
        } else if (type === 'showcase') {
            newPage.bg = "#F4C332";
            newPage.images = [
                { src: "/logo.webp", alt: "New Image", type: "phone" }
            ];
        }

        setPageConfigs([...pageConfigs, newPage]);
    };

    
    const handleUploadImage = async () => {
      if (!file) {
        alert("Please select a file first");
        return;
      }
    
      try {
        // Upload to Firebase
        const downloadURL = await uploadImage(file, "proposals");
        console.log("Uploaded URL:", downloadURL);
        setUrl(downloadURL);
    
        // Create new image object
        const newImage = {
          src: downloadURL,
          alt: file.name.replace(/\.[^/.]+$/, ""),
          type: "phone" as const
        };
    
        // Get current showcase page data BEFORE updating state
        const showcasePage = pageConfigs.find(p => p.id === 'p2');
        const currentBg = (showcasePage && 'bg' in showcasePage) ? showcasePage.bg : '#F4C332';
        const currentImages = (showcasePage && 'images' in showcasePage) ? showcasePage.images : [];
        const updatedImages = [...currentImages, newImage];
    
        // Update pageConfigs to add the image
        setPageConfigs(prev =>
          prev.map(p => {
            if (p.id === "p2") {
              return { ...p, images: updatedImages };
            }
            return p;
          })
        );
    
        // Save to MongoDB with the SAME updated images array
        await fetch('/api/proposals/showcase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            backgroundColor: currentBg,
            images: updatedImages
          })
        });
    
        setFile(null);
        alert("Image uploaded successfully!");
      } catch (err) {
        console.error("Upload failed:", err);
        alert("Upload failed. Please try again.");
      }
    };

    const handleDownload = async (targetUrl = window.location.href) => {
        if(downloading) return;
        setDownloading(true);
        try {
            const res = await fetch("/api/download-pdf", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                   url: targetUrl,
                   pdfOptions: {
                       margin: { top: "0px", bottom: "0px", left: "0px", right: "0px" }
                   }
                }),
            });
          
            if (res.ok) {
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = "proposal.pdf";
                a.click();
            } else {
                const error = await res.json();
                alert(error.error || "Failed to download");
            }
        } catch (error) {
            console.error(error);
            alert("Error downloading PDF");
        } finally {
            setDownloading(false);
        }
    };


    const renderPageContent = (config: any) => {
        switch (config.type) {
            case 'cover':
                return (
                    <div className="w-full h-full flex flex-col">
                        <div className="w-full h-[260px] relative px-[60px] pt-[90px]">
                            <div className="absolute top-0 right-0 w-[110px] h-[140px] bg-[#0B0C1D] rounded-bl-[35px]"></div>
                            <div className="absolute top-10 right-8 w-[110px] h-[55px] opacity-50">
                                <Image 
                                    src="/white_dot.png" 
                                    alt="dots" 
                                    fill 
                                    className="object-contain" 
                                    priority={isPdfMode}
                                    unoptimized={isPdfMode}
                                />
                            </div>
                            <p className="text-[14px] font-medium text-gray-600 mb-1">GST: 09CBGPT4085H1Z5</p>
                            <h1 className="text-[75px] font-bold text-[#0B0C1D] leading-none tracking-tight">Proposal</h1>
                        </div>
                        <div className="flex-grow relative px-[60px] flex flex-col justify-start pt-12">
                            <div className="absolute left-10 top-2 w-[90px] h-[55px] opacity-30">
                                <Image 
                                    src="/white_dot.png" 
                                    alt="dots" 
                                    fill 
                                    className="object-contain" 
                                    priority={isPdfMode}
                                    unoptimized={isPdfMode}
                                />
                            </div>
                            <div className="z-10 mt-12">
                                <div className="w-[40px] h-[35px] bg-[#0B0C1D] text-white rounded-[6px] flex justify-center items-center mb-5">
                                    <FaArrowRight size={16} />
                                </div>
                                <h2 className="text-[28px] font-bold text-[#0B0C1D] leading-[1.2] w-[240px]">
                                    INNOVATIVE REDEFINED: WE BRING YOUR VISION TO LIFE
                                </h2>
                            </div>
                            <div className="absolute right-0 -top-[10%] w-[320px] h-[380px] flex items-center">
                                <div className="absolute right-0 w-[300px] h-[260px] bg-[#000000] rounded-l-[15px]"></div>
                                <div className="absolute right-6 w-[230px] h-[330px] bg-[#000000] border-[3px] border-[#3B82F6] rounded-[25px] shadow-xl flex justify-center items-center overflow-hidden">
                                    <div className="relative w-[75%] h-[75%]">
                                        <Image 
                                            src="/logo.webp" 
                                            alt="Admin Logo" 
                                            fill 
                                            className="object-contain" 
                                            priority={isPdfMode}
                                            unoptimized={isPdfMode}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="w-full h-[200px] bg-[#0F4C6F] relative flex flex-col justify-end pb-10">
                            <div className="absolute -top-[30px] left-1/2 -translate-x-1/2 w-[80%]">
                                <div className="w-full py-3.5 border-[2px] border-white rounded-full bg-[#0F4C6F] flex justify-center items-center shadow-lg">
                                    {isEditingDate ? (
                                        <input
                                            type="text"
                                            value={proposalDate}
                                            onChange={(e) => setProposalDate(e.target.value)}
                                            onBlur={() => setIsEditingDate(false)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') setIsEditingDate(false);
                                            }}
                                            autoFocus
                                            className="bg-transparent text-white text-xl font-semibold tracking-[0.15em] text-center outline-none border-b border-white/30 w-full"
                                        />
                                    ) : (
                                        <span 
                                            onClick={() => setIsEditingDate(true)}
                                            className="text-white text-xl font-semibold tracking-[0.15em] cursor-pointer hover:opacity-80 transition-opacity"
                                        >
                                            {proposalDate}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-between px-12 items-center">
                                <div className="flex items-center gap-4">
                                    <div className="w-[2px] h-10 bg-white opacity-80" />
                                    <div className="text-white">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Presented To:</p>
                                        {isEditingPresentedTo ? (
                                            <input
                                                type="text"
                                                value={presentedTo}
                                                onChange={(e) => setPresentedTo(e.target.value)}
                                                onBlur={() => setIsEditingPresentedTo(false)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') setIsEditingPresentedTo(false);
                                                }}
                                                autoFocus
                                                className="bg-transparent text-white text-[16px] font-medium outline-none border-b border-white/30 w-full"
                                            />
                                        ) : (
                                            <p 
                                                onClick={() => setIsEditingPresentedTo(true)}
                                                className="text-[16px] font-medium cursor-pointer hover:opacity-80 transition-opacity"
                                            >
                                                {presentedTo}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="w-[2px] h-10 bg-white opacity-80" />
                                    <div className="text-white">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Proposal By:</p>
                                        <p className="text-[16px] font-medium">Admin MT2</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'showcase':
                return (
                    <div className="w-full h-full relative group">
                        <div className="w-full h-full flex items-center justify-center p-8">
                            <Showcase images={config.images} />
                        </div>
                        <div className={`absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-20 ${isPdfMode ? 'hidden' : ''}`}>
                            <button 
                                onClick={() => setIsEditingShowcaseId(config.id)}
                                className="bg-white/90 backdrop-blur p-2 rounded-full shadow-lg hover:bg-white transition-colors cursor-pointer"
                            >
                                <Settings2 size={20} className="text-gray-700" />
                            </button>
                        </div>
                        {isEditingShowcaseId === config.id && !isPdfMode && (
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[20] flex items-center justify-center p-6 text-black">
                                <div className="bg-white rounded-2xl w-full max-w-md max-h-[90%] overflow-hidden flex flex-col shadow-2xl">
                                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                                        <h3 className="font-bold">Edit Showcase</h3>
                                        <button onClick={() => setIsEditingShowcaseId(null)} className="text-gray-500 hover:text-red-500 transition-colors cursor-pointer">
                                            <X size={20} />
                                        </button>
                                    </div>
                                    <div className="p-4 overflow-y-auto flex-grow space-y-4 text-left">
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Background Color</label>
                                            <div className="flex gap-2">
                                                <input 
                                                    type="color" 
                                                    value={config.bg} 
                                                    onChange={(e) => updatePageData(config.id, 'bg', e.target.value)} 
                                                    className="w-12 h-10 cursor-pointer rounded border" 
                                                />
                                                <input 
                                                    type="text" 
                                                    value={config.bg} 
                                                    onChange={(e) => updatePageData(config.id, 'bg', e.target.value)} 
                                                    className="flex-grow border rounded px-3 py-2 text-sm font-mono" 
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-bold text-gray-700">Images ({config.images.length})</label>
                                                 <input
                                                  type="file"
                                                  accept="image/*"
                                                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                                                 className="text-xs"
                                                  />

                                                <button onClick={handleUploadImage}
                                                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1">
                                                    Upload Image</button>
                                            </div>
                                            <div className="space-y-3">
                                                {config.images.map((img: any, idx: number) => (
                                                    <div key={idx} className="p-3 border rounded-xl bg-gray-50 space-y-2 relative group/item">
                                                        <button 
                                                            onClick={() => {
                                                                const newImages = config.images.filter((_: any, i: number) => i !== idx);
                                                                updatePageData(config.id, 'images', newImages);
                                                            }} 
                                                            className="absolute top-2 right-2 text-red-500 hover:bg-red-50 rounded-full p-1 transition-colors"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                        <div className="space-y-1">
                                                            <label className="text-[10px] text-gray-400 font-bold uppercase">Source URL</label>
                                                            <input 
                                                                type="text" 
                                                                value={img.src} 
                                                                onChange={(e) => {
                                                                    const newImages = [...config.images];
                                                                    newImages[idx] = { ...newImages[idx], src: e.target.value };
                                                                    updatePageData(config.id, 'images', newImages);
                                                                }} 
                                                                className="w-full text-xs border rounded p-2 bg-white outline-none focus:ring-1 focus:ring-blue-500" 
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div>
                                                                <label className="text-[10px] text-gray-400 font-bold uppercase">Display Type</label>
                                                                <select 
                                                                    value={img.type} 
                                                                    onChange={(e) => {
                                                                        const newImages = [...config.images];
                                                                        newImages[idx] = { ...newImages[idx], type: e.target.value as any };
                                                                        updatePageData(config.id, 'images', newImages);
                                                                    }} 
                                                                    className="w-full text-xs border rounded p-2 bg-white outline-none focus:ring-1 focus:ring-blue-500"
                                                                >
                                                                    <option value="phone">Phone</option>
                                                                    <option value="character">Character</option>
                                                                    <option value="wide">Wide</option>
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label className="text-[10px] text-gray-400 font-bold uppercase">Alt Text</label>
                                                                <input 
                                                                    type="text" 
                                                                    value={img.alt} 
                                                                    onChange={(e) => {
                                                                        const newImages = [...config.images];
                                                                        newImages[idx] = { ...newImages[idx], alt: e.target.value };
                                                                        updatePageData(config.id, 'images', newImages);
                                                                    }} 
                                                                    className="w-full text-xs border rounded p-2 bg-white outline-none focus:ring-1 focus:ring-blue-500" 
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 border-t bg-gray-50">
                                        <button 
                                            onClick={() => setIsEditingShowcaseId(null)} 
                                            className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-bold hover:bg-black transition-colors shadow-lg"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                );
            case 'greetings':
                // Fallback values
                const greetingText = config.greetingText || "Hello";
                const subText = config.subText || "Greetings For Success Business In The Future";
                // For mainHeading, replace {presentedTo} placeholder if it exists, otherwise show as is
                const rawMainHeading = config.mainHeading || "Your {presentedTo} management. Our expertise. One seamless platform.";
                const displayMainHeading = rawMainHeading.replace("{presentedTo}", presentedTo);
                
                const listItems = config.listItems || [
                    "Admin adds all Products.",
                    "Customers browse Products, order products, and pay online seamlessly.",
                    "Delivery Boy log in, view assigned Orders, and System update their status in real-time.",
                    "Admin monitors business performance, customer feedback, and revenue insights."
                ];
                const bottomImage = config.bottomImage || "/gato.png";
                const bottomText1 = config.bottomText1 || "Do you want more";
                const bottomText2 = config.bottomText2 || "design examples 👇";

                return (
                    <div className="w-full h-full flex flex-col p-[40px] relative group">
                        {/* Edit Button */}
                        <div className={`absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-20 ${isPdfMode ? 'hidden' : ''}`}>
                            <button 
                                onClick={() => setIsEditingShowcaseId(config.id)}
                                className="bg-white/90 backdrop-blur p-2 rounded-full shadow-lg hover:bg-white transition-colors cursor-pointer"
                            >
                                <Settings2 size={20} className="text-gray-700" />
                            </button>
                        </div>

                         {/* Edit Modal */}
                         {isEditingShowcaseId === config.id && !isPdfMode && (
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[25] flex items-center justify-center p-6 text-black">
                                <div className="bg-white rounded-2xl w-full max-w-md max-h-[90%] overflow-hidden flex flex-col shadow-2xl">
                                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                                        <h3 className="font-bold">Edit Greetings</h3>
                                        <button onClick={() => setIsEditingShowcaseId(null)} className="text-gray-500 hover:text-red-500 transition-colors cursor-pointer">
                                            <X size={20} />
                                        </button>
                                    </div>
                                    <div className="p-4 overflow-y-auto flex-grow space-y-4 text-left">
                                        
                                        {/* Greeting Text */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Greeting Text</label>
                                            <input 
                                                type="text" 
                                                value={greetingText}
                                                onChange={(e) => updatePageData(config.id, 'greetingText', e.target.value)}
                                                className="w-full border rounded px-3 py-2 text-sm"
                                            />
                                        </div>

                                        {/* Sub Text */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Sub Text</label>
                                            <input 
                                                type="text" 
                                                value={subText}
                                                onChange={(e) => updatePageData(config.id, 'subText', e.target.value)}
                                                className="w-full border rounded px-3 py-2 text-sm"
                                            />
                                        </div>

                                        {/* Main Heading */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Main Heading (use {"{presentedTo}"} for variable)</label>
                                            <textarea 
                                                value={rawMainHeading}
                                                onChange={(e) => updatePageData(config.id, 'mainHeading', e.target.value)}
                                                className="w-full border rounded px-3 py-2 text-sm h-20"
                                            />
                                        </div>

                                        {/* List Items */}
                                        <div>
                                            <div className="flex justify-between items-center mb-1">
                                                <label className="text-xs font-bold text-gray-700">List Items</label>
                                                <button 
                                                    onClick={() => updatePageData(config.id, 'listItems', [...listItems, "New Item"])}
                                                    className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded hover:bg-blue-200"
                                                >
                                                    + Add Item
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {listItems.map((item: string, i: number) => (
                                                    <div key={i} className="flex gap-2">
                                                        <input 
                                                            type="text" 
                                                            value={item}
                                                            onChange={(e) => {
                                                                const newItems = [...listItems];
                                                                newItems[i] = e.target.value;
                                                                updatePageData(config.id, 'listItems', newItems);
                                                            }}
                                                            className="flex-grow border rounded px-2 py-1.5 text-xs"
                                                        />
                                                        <button 
                                                            onClick={() => {
                                                                const newItems = listItems.filter((_: any, idx: number) => idx !== i);
                                                                updatePageData(config.id, 'listItems', newItems);
                                                            }}
                                                            className="text-red-500 hover:bg-red-50 p-1.5 rounded"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Bottom Image */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Bottom Image</label>
                                            {/* Preview */}
                                            <div className="w-20 h-20 relative bg-gray-100 rounded mb-2 overflow-hidden border">
                                                <Image src={bottomImage} alt="Bottom" fill className="object-cover" />
                                            </div>
                                             <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                                className="text-xs w-full mb-1"
                                            />
                                            <button 
                                                onClick={async () => {
                                                    if (!file) {
                                                        alert("Please select a file first");
                                                        return;
                                                    }
                                                    try {
                                                        const downloadURL = await uploadImage(file, "proposals");
                                                        updatePageData(config.id, 'bottomImage', downloadURL);
                                                        setFile(null);
                                                        alert("Image uploaded!");
                                                    } catch (error) {
                                                        console.error("Upload failed", error);
                                                        alert("Upload failed");
                                                    }
                                                }}
                                                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 w-full"
                                            >
                                                Upload New Image
                                            </button>
                                        </div>

                                        {/* Bottom Texts */}
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="text-xs font-bold block mb-1 text-gray-700">Bottom Text 1</label>
                                                <input 
                                                    type="text" 
                                                    value={bottomText1}
                                                    onChange={(e) => updatePageData(config.id, 'bottomText1', e.target.value)}
                                                    className="w-full border rounded px-3 py-2 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-bold block mb-1 text-gray-700">Bottom Text 2</label>
                                                <input 
                                                    type="text" 
                                                    value={bottomText2}
                                                    onChange={(e) => updatePageData(config.id, 'bottomText2', e.target.value)}
                                                    className="w-full border rounded px-3 py-2 text-sm"
                                                />
                                            </div>
                                        </div>

                                    </div>
                                    <div className="p-4 border-t bg-gray-50">
                                        <button 
                                            onClick={() => setIsEditingShowcaseId(null)} 
                                            className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-bold hover:bg-black transition-colors shadow-lg"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="absolute top-3 right-3 w-[120px] h-[150px] bg-[#0B0C1D] rounded-[20px] z-0"></div>
                        <div className={`w-full ${isPdfMode ? 'flex-grow min-h-[600px] justify-center' : 'h-[720px]'} bg-[#0F4C6F] rounded-[20px] relative p-[50px] flex flex-col gap-6`}>
                            <div className="z-10 flex flex-col gap-2 mt-4">
                                <h1 className={`font-bold text-white leading-tight ${isPdfMode ? 'text-[45px]' : 'text-[50px]'}`}>
                                    {greetingText}<br/>
                                    {isEditingClientName ? (
                                        <input
                                            type="text"
                                            value={clientName}
                                            onChange={(e) => setClientName(e.target.value)}
                                            onBlur={() => setIsEditingClientName(false)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') setIsEditingClientName(false);
                                            }}
                                            autoFocus
                                            className="bg-transparent text-white text-[50px] font-bold outline-none border-b border-white/30 w-full"
                                        />
                                    ) : (
                                        <span 
                                            onClick={() => setIsEditingClientName(true)}
                                            className="cursor-pointer hover:opacity-80 transition-opacity"
                                        >
                                            {clientName} !
                                        </span>
                                    )}
                                </h1>
                                <p className="text-white text-[14px] font-medium opacity-90">{subText}</p>
                            </div>
                            <div className="z-10 flex items-start gap-4 mt-4">
                                <div className="w-[35px] h-[35px] border-2 border-white rounded-full flex justify-center items-center shrink-0 mt-1">
                                    <FaArrowRight className="text-white" size={14} />
                                </div>
                                <h2 className="text-white text-[20px] font-bold leading-tight">
                                    {displayMainHeading}
                                </h2>
                            </div>
                            <ul className="z-10 flex flex-col gap-3 ml-2 mt-1">
                                {listItems.map((item: string, i: number) => (
                                    <li key={i} className="flex items-start gap-3 text-white text-[13px] opacity-90">
                                        <span className="mt-1.5 w-[5px] h-[3px] bg-white rounded-full shrink-0"></span>
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-7 w-full h-[220px] border-2 border-white rounded-[20px] relative flex items-center px-6 overflow-visible">
                                <div className="absolute left-5 bottom-[-30px] w-[170px] h-[170px] z-20 border-[4px] border-red-500 bg-gray-100 rounded-[20px] overflow-hidden">
                                    <Image 
                                        src={bottomImage} 
                                        alt="Bottom Image" 
                                        fill 
                                        className="object-cover object-top" 
                                        priority={isPdfMode}
                                        unoptimized={isPdfMode}
                                    />
                                </div>
                                <div className="ml-[180px] flex flex-col gap-1">
                                    <p className="text-white text-[14px] font-medium">{bottomText1}</p>
                                    <p className="text-white text-[14px] font-medium">{bottomText2}</p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-auto w-full flex flex-col gap-2">
                            <div className="w-full h-[1px] bg-red-500 opacity-50"></div>
                            <div className="flex justify-between items-center text-[12px] font-semibold text-gray-500">
                                <span>Proposal Marketing</span>
                                <span>02</span>
                            </div>
                        </div>
                    </div>
                );
            case 'features':
                return (
                    <FeaturePage 
                        title={config.title} 
                        imageSrc={config.imageSrc} 
                        showLogo={config.showLogo} 
                        onTitleChange={(newTitle) => updatePageData(config.id, 'title', newTitle)}
                    />
                );
            case 'invoice':
                const invoiceDate = config.invoiceDate || "19/12/2025";
                const invoicePerson = config.invoicePerson || "Mr. Pankaj";
                const items = config.items || [{ description: "Custom Software Development", amount: 0 }];
                
                // Calculate Totals
                const subTotal = items.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
                const gstRate = 18;
                const gstAmount = (subTotal * gstRate) / 100;
                const total = subTotal + gstAmount;

                const formatCurrency = (amount: number) => {
                    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
                };

                return (
                    <div className="w-full h-full flex flex-col p-[40px] relative text-[#1a4332] group">
                        
                         {/* Edit Button */}
                         <div className={`absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-20 ${isPdfMode ? 'hidden' : ''}`}>
                            <button 
                                onClick={() => setIsEditingShowcaseId(config.id)}
                                className="bg-white/90 backdrop-blur p-2 rounded-full shadow-lg hover:bg-white transition-colors cursor-pointer"
                            >
                                <Settings2 size={20} className="text-gray-700" />
                            </button>
                        </div>

                         {/* Edit Modal */}
                         {isEditingShowcaseId === config.id && !isPdfMode && (
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[20] flex items-center justify-center p-6 text-black">
                                <div className="bg-white rounded-2xl w-full max-w-md max-h-[90%] overflow-hidden flex flex-col shadow-2xl">
                                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                                        <h3 className="font-bold">Edit Invoice</h3>
                                        <button onClick={() => setIsEditingShowcaseId(null)} className="text-gray-500 hover:text-red-500 transition-colors cursor-pointer">
                                            <X size={20} />
                                        </button>
                                    </div>
                                    <div className="p-4 overflow-y-auto flex-grow space-y-4 text-left">
                                        
                                        {/* Invoice Date */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Invoice Date</label>
                                            <input 
                                                type="text" 
                                                value={invoiceDate}
                                                onChange={(e) => updatePageData(config.id, 'invoiceDate', e.target.value)}
                                                className="w-full border rounded px-3 py-2 text-sm"
                                                placeholder="DD/MM/YYYY"
                                            />
                                        </div>
                                        {/* Invoice Person */}
                                        <div>
                                            <label className="text-xs font-bold block mb-1 text-gray-700">Invoice Person</label>
                                            <input 
                                                type="text" 
                                                value={invoicePerson}
                                                onChange={(e) => updatePageData(config.id, 'invoicePerson', e.target.value)}
                                                className="w-full border rounded px-3 py-2 text-sm"
                                                placeholder="Invoice Person"
                                            />
                                        </div>

                                        {/* Items List */}
                                        <div>
                                            <div className="flex justify-between items-center mb-1">
                                                <label className="text-xs font-bold text-gray-700">Items</label>
                                                <button 
                                                    onClick={() => updatePageData(config.id, 'items', [...items, { description: "New Item", amount: 0 }])}
                                                    className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded hover:bg-blue-200"
                                                >
                                                    + Add Item
                                                </button>
                                            </div>
                                            <div className="space-y-3">
                                                {items.map((item: any, i: number) => (
                                                    <div key={i} className="flex gap-2 items-start border p-2 rounded bg-gray-50">
                                                        <div className="flex-grow space-y-1">
                                                            <input 
                                                                type="text" 
                                                                value={item.description}
                                                                onChange={(e) => {
                                                                    const newItems = [...items];
                                                                    newItems[i] = { ...newItems[i], description: e.target.value };
                                                                    updatePageData(config.id, 'items', newItems);
                                                                }}
                                                                className="w-full border rounded px-2 py-1 text-xs"
                                                                placeholder="Description"
                                                            />
                                                            <input 
                                                                type="number" 
                                                                value={item.amount}
                                                                onChange={(e) => {
                                                                    const newItems = [...items];
                                                                    newItems[i] = { ...newItems[i], amount: Number(e.target.value) };
                                                                    updatePageData(config.id, 'items', newItems);
                                                                }}
                                                                className="w-full border rounded px-2 py-1 text-xs"
                                                                placeholder="Amount"
                                                            />
                                                        </div>
                                                        <button 
                                                            onClick={() => {
                                                                const newItems = items.filter((_: any, idx: number) => idx !== i);
                                                                updatePageData(config.id, 'items', newItems);
                                                            }}
                                                            className="text-red-500 hover:bg-red-50 p-1 rounded mt-1"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Summary Preview */}
                                         <div className="bg-gray-100 p-3 rounded text-xs space-y-1">
                                            <div className="flex justify-between">
                                                <span>Subtotal:</span>
                                                <span className="font-bold">{formatCurrency(subTotal)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>GST (18%):</span>
                                                <span className="font-bold">{formatCurrency(gstAmount)}</span>
                                            </div>
                                            <div className="flex justify-between border-t pt-1 mt-1">
                                                <span className="font-bold">Total:</span>
                                                <span className="font-bold">{formatCurrency(total)}</span>
                                            </div>
                                        </div>

                                    </div>
                                    <div className="p-4 border-t bg-gray-50">
                                        <button 
                                            onClick={() => setIsEditingShowcaseId(null)} 
                                            className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-bold hover:bg-black transition-colors shadow-lg"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="absolute inset-0 flex items-center justify-center opacity-[0.25] pointer-events-none">
                            <div className="w-[300px] h-[300px] relative">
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
                        <div className="flex justify-between items-start mb-1 z-10">
                            <div>
                                <h1 className="text-[38px] font-serif font-normal text-[#1a4332] leading-none mb-3">Proforma Invoice</h1>
                                <div className="text-[14px] font-medium">
                                    <p><span className="font-bold">Date:</span> {invoiceDate}</p>
                                    <p><span className="font-bold">Name:</span> {invoicePerson}</p>
                                   
                                </div>
                            </div>
                            <div className="flex flex-col items-end text-right">
                                <div className="w-[100px] h-[100px] relative">
                                    <Image 
                                        src="/logo.webp" 
                                        alt="Logo" 
                                        fill 
                                        className="object-contain" 
                                        priority={isPdfMode}
                                        unoptimized={isPdfMode}
                                    />
                                </div>
                                <div className="text-[12px] font-medium max-w-[220px] leading-relaxed">
                                    <p>117, Sector 6, Sikhada Road,</p>
                                    <p>Industrial Area, Modinagar,</p>
                                    <p>Ghaziabad, Uttar Pradesh, India</p>
                                    <p>GST Number: 09CBGPT4085H1Z5</p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-5 z-10">
                            <div className="border-t-[1px] border-b-[1px] border-[#1a4332] py-2.5 flex justify-between px-4">
                                <span className="text-[13px] font-bold tracking-widest uppercase">DESCRIPTION</span>
                                <span className="text-[13px] font-bold tracking-widest uppercase">TOTAL</span>
                            </div>
                            
                            {items.map((item: any, idx: number) => (
                                <div key={idx} className="flex justify-between px-4 border-b-[1px] border-[#1a4332]">
                                    <span className="text-[15px] font-medium py-2">{item.description}</span>
                                    <span className="text-[15px] font-bold py-2 border-[1px] border-l-[#1a4332] border-r-0 border-t-0 border-b-0 pl-4">
                                        {formatCurrency(item.amount)}
                                    </span>
                                </div>
                            ))}

                        </div>
                        <div className="flex justify-between items-center mt-10">
                            <div className="text-[13px] font-medium z-10 mt-8">
                                <p>If you have any questions concerning this</p>
                                <p>quotation, please contact at</p>
                                <p className="font-medium text-[#1a4332]">leadgeneration@Admin.co.in</p>
                            </div>
                            <div className="flex justify-end z-10 w-[30%]">
                                <div className="w-[240px] space-y-1">
                                    <div className="flex justify-between text-[13px] font-bold">
                                        <span>SUBTOTAL:</span>
                                        <span>{formatCurrency(subTotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-[13px] font-medium">
                                        <span>GST (18%)</span>
                                        <span>{formatCurrency(gstAmount)}</span>
                                    </div>
                                    <div className="flex justify-between text-[16px]  pt-3">
                                        <span className="font-medium">TOTAL</span>
                                        <span className="text-[13px]">{formatCurrency(total)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="mt-20 z-10">
                            <div className="flex justify-between items-start">
                                <div className="flex-grow">
                                    <p className="text-[15px] font-normal mb-5">The project payment will be divided into four phases:</p>
                                    <div className=" text-[13px] font-normal leading-relaxed">
                                        <p>1. <span className="font-bold">30% – Upfront:</span> Payable at the time of project initiation.</p>
                                        <p>2. <span className="font-bold">25% – UI/UX Completion:</span> Payable upon approval of the UI/UX designs.</p>
                                        <p>3. <span className="font-bold">25% – Development Completion:</span> Payable once the development phase is completed.</p>
                                        <p>4. <span className="font-bold">20% – Final Approval:</span> Payable after final delivery and client satisfaction.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="mt-auto text-center z-10">
                            <h3 className="text-[18px] font-medium uppercase mt-4">THANK YOU FOR YOUR BUSINESS!</h3>
                            <p className="text-[13px] font-normal mb-5">Please confirm your acceptance of this quote:</p>
                            <div className="flex justify-between items-end gap-5 px-4">
                                <div className="w-[240px]">
                                    <div className="border-b-[2px] border-[#1a4332] mb-3"></div>
                                    <p className="text-[12px] font-medium">Signature over printed name</p>
                                </div>
                                <div className="w-[240px]">
                                    <div className="border-b-[2px] border-[#1a4332] mb-3"></div>
                                    <p className="text-[12px] font-medium">Date signed</p>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'process':
                return (
                    <ReusableSection 
                        title={config.name} 
                        sections={[
                             {
                                heading: "Discovery & Planning",
                                items: [
                                    "Requirement gathering and analysis",
                                    "Feasibility study and tech stack selection",
                                    "Project timeline and milestone definition"
                                ]
                             },
                             {
                                heading: "Design & Development",
                                items: [
                                    "UI/UX wireframing and prototyping",
                                    "Agile development with weekly sprints",
                                    "Regular client feedback integration"
                                ]
                             },
                             {
                                heading: "Testing & Deployment",
                                items: [
                                    "Rigorous quality assurance testing",
                                    "UAT (User Acceptance Testing)",
                                    "Deployment and post-launch support"
                                ]
                             }
                        ]} 
                    />
                );
            case 'qa':
                return (
                    <ReusableSection 
                        title={config.name} 
                        sections={[
                            {
                                heading: "Process",
                                items: [
                                    "Compliance with industry best practices and security standards.",
                                    "Regular code reviews and testing cycles."
                                ]
                            },
                            {
                                heading: "Procedures",
                                items: [
                                    "Automated and manual testing at each development stage.",
                                    "Continuous feedback and refinement loops."
                                ]
                            }
                        ]} 
                    />
                );
            case 'Su':
                return (
                    <ReusableSection 
                        title={config.name} 
                        sections={[
                            {
                                heading: "Environmental Responsibility",
                                items: [
                                    "We prioritize energy-efficient coding practices to reduce carbon footprint.",
                                    "Utilizing green cloud hosting providers wherever possible.",
                                    "Implementing paperless workflows and digital documentation."
                                ]
                            },
                            {
                                heading: "Long-term Sustainability",
                                items: [
                                    "Building scalable architectures that extend software lifecycle.",
                                    "Regular maintenance to ensure optimal performance and reduced resource consumption."
                                ]
                            }
                        ]} 
                    />
                );
            case 'contact':
                return (
                     <ReusableSection 
                        title={config.name} 
                        sections={[
                            {
                                heading: "Get In Touch",
                                items: [
                                    "Email: contact@Admin.com",
                                    "Phone: +91 97736 67500",
                                    "Website: www.Admin.com",
                                    "Address: New Delhi, India"
                                ]
                            },
                            {
                                heading: "Support Hours",
                                items: [
                                    "Monday - Friday: 9:00 AM - 6:00 PM (IST)",
                                    "24/7 Support available for critical issues"
                                ]
                            }
                        ]} 
                    />
                );
            default:
                return null;
        }
    };

    return (
        <div className={`flex ${isPdfMode ? 'bg-white' : 'bg-slate-50 dark:bg-[#020817]'} min-h-screen`}>
            {isPdfMode && (
                <style dangerouslySetInnerHTML={{ __html: `
                    @page {
                        size: A4;
                        margin: 0;
                    }
                    @media print {
                        body {
                            margin: 0;
                            -webkit-print-color-adjust: exact;
                        }
                    }
                    .pdf-page {
                        page-break-after: always !important;
                        break-after: page !important;
                        position: relative !important;
                        overflow: hidden !important;
                    }
                `}} />
            )}
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && !isPdfMode && (
                <div 
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            {!isPdfMode && (
                <div className={`
                    fixed inset-y-0 left-0 z-50 w-[320px] bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 
                    transform transition-transform duration-300 ease-in-out shadow-xl overflow-y-auto p-6 flex flex-col gap-6
                    lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none
                    ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                `}>
                    
                    {/* DOWNLOAD BUTTON */}
                    <div className="p-1">
                        <button 
                            onClick={() => {
                                const currentUrl = new URL(window.location.href);
                                currentUrl.searchParams.set('mode', 'pdf');
                                handleDownload(currentUrl.toString());
                            }}
                            disabled={downloading}
                            className="w-full bg-gray-300 dark:bg-gray-900 cursor-pointer text-black dark:text-white p-3 rounded-lg font-bold flex items-center justify-center gap-2  transition-colors disabled:opacity-70"
                        >
                            {downloading ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            {downloading ? "Generating PDF..." : "Download Proposal"}
                        </button>
                    </div>

                    <div className="flex items-center justify-between mb-2">
                        <h2 className="font-bold text-2xl text-slate-900 dark:text-white tracking-tight">Proposal</h2>
                        <div className="relative group/add">
                            <button 
                                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md hover:shadow-lg active:scale-95"
                                title="Add New Page"
                            >
                                <Plus size={20} />
                            </button>
                            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl opacity-0 invisible group-hover/add:opacity-100 group-hover/add:visible transition-all z-40 p-2">
                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 px-3 py-1 uppercase">Add Page Type</p>
                                <button onClick={() => addPage('features')} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-slate-700 dark:text-slate-300"><FilePlus size={14}/> Feature Page</button>
                                <button onClick={() => addPage('showcase')} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-slate-700 dark:text-slate-300"><Palette size={14}/> Showcase Page</button>
                                <button onClick={() => addPage('process')} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-slate-700 dark:text-slate-300"><Workflow size={14}/> Process Page</button>
                                <button onClick={() => addPage('qa')} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-slate-700 dark:text-slate-300"><ShieldCheck size={14}/> QA Page</button>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        {pageConfigs.map((config, index) => (
                            <div 
                                key={config.id}
                                className={`group p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-3 ${config.isVisible ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-sm hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md' : 'bg-slate-50/50 dark:bg-slate-900/40 border-transparent opacity-50'}`}
                                onClick={() => scrollToPage(config.id)}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
                                            {index + 1}
                                        </div>
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{config.name}</span>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); toggleVisibility(config.id); }}
                                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                                            title={config.isVisible ? "Hide Page" : "Show Page"}
                                        >
                                            {config.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); duplicatePage(config.id); }}
                                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                                            title="Duplicate Page"
                                        >
                                            <Copy size={16} />
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removePage(config.id); }}
                                            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-red-500"
                                            title="Delete Page"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                    <div className="flex gap-1">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); movePage(config.id, 'up'); }}
                                            disabled={index === 0}
                                            className="p-1 hover:bg-gray-100 rounded-md disabled:opacity-20 text-gray-400"
                                        >
                                            <ChevronUp size={16} />
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); movePage(config.id, 'down'); }}
                                            disabled={index === pageConfigs.length - 1}
                                            className="p-1 hover:bg-gray-100 rounded-md disabled:opacity-20 text-gray-400"
                                        >
                                            <ChevronDown size={16} />
                                        </button>
                                    </div>
                                    <span className={`text-[9px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider ${config.type === 'features' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                                        {config.type}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className={isPdfMode ? "flex-grow flex flex-col items-center bg-white" : "flex-grow flex flex-col items-center py-16 gap-16 overflow-y-auto h-screen scroll-smooth bg-slate-100/50 dark:bg-[#020817] relative"}>
                
                {/* Mobile Menu Button */}
                {!isPdfMode && (
                    <button 
                        onClick={() => setIsSidebarOpen(true)}
                        className="lg:hidden absolute top-4 left-4 p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm text-slate-600 dark:text-slate-300 z-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                        <Menu size={24} />
                    </button>
                )}
                {pageConfigs.map((config, index) => (
                    config.isVisible && (
                        <div 
                            key={config.id}
                            ref={el => { pageRefs.current[config.id] = el; }}
                            style={{ 
                                ...(config.type === 'showcase' ? { backgroundColor: config.bg } : {}),
                                ...(isPdfMode ? { width: '210mm', height: '297mm', minHeight: '297mm' } : { 
                                    width: '595px', 
                                    height: '842px',
                                    transform: `scale(${scale})`,
                                    transformOrigin: 'top center',
                                    marginBottom: `${-(842 * (1 - scale))}px`
                                })
                            }}
                            className={`${config.type === 'showcase' ? '' : 'bg-white'} ${isPdfMode ? 'shadow-none pdf-page flex flex-col justify-center' : 'w-[595px] h-[842px] shadow-[0_20px_50px_rgba(0,0,0,0.1)]'} relative overflow-hidden flex flex-col shrink-0 transition-all duration-500 ${!isPdfMode ? 'hover:shadow-[0_30px_60px_rgba(0,0,0,0.15)]' : ''}`}
                        >
                            {renderPageContent(config)}
                        </div>
                    )
                ))}
            </div>
        </div>
    )
}

const Page = () => (
    <Suspense fallback={
        <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-[#020817]">
            <Loader2 className="animate-spin text-blue-600" size={32} />
        </div>
    }>
        <ProposalEditor />
    </Suspense>
)

export default Page