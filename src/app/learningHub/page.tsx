 
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import Navbar from "../Components/Navbar";
import { db, storage } from "@/app/Firebase/firebase";
import {
    collection,
    addDoc,
    getDocs,
    Timestamp,
    updateDoc,
    doc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

const GEMINI_API_KEY =
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    "AIzaSyCsQinH-fPPx1PL2KBYrEhCHUhJGblJncU";

async function fetchGemini(prompt: string): Promise<string> {
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 2048,
                    },
                }),
            }
        );
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(
                `API Error: ${response.status} - ${
                    errorData.error?.message || "Unknown error"
                }`
            );
        }
        const data = await response.json();
        if (!data.candidates || data.candidates.length === 0) {
            throw new Error("No response generated from Gemini API");
        }
        const content =
            data.candidates[0]?.content?.parts?.[0]?.text;
        if (!content) {
            throw new Error("Empty response from Gemini API");
        }
        return content;
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
}

interface Question {
    id: number;
    question: string;
    options: string[];
    answer: string;
    correctAnswer: string;
}

interface Slide {
    id: number;
    title: string;
    content: string;
}

interface SlideImage {
    slideId: number;
    title: string;
    imageUrl: string;
    fileName: string;
    slideNumber: number;
}

interface PresentationData {
    slides: Slide[];
    slideImages: SlideImage[];
    createdAt: any;
    totalSlides: number;
    storageFolder: string;
}

interface Material {
    id: string;
    title: string;
    description?: string;
    objectives?: string[];
    questions?: Question[];
    slideData?: Slide[];
    presentationData?: PresentationData;
    createdAt?: any;
}

function convertTimestamp(timestamp: any): Date | null {
    try {
        if (!timestamp) return null;
        if (timestamp instanceof Date) return timestamp;
        if (timestamp && typeof timestamp.toDate === "function") {
            return timestamp.toDate();
        }
        if (timestamp && typeof timestamp === "object" && timestamp.seconds) {
            return new Date(
                timestamp.seconds * 1000 +
                    (timestamp.nanoseconds || 0) / 1000000
            );
        }
        if (typeof timestamp === "number") return new Date(timestamp);
        if (typeof timestamp === "string") return new Date(timestamp);
        return null;
    } catch (error) {
        console.error("Error converting timestamp:", error);
        return null;
    }
}

// Helper function to convert canvas to blob
const canvasToBlob = (canvas: HTMLCanvasElement, quality: number = 0.9): Promise<Blob> => {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error('Failed to convert canvas to blob'));
            }
        }, 'image/jpeg', quality);
    });
};

// Generate JPEG slides
const generateSlideImages = async (
    title: string,
    slides: Slide[],
    description?: string,
    objectives?: string[]
): Promise<Blob[]> => {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');
        
        canvas.width = 1280;
        canvas.height = 720;
        
        const slideBlobs: Blob[] = [];
        
        // Helper function to wrap text
        const wrapText = (context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
            const words = text.split(' ');
            const lines: string[] = [];
            let currentLine = '';
            
            for (const word of words) {
                const testLine = currentLine + (currentLine ? ' ' : '') + word;
                const metrics = context.measureText(testLine);
                if (metrics.width > maxWidth && currentLine) {
                    lines.push(currentLine);
                    currentLine = word;
                } else {
                    currentLine = testLine;
                }
            }
            if (currentLine) {
                lines.push(currentLine);
            }
            return lines;
        };
        
        // Helper function to draw a slide
        const drawSlide = (slideData: any, isTitle: boolean = false, isObjectives: boolean = false) => {
            // Clear canvas with white background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Header
            ctx.fillStyle = '#1e3a8a'; // Blue
            ctx.fillRect(0, 0, canvas.width, canvas.height * 0.12);
            
            // Footer - Philippine flag colors
            const footerHeight = canvas.height * 0.08;
            const footerY = canvas.height - footerHeight;
            ctx.fillStyle = '#1e3a8a'; // Blue
            ctx.fillRect(0, footerY, canvas.width * 0.33, footerHeight);
            ctx.fillStyle = '#dc2626'; // Red
            ctx.fillRect(canvas.width * 0.33, footerY, canvas.width * 0.34, footerHeight);
            ctx.fillStyle = '#facc15'; // Yellow
            ctx.fillRect(canvas.width * 0.67, footerY, canvas.width * 0.33, footerHeight);
            
            if (isTitle) {
                // Title slide
                ctx.fillStyle = '#1e3a8a';
                ctx.font = 'bold 48px Arial';
                ctx.textAlign = 'center';
                const titleLines = wrapText(ctx, slideData.title, canvas.width * 0.9);
                let titleY = canvas.height * 0.35;
                titleLines.forEach((line: string) => {
                    ctx.fillText(line, canvas.width / 2, titleY);
                    titleY += 55;
                });
                
                if (slideData.description) {
                    ctx.fillStyle = '#374151';
                    ctx.font = '24px Arial';
                    const descLines = wrapText(ctx, slideData.description, canvas.width * 0.9);
                    let descY = titleY + 30;
                    descLines.forEach((line: string) => {
                        ctx.fillText(line, canvas.width / 2, descY);
                        descY += 30;
                    });
                }
                
                ctx.fillStyle = '#6b7280';
                ctx.font = 'bold 20px Arial';
                ctx.fillText('Generated by SK FEDERATION MARIKINA', canvas.width / 2, canvas.height * 0.8);
                
            } else if (isObjectives) {
                // Objectives slide
                ctx.fillStyle = '#1e3a8a';
                ctx.font = 'bold 36px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('Learning Objectives', canvas.width / 2, canvas.height * 0.25);
                
                ctx.fillStyle = '#374151';
                ctx.font = '24px Arial';
                ctx.textAlign = 'left';
                const objectivesList = slideData.objectives || [];
                let objY = canvas.height * 0.35;
                objectivesList.forEach((obj: string, idx: number) => {
                    const objText = `${idx + 1}. ${obj}`;
                    const objLines = wrapText(ctx, objText, canvas.width * 0.85);
                    objLines.forEach((line: string) => {
                        ctx.fillText(line, canvas.width * 0.08, objY);
                        objY += 32;
                    });
                    objY += 10;
                });
                
            } else {
                // Content slide
                ctx.fillStyle = '#1e3a8a';
                ctx.font = 'bold 32px Arial';
                ctx.textAlign = 'left';
                const titleLines = wrapText(ctx, slideData.title, canvas.width * 0.9);
                let titleY = canvas.height * 0.25;
                titleLines.forEach((line: string) => {
                    ctx.fillText(line, canvas.width * 0.05, titleY);
                    titleY += 40;
                });
                
                ctx.fillStyle = '#374151';
                ctx.font = '22px Arial';
                const contentLines = wrapText(ctx, slideData.content, canvas.width * 0.9);
                let contentY = titleY + 25;
                for (const line of contentLines) {
                    if (contentY > canvas.height * 0.85) break;
                    ctx.fillText(line, canvas.width * 0.05, contentY);
                    contentY += 28;
                }
            }
        };
        
        console.log('Generating title slide...');
        // Generate title slide
        drawSlide({ title, description }, true);
        const titleBlob = await canvasToBlob(canvas);
        slideBlobs.push(titleBlob);
        
        // Generate objectives slide if objectives exist
        if (objectives && objectives.filter(obj => obj.trim()).length > 0) {
            console.log('Generating objectives slide...');
            drawSlide({ objectives: objectives.filter(obj => obj.trim()) }, false, true);
            const objectivesBlob = await canvasToBlob(canvas);
            slideBlobs.push(objectivesBlob);
        }
        
        // Generate content slides
        console.log(`Generating ${slides.length} content slides...`);
        for (const slide of slides) {
            const cleanContent = slide.content
                .replace(/\*/g, "")
                .replace(/^\s*[-•]\s*/gm, "")
                .trim();
            
            drawSlide({
                title: slide.title,
                content: cleanContent.length > 250 ? cleanContent.substring(0, 250) + "..." : cleanContent
            });
            
            const slideBlob = await canvasToBlob(canvas);
            slideBlobs.push(slideBlob);
        }
        
        console.log(`Generated ${slideBlobs.length} slide images successfully`);
        return slideBlobs;
        
    } catch (error) {
        console.error("Slide image generation error:", error);
        throw new Error(`Failed to generate slide images: ${error instanceof Error ? error.message : String(error)}`);
    }
};

// Upload slide images to Firebase Storage and return URLs
const uploadSlidesToFirebase = async (
    slideBlobs: Blob[],
    materialId: string,
    title: string,
    slides: Slide[],
    hasObjectives: boolean = false
): Promise<SlideImage[]> => {
    try {
        const slideImages: SlideImage[] = [];
        const timestamp = Date.now();
        const cleanTitle = title.replace(/[^a-zA-Z0-9]/g, "_");
        const storageFolder = `LearningHub/${materialId}/slides`;
        
        console.log(`Starting upload of ${slideBlobs.length} slides to Firebase Storage...`);
        console.log(`Storage folder: ${storageFolder}`);
        
        for (let i = 0; i < slideBlobs.length; i++) {
            let slideTitle = '';
            let slideId = i;
            
            if (i === 0) {
                slideTitle = 'Title Slide';
                slideId = 0;
            } else if (hasObjectives && i === 1) {
                slideTitle = 'Learning Objectives';
                slideId = 1;
            } else {
                const slideIndex = hasObjectives ? i - 2 : i - 1;
                slideTitle = slides[slideIndex]?.title || `Content Slide ${slideIndex + 1}`;
                slideId = hasObjectives ? i : i;
            }
            
            // Create unique filename
            const fileName = `${cleanTitle}_slide_${String(i + 1).padStart(2, '0')}_${timestamp}.jpg`;
            const storageRef = ref(storage, `${storageFolder}/${fileName}`);
            
            console.log(`Uploading slide ${i + 1}/${slideBlobs.length}: ${slideTitle}`);
            console.log(`File path: ${storageRef.fullPath}`);
            
            // Check blob validity
            if (!slideBlobs[i] || slideBlobs[i].size === 0) {
                throw new Error(`Invalid blob for slide ${i + 1}`);
            }
            
            console.log(`Blob size for slide ${i + 1}: ${slideBlobs[i].size} bytes`);
            
            // Upload with metadata
            const metadata = {
                contentType: 'image/jpeg',
                customMetadata: {
                    'title': slideTitle,
                    'slideNumber': String(i + 1),
                    'materialTitle': title,
                    'materialId': materialId,
                    'generatedAt': new Date().toISOString()
                }
            };
            
            try {
                // Upload the blob to Firebase Storage
                const uploadResult = await uploadBytes(storageRef, slideBlobs[i], metadata);
                console.log(`Successfully uploaded slide ${i + 1}:`, uploadResult.metadata.fullPath);
                
                // Get the download URL
                const downloadURL = await getDownloadURL(storageRef);
                console.log(`Download URL for slide ${i + 1}:`, downloadURL);
                
                // Verify the URL is accessible
                if (!downloadURL || !downloadURL.startsWith('https://')) {
                    throw new Error(`Invalid download URL received for slide ${i + 1}`);
                }
                
                slideImages.push({
                    slideId: slideId,
                    title: slideTitle,
                    imageUrl: downloadURL,
                    fileName: fileName,
                    slideNumber: i + 1
                });
                
                console.log(`✓ Slide ${i + 1} uploaded and URL obtained successfully`);
                
            } catch (uploadError) {
                console.error(`Error uploading slide ${i + 1}:`, uploadError);
                throw new Error(`Failed to upload slide ${i + 1}: ${uploadError instanceof Error ? uploadError.message : String(uploadError)}`);
            }
        }
        
        console.log(`✓ Successfully uploaded all ${slideImages.length} slide images to Firebase Storage`);
        console.log('Upload summary:', slideImages.map(img => ({ 
            title: img.title, 
            fileName: img.fileName, 
            hasUrl: !!img.imageUrl 
        })));
        
        return slideImages;
        
    } catch (error) {
        console.error("Firebase Storage upload error:", error);
        throw new Error(`Failed to upload slides to Firebase Storage: ${error instanceof Error ? error.message : String(error)}`);
    }
};

export default function LearningHub() {
    const [materials, setMaterials] = useState<Material[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [previewModal, setPreviewModal] = useState(false);
    const [viewModal, setViewModal] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [description, setDescription] = useState("");
    const [objectives, setObjectives] = useState<string[]>([""]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>("");
    const [slidesGenerating, setSlidesGenerating] = useState<string | null>(null);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [slideData, setSlideData] = useState<Slide[]>([]);

    useEffect(() => {
        const fetchMaterials = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, "learning_hub"));
                const docs = querySnapshot.docs.map((doc) => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        title: data.title || "",
                        description: data.description || "",
                        objectives: data.objectives || [],
                        questions: data.questions || [],
                        slideData: data.slideData || [],
                        presentationData: data.presentationData || null,
                        createdAt: data.createdAt,
                    };
                });
                setMaterials(docs);
            } catch (error) {
                console.error("Error fetching materials:", error);
                setError("Failed to load existing materials");
            }
        };
        fetchMaterials();
    }, []);

    const randomizeAnswers = (questions: Question[]): Question[] => {
        const answerChoices = ["A", "B", "C", "D"];
        return questions.map((q) => {
            const randomIndex = Math.floor(Math.random() * answerChoices.length);
            const newAnswer = answerChoices[randomIndex];
            const correctOption =
                q.options.find((opt) =>
                    opt.startsWith(q.correctAnswer || q.answer)
                ) || q.options[0];
            const otherOptions = q.options.filter(
                (opt) => !opt.startsWith(q.correctAnswer || q.answer)
            );
            const newOptions = [...q.options];
            const correctText = correctOption.substring(3);
            newOptions[randomIndex] = `${newAnswer}) ${correctText}`;
            let optionIndex = 0;
            for (let i = 0; i < 4; i++) {
                if (i !== randomIndex) {
                    if (otherOptions[optionIndex]) {
                        const otherText = otherOptions[optionIndex].substring(3);
                        newOptions[i] = `${answerChoices[i]}) ${otherText}`;
                        optionIndex++;
                    }
                }
            }
            return {
                ...q,
                options: newOptions,
                answer: newAnswer,
                correctAnswer: newAnswer,
            };
        });
    };

    const parseQuestions = (text: string): Question[] => {
        try {
            const questionBlocks = text
                .split(/(?=\d+[\.\)]\s*)/g)
                .filter((block) => block.trim().length > 0);
            const parsedQuestions = questionBlocks.slice(0, 10).map((block, idx) => {
                const lines = block
                    .trim()
                    .split("\n")
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0);
                const question =
                    lines[0]?.replace(/^\d+[\.\)]\s*/, "") || `Question ${idx + 1}`;
                const options = lines
                    .filter((line) => /^[A-D][\.\)]\s*/.test(line))
                    .map((option) => option.trim());
                if (options.length === 0) {
                    return {
                        id: idx + 1,
                        question,
                        options: [
                            "A) Option A",
                            "B) Option B",
                            "C) Option C",
                            "D) Option D",
                        ],
                        answer: "A",
                        correctAnswer: "A",
                    };
                }
                const answerLine = lines.find((line) =>
                    /answer\s*:?\s*[A-D]/i.test(line)
                );
                const answer = answerLine
                    ? answerLine.match(/[A-D]/)?.[0] || "A"
                    : "A";
                return {
                    id: idx + 1,
                    question,
                    options: options.slice(0, 4),
                    answer,
                    correctAnswer: answer,
                };
            });
            return randomizeAnswers(parsedQuestions);
        } catch (error) {
            console.error("Error parsing questions:", error);
            return [];
        }
    };

    const parseSlides = (text: string): Slide[] => {
        try {
            const slideBlocks = text
                .split(/(?=slide\s*\d+)/i)
                .filter((block) => block.trim().length > 0);
            return slideBlocks.slice(0, 10).map((block, idx) => {
                const lines = block
                    .trim()
                    .split("\n")
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0);
                const title =
                    lines[0]?.replace(/^slide\s*\d+\s*:?\s*/i, "") ||
                    `Slide ${idx + 1}`;
                let content = lines.slice(1).join("\n")
                    .replace(/^[-•*]\s*/gm, "")
                    .replace(/\*/g, "")
                    .trim();
                if (content.includes("This slide covers important concepts related to the topic")) {
                    content = content.replace("This slide covers important concepts related to the topic.", "").trim();
                }
                if (!content || content.length === 0) {
                    content = `Key concepts and information about ${title.toLowerCase()}.`;
                }
                if (content.length > 250) {
                    content = content.substring(0, 250) + "...";
                }
                return {
                    id: idx + 1,
                    title,
                    content,
                };
            });
        } catch (error) {
            console.error("Error parsing slides:", error);
            return [];
        }
    };

    const handleGenerate = async () => {
        if (!title || !content) {
            setError("Please fill in all fields.");
            return;
        }
        const wordCount = content.trim().split(/\s+/).length;
        if (wordCount > 500) {
            setError("Content must be 500 words or less");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const qPrompt = `Based on the following content, create exactly 10 multiple-choice questions with varied correct answers (not all A). Format each question as follows:

1. [Question text]
A) [Option A]
B) [Option B] 
C) [Option C]
D) [Option D]
Answer: [A/B/C/D - make sure to vary the correct answers]

Content: ${content}

Make sure:
- Each question tests understanding of key concepts
- Correct answers should be distributed across A, B, C, D options
- Options should be plausible and challenging
- Questions should cover different aspects of the content`;

            const pptPrompt = `Convert the following content into exactly 10 presentation slides with concise, focused content (maximum 2-3 sentences per slide). Format each slide as follows:

Slide 1: [Descriptive Title]
[1-2 sentences explaining this key concept clearly and concisely. Focus on the most important information only. DO NOT use asterisks or any special formatting characters.]

Content: ${content}

Requirements:
- Each slide should focus on one key concept
- Keep explanations very brief and to the point (maximum 4-5 sentences)
- No generic placeholder text
- Make each slide informative but concise
- Avoid lengthy explanations
- DO NOT use asterisks (*) or any special formatting characters
- Use plain text only`;

            console.log("Generating questions...");
            const qText = await fetchGemini(qPrompt);
            console.log("Generating slides...");
            const pptText = await fetchGemini(pptPrompt);
            const parsedQuestions = parseQuestions(qText);
            const parsedSlides = parseSlides(pptText);
            setQuestions(parsedQuestions);
            setSlideData(parsedSlides);
            setShowModal(false);
            setPreviewModal(true);
        } catch (err: any) {
            console.error("Generation error:", err);
            setError(`Failed to generate content: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleViewMaterial = (material: Material) => {
        setSelectedMaterial(material);
        setViewModal(true);
    };

    const handleGenerateSlideImages = async (material: Material) => {
        if (slidesGenerating) {
            setError("Please wait for the current slide generation to complete.");
            return;
        }
        
        if (!material.slideData || material.slideData.length === 0) {
            setError("No slides available for this material");
            return;
        }

        setSlidesGenerating(material.id);
        setError("");
        
        try {
            console.log("=== Starting JPEG Slide Generation ===");
            console.log("Material:", material.title);
            console.log("Material ID:", material.id);
            console.log("Number of content slides:", material.slideData.length);
            console.log("Has objectives:", !!(material.objectives && material.objectives.length > 0));
            
            // Generate slide images
            const slideBlobs = await generateSlideImages(
                material.title,
                material.slideData,
                material.description,
                material.objectives
            );
            
            console.log(`Generated ${slideBlobs.length} slide image blobs`);
            
            // Upload to Firebase Storage
            console.log("=== Starting Firebase Storage Upload ===");
            const slideImages = await uploadSlidesToFirebase(
                slideBlobs,
                material.id,
                material.title,
                material.slideData,
                material.objectives && material.objectives.length > 0
            );
            
            console.log("=== Upload Complete - Updating Firestore ===");
            console.log("Slide images to save:", slideImages);
            
            // Update Firestore document
            const materialRef = doc(db, "learning_hub", material.id);
            const storageFolder = `LearningHub/${material.id}/slides`;
            const presentationData: PresentationData = {
                slides: material.slideData,
                slideImages: slideImages,
                createdAt: Timestamp.now(),
                totalSlides: slideImages.length,
                storageFolder: storageFolder
            };
            // Save both presentationData and a direct link to the Firebase Storage folder
            await updateDoc(materialRef, {
                presentationData: presentationData,
                storageFolderLink: `gs://skcentralmarikina2025.firebasestorage.app/LearningHub/${storageFolder}`
            });
            
            console.log("✓ Firestore document updated successfully");
            
            // Update local state
            setMaterials((prev) =>
                prev.map((m) =>
                    m.id === material.id ? { ...m, presentationData: presentationData } : m
                )
            );

            alert(`SUCCESS! Generated ${slideImages.length} JPEG slide images and saved them to Firebase Storage. All download links are now available in the material view.`);
            
        } catch (error: any) {
            console.error("=== SLIDE GENERATION FAILED ===");
            console.error("Error details:", error);
            setError(`Failed to generate slide images: ${error.message}`);
        } finally {
            setSlidesGenerating(null);
        }
    };

    const handleFinalSave = async () => {
        try {
            const totalSlides = slideData.length + (objectives.filter(obj => obj.trim()).length > 0 ? 2 : 1);
            const presentationData: PresentationData = {
                slides: [], // Do not save slideData in Firestore
                slideImages: [],
                createdAt: Timestamp.now(),
                totalSlides: totalSlides,
                storageFolder: ""
            };
            const docRef = await addDoc(collection(db, "learning_hub"), {
                title,
                description,
                objectives: objectives.filter((obj) => obj.trim() !== ""),
                questions,
                presentationData,
                createdAt: Timestamp.now(),
            });
            setMaterials((prev) => [
                ...prev,
                {
                    id: docRef.id,
                    title,
                    description,
                    objectives: objectives.filter((obj) => obj.trim() !== ""),
                    questions,
                    presentationData,
                    createdAt: Timestamp.now(),
                },
            ]);
            setPreviewModal(false);
            setTitle("");
            setContent("");
            setDescription("");
            setObjectives([""]);
            setQuestions([]);
            setSlideData([]);
            setError("");
        } catch (err: any) {
            console.error("Error saving document:", err);
            setError(`Failed to save: ${err.message}`);
        }
    };

    const updateQuestion = (index: number, field: keyof Question, value: any) => {
        setQuestions((prev) => {
            const updated = [...prev];
            if (updated[index]) {
                updated[index] = { ...updated[index], [field]: value };
            }
            return updated;
        });
    };

    const updateSlide = (index: number, field: keyof Slide, value: any) => {
        setSlideData((prev) => {
            const updated = [...prev];
            if (updated[index]) {
                updated[index] = { ...updated[index], [field]: value };
            }
            return updated;
        });
    };

    const updateQuestionOption = (questionIndex: number, optionIndex: number, value: string) => {
        setQuestions((prev) => {
            const updated = [...prev];
            if (updated[questionIndex] && updated[questionIndex].options[optionIndex] !== undefined) {
                updated[questionIndex].options[optionIndex] = value;
            }
            return updated;
        });
    };

    const addObjective = () => {
        setObjectives((prev) => [...prev, ""]);
    };

    const removeObjective = (index: number) => {
        setObjectives((prev) => prev.filter((_, i) => i !== index));
    };

    const updateObjective = (index: number, value: string) => {
        setObjectives((prev) => {
            const updated = [...prev];
            updated[index] = value;
            return updated;
        });
    };

    return (
        <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
            {error && (
                <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                    {error}
                    <button
                        onClick={() => setError("")}
                        className="ml-2 text-red-900 hover:text-red-700"
                    >
                        ×
                    </button>
                </div>
            )}
            <div className="mb-6 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-semibold text-gray-800">Learning Hub</h1>
                    <p className="text-lg text-gray-600 mt-1">
                        Explore and create learning materials with downloadable JPEG presentation slides.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="bg-[#1167B1] text-white px-6 py-2 rounded-lg shadow-md hover:opacity-90 transition-opacity"
                >
                    Create Learning Material
                </button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-md">
                {materials.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        <p>No learning materials yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {materials.map((m) => (
                            <div
                                key={m.id}
                                className="bg-blue-100 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                                onClick={() => handleViewMaterial(m)}
                            >
                                <h2 className="font-bold text-lg text-gray-800 mb-2">{m.title}</h2>
                                {m.description && (
                                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{m.description}</p>
                                )}
                                <div className="text-sm text-gray-600">
                                    <p>📝 {m.questions?.length || 0} Questions</p>
                                    <p>📊 {m.slideData?.length || 0} Content Slides</p>
                                    <p>🎯 {m.objectives?.length || 0} Objectives</p>
                                    {m.presentationData && m.presentationData.slideImages.length > 0 && (
                                        <p>🖼️ Images: {m.presentationData.slideImages.length} JPEG slides</p>
                                    )}
                                </div>
                                <div className="mt-4 space-y-2">
                                    {m.slideData && m.slideData.length > 0 && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleGenerateSlideImages(m);
                                            }}
                                            disabled={slidesGenerating === m.id}
                                            className="w-full bg-purple-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-600 disabled:opacity-50 transition-colors"
                                        >
                                            {slidesGenerating === m.id ? "Generating Images..." : "🖼️ Generate JPEG Slides"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
                    <div className="bg-white p-6 rounded-xl shadow-lg w-[600px] max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Create Learning Material</h2>
                        <input
                            type="text"
                            placeholder="Enter module title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full border rounded-lg p-2 mb-3 focus:border-[#1167B1] outline-none"
                        />
                        <textarea
                            placeholder="Enter module description (optional)"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full border rounded-lg p-2 mb-3 h-20 resize-none focus:border-[#1167B1] outline-none"
                        />
                        <div className="mb-3">
                            <label className="block text-sm font-medium mb-2">Learning Objectives</label>
                            {objectives.map((objective, index) => (
                                <div key={index} className="flex gap-2 mb-2">
                                    <input
                                        type="text"
                                        placeholder={`Learning objective ${index + 1}`}
                                        value={objective}
                                        onChange={(e) => updateObjective(index, e.target.value)}
                                        className="flex-1 border rounded-lg p-2 focus:border-[#1167B1] outline-none"
                                    />
                                    {objectives.length > 1 && (
                                        <button
                                            onClick={() => removeObjective(index)}
                                            className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}
                            <button
                                onClick={addObjective}
                                className="text-sm text-[#1167B1] hover:text-blue-700 transition-colors"
                            >
                                + Add another objective
                            </button>
                        </div>
                        <textarea
                            placeholder="Enter content (max 500 words) - This will be used to generate questions and slides"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            className="w-full border rounded-lg p-2 mb-3 h-40 resize-none focus:border-[#1167B1] outline-none"
                        />
                        <div className="text-sm text-gray-500 mb-4">
                            Word count:{" "}
                            {
                                content
                                    .trim()
                                    .split(/\s+/)
                                    .filter((word) => word.length > 0).length
                            }
                            /500
                        </div>
                        <div className="text-sm text-blue-600 mb-4">
                            💡 Content is only used for generation and won't be stored in the database.
                        </div>
                        <div className="flex justify-end space-x-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowModal(false);
                                    setError("");
                                }}
                                className="px-4 py-2 rounded-lg border hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleGenerate}
                                disabled={loading || !title || !content}
                                className="bg-[#1167B1] text-white px-4 py-2 rounded-lg shadow-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                            >
                                {loading ? "Generating..." : "Generate"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {previewModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
                    <div className="bg-white p-6 rounded-xl shadow-lg w-[800px] max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Preview & Edit Content</h2>
                        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                            <h3 className="font-semibold mb-2">Module Information</h3>
                            <p>
                                <strong>Title:</strong> {title}
                            </p>
                            {description && (
                                <p>
                                    <strong>Description:</strong> {description}
                                </p>
                            )}
                            {objectives.filter((obj) => obj.trim()).length > 0 && (
                                <div>
                                    <strong>Objectives:</strong>
                                    <ul className="list-disc ml-5">
                                        {objectives
                                            .filter((obj) => obj.trim())
                                            .map((obj, idx) => (
                                                <li key={idx}>{obj}</li>
                                            ))}
                                    </ul>
                                </div>
                            )}
                            <div className="mt-2 text-sm text-purple-600">
                                <strong>Total Slides:</strong> {slideData.length + (objectives.filter(obj => obj.trim()).length > 0 ? 2 : 1)} (including title and objectives slides)
                            </div>
                        </div>
                        <div className="mb-6">
                            <h3 className="text-lg font-semibold mb-3">Questions ({questions.length})</h3>
                            {questions.length === 0 ? (
                                <p className="text-gray-500 italic">
                                    No questions generated. Try regenerating with different content.
                                </p>
                            ) : (
                                <div className="space-y-4 max-h-60 overflow-y-auto">
                                    {questions.map((q, idx) => (
                                        <div key={idx} className="p-4 border rounded-lg">
                                            <label className="block text-sm font-medium mb-1">
                                                Question {idx + 1}:
                                            </label>
                                            <input
                                                className="w-full border p-2 mb-2 rounded focus:border-[#1167B1] outline-none"
                                                value={q.question || ""}
                                                onChange={(e) => updateQuestion(idx, "question", e.target.value)}
                                                placeholder="Enter question text"
                                            />
                                            <label className="block text-sm font-medium mb-1">Options:</label>
                                            {(q.options || []).map((opt: string, i: number) => (
                                                <input
                                                    key={i}
                                                    className="w-full border p-1 mb-1 rounded focus:border-[#1167B1] outline-none"
                                                    value={opt || ""}
                                                    onChange={(e) => updateQuestionOption(idx, i, e.target.value)}
                                                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                                                />
                                            ))}
                                            <label className="block text-sm font-medium mb-1">
                                                Correct Answer:
                                            </label>
                                            <select
                                                className="w-full border p-1 rounded focus:border-[#1167B1] outline-none"
                                                value={q.correctAnswer || q.answer || "A"}
                                                onChange={(e) => {
                                                    updateQuestion(idx, "answer", e.target.value);
                                                    updateQuestion(idx, "correctAnswer", e.target.value);
                                                }}
                                            >
                                                <option value="A">A</option>
                                                <option value="B">B</option>
                                                <option value="C">C</option>
                                                <option value="D">D</option>
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="mb-6">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="text-lg font-semibold">
                                    Presentation Slides (Max 10: {slideData.length})
                                </h3>
                            </div>
                            {slideData.length === 0 ? (
                                <p className="text-gray-500 italic">
                                    No slides generated. Try regenerating with different content.
                                </p>
                            ) : (
                                <div className="space-y-4 max-h-60 overflow-y-auto">
                                    {slideData.slice(0, 10).map((s, idx) => (
                                        <div key={idx} className="p-4 border rounded-lg">
                                            <label className="block text-sm font-medium mb-1">
                                                Slide {idx + 1} Title:
                                            </label>
                                            <input
                                                className="w-full border p-2 mb-2 rounded focus:border-[#1167B1] outline-none"
                                                value={s.title || ""}
                                                onChange={(e) => updateSlide(idx, "title", e.target.value)}
                                                placeholder="Enter slide title"
                                            />
                                            <label className="block text-sm font-medium mb-1">
                                                Content (Keep it concise for presentation):
                                            </label>
                                            <textarea
                                                className="w-full border p-2 rounded focus:border-[#1167B1] outline-none h-20"
                                                value={(s.content || "").replace(/\*/g, "")}
                                                onChange={(e) => {
                                                    const newContent = e.target.value.replace(/\*/g, "");
                                                    const limitedContent =
                                                        newContent.length > 250
                                                            ? newContent.substring(0, 250)
                                                            : newContent;
                                                    updateSlide(idx, "content", limitedContent);
                                                }}
                                                placeholder="Enter slide content (max 250 characters, no asterisks)"
                                                maxLength={250}
                                            />
                                            <div className="text-xs text-gray-500 mt-1">
                                                {(s.content || "").replace(/\*/g, "").length}/250 characters
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="flex justify-between mt-6">
                            <button
                                type="button"
                                onClick={handleGenerate}
                                disabled={loading}
                                className="bg-orange-600 text-white px-4 py-2 rounded-lg shadow-md hover:opacity-90 disabled:opacity-50 transition-opacity"
                            >
                                {loading ? "Regenerating..." : "Regenerate"}
                            </button>
                            <div className="flex space-x-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreviewModal(false);
                                        setError("");
                                    }}
                                    className="px-4 py-2 rounded-lg border hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFinalSave}
                                    disabled={questions.length === 0 && slideData.length === 0}
                                    className="bg-green-600 text-white px-4 py-2 rounded-lg shadow-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                                >
                                    Save to Database
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {viewModal && selectedMaterial && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
                    <div className="bg-white p-6 rounded-xl shadow-lg w-[900px] max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">{selectedMaterial.title}</h2>
                                {selectedMaterial.description && (
                                    <p className="text-gray-600 mt-2">{selectedMaterial.description}</p>
                                )}
                            </div>
                            <button
                                onClick={() => {
                                    setViewModal(false);
                                    setSelectedMaterial(null);
                                }}
                                className="text-gray-500 hover:text-gray-700 text-2xl"
                            >
                                ×
                            </button>
                        </div>
                        {selectedMaterial.objectives && selectedMaterial.objectives.length > 0 && (
                            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                                <h3 className="text-lg font-semibold mb-3 text-gray-700">Learning Objectives</h3>
                                <ul className="space-y-1">
                                    {selectedMaterial.objectives.map((objective, idx) => (
                                        <li key={idx} className="flex items-start">
                                            <span className="text-blue-600 mr-2">🎯</span>
                                            <span className="text-gray-700">{objective}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {selectedMaterial.questions && selectedMaterial.questions.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-lg font-semibold mb-3 text-gray-700">
                                    Questions ({selectedMaterial.questions.length})
                                </h3>
                                <div className="space-y-4">
                                    {selectedMaterial.questions.map((q, idx) => (
                                        <div key={idx} className="bg-blue-50 p-4 rounded-lg border">
                                            <h4 className="font-medium text-gray-800 mb-2">
                                                {idx + 1}. {q.question}
                                            </h4>
                                            <div className="space-y-1 mb-2">
                                                {(q.options || []).map((option, i) => {
                                                    const correctAnswer = q.correctAnswer || q.answer || "";
                                                    const isCorrect = option.startsWith(correctAnswer);
                                                    return (
                                                        <div 
                                                            key={i} 
                                                            className={`p-2 rounded ${
                                                                isCorrect
                                                                    ? "bg-green-100 border border-green-300 font-medium"
                                                                    : "bg-white border"
                                                            }`}
                                                        >
                                                            {option}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <div className="text-sm font-medium text-green-700">
                                                ✓ Correct Answer: {q.correctAnswer || q.answer}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {selectedMaterial.slideData && selectedMaterial.slideData.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-lg font-semibold mb-3 text-gray-700">
                                    Presentation Slides Preview (Max 10: {Math.min(selectedMaterial.slideData.length, 10)})
                                </h3>
                                <div className="space-y-4">
                                    {selectedMaterial.slideData.slice(0, 10).map((slide, idx) => (
                                        <div key={idx} className="bg-purple-50 p-4 rounded-lg border">
                                            <h4 className="font-bold text-lg text-gray-800 mb-3">
                                                Slide {idx + 1}: {slide.title}
                                            </h4>
                                            <div className="text-gray-700 whitespace-pre-line">
                                                {slide.content.length > 250
                                                    ? slide.content.substring(0, 250) + "..."
                                                    : slide.content}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-2">
                                                {slide.content.length} characters
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {selectedMaterial.presentationData && (
                            <div className="mb-6 p-4 bg-purple-50 rounded-lg">
                                <h3 className="text-lg font-semibold mb-3 text-gray-700">Presentation Information</h3>
                                <div className="text-sm text-gray-700">
                                    <p><strong>Total Slides:</strong> {selectedMaterial.presentationData.totalSlides}</p>
                                    <p><strong>Content Slides:</strong> {selectedMaterial.presentationData.slides.length}</p>
                                    <p><strong>Generated Images:</strong> {selectedMaterial.presentationData.slideImages.length}</p>
                                    <p><strong>Created:</strong> {(() => {
                                        const date = convertTimestamp(selectedMaterial.presentationData.createdAt);
                                        return date ? date.toLocaleDateString() : "Unknown date";
                                    })()}</p>
                                    {selectedMaterial.presentationData.slideImages.length > 0 && (
                                        <p><strong>Status:</strong> JPEG slide images generated and stored in Firebase ✓</p>
                                    )}
                                    {selectedMaterial.presentationData.storageFolder && (
                                        <p><strong>Storage Path:</strong> {selectedMaterial.presentationData.storageFolder}</p>
                                    )}
                                </div>
                                {selectedMaterial.presentationData.slideImages.length > 0 && (
                                    <div className="mt-4">
                                        <h4 className="font-medium mb-2">Generated Slide Images:</h4>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                            {selectedMaterial.presentationData.slideImages.map((slideImage, idx) => (
                                                <div key={idx} className="border rounded-lg p-3 bg-white">
                                                    <div className="text-xs font-medium mb-2 truncate" title={slideImage.title}>
                                                        Slide {slideImage.slideNumber}: {slideImage.title}
                                                    </div>
                                                    <div className="text-xs text-gray-500 mb-2">
                                                        {slideImage.fileName}
                                                    </div>
                                                    <a
                                                        href={slideImage.imageUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="block bg-blue-500 text-white px-2 py-1 rounded text-xs text-center hover:bg-blue-600 transition-colors"
                                                    >
                                                        Download JPEG
                                                    </a>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-3 text-xs text-gray-600">
                                            <p>All {selectedMaterial.presentationData.slideImages.length} slide images are stored in Firebase Storage with direct download links.</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        {selectedMaterial.createdAt && (
                            <div className="text-sm text-gray-500 border-t pt-4">
                                Material Created:{" "}
                                {(() => {
                                    const date = convertTimestamp(selectedMaterial.createdAt);
                                    return date ? date.toLocaleDateString() : "Unknown date";
                                })()}
                            </div>
                        )}
                        <div className="flex justify-end mt-6">
                            <button
                                onClick={() => {
                                    setViewModal(false);
                                    setSelectedMaterial(null);
                                }}
                                className="bg-gray-600 text-white px-6 py-2 rounded-lg shadow-md hover:opacity-90 transition-opacity"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <Navbar />
        </div>
    );
}