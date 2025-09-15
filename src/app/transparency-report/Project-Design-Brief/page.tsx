/* eslint-disable @typescript-eslint/no-unused-vars */
 
"use client";
import { useState, ChangeEvent } from "react";
import Link from "next/link";
import Navbar from "../../Components/Navbar";
import jsPDF from "jspdf";

const ProjectDesignBrief = () => {
  // 👇 Replace with your actual Gemini API Key
  const GEMINI_API_KEY = "AIzaSyCl6OoG6bFHMHmnaeT0OMSoNfIuhCw5_XA";

  const [formData, setFormData] = useState({
    title: "",
    location: "",
    reason: "",
    goal: "",
    participants: "",
    activityDetails: "",
    plan: "",
    activityType: "",
    budget: "",
  });

  const [alertMessage, setAlertMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPDFs, setGeneratedPDFs] = useState<{
    design: string | null;
    brief: string | null;
  }>({
    design: null,
    brief: null
  });

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Enhanced function to call Gemini API with better error handling
  const generateWithGemini = async (prompt: string) => {
    try {
      console.log("Calling Gemini API...");
      
      const requestBody = {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH", 
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      };

      console.log("Request body:", JSON.stringify(requestBody, null, 2));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      console.log("Response status:", response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error Response:", errorText);
        
        let errorMessage = "Failed to generate content";
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error?.message || errorMessage;
        } catch (e) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("API Response:", data);

      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error("Invalid response format from API");
      }

      return data.candidates[0].content.parts[0].text as string;
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      throw error;
    }
  };

  // Generate Project Design content
  const generateProjectDesign = async () => {
    const prompt = `
Based on the following information, create a comprehensive Project Design document:

User Input:
- Title: ${formData.title}
- Location: ${formData.location}
- Reason: ${formData.reason}
- Goal: ${formData.goal}
- Participants: ${formData.participants}
- Activity Details: ${formData.activityDetails}
- Plan: ${formData.plan}
- Activity Type: ${formData.activityType}
- Budget: ${formData.budget}

Please structure the response with the following sections (use these exact headings):

PROJECT TITLE:
RATIONALE / BACKGROUND:
OBJECTIVES:
PARTICIPANTS:
VENUE / LOCATION:
ACTIVITY DESCRIPTION / FLOW OF EVENTS:
METHODOLOGY / STRATEGIES:
TYPE OF ACTIVITY:
BUDGET:
EXPECTED OUTCOMES:

Make it professional and comprehensive. Each section should be detailed and well-structured. Write in a formal, professional tone suitable for official documentation.
    `;

    return await generateWithGemini(prompt);
  };

  // Generate Project Brief content
  const generateProjectBrief = async () => {
    const prompt = `
Based on the following information, create a concise Project Brief document:

User Input:
- Title: ${formData.title}
- Location: ${formData.location}
- Reason: ${formData.reason}
- Goal: ${formData.goal}
- Participants: ${formData.participants}
- Activity Details: ${formData.activityDetails}
- Plan: ${formData.plan}
- Activity Type: ${formData.activityType}
- Budget: ${formData.budget}

Please structure the response with the following sections (use these exact headings):

LOCATION OF THE PROJECT:
PROPOSED IMPLEMENTING AGENCY:
OBJECTIVE/S:
TARGET PHYSICAL OUTPUT:
TARGET BENEFICIARIES:
BUDGET:
TARGET DATE OF IMPLEMENTATION:

Keep it concise but informative. Each section should be clear and to the point. Write in a formal, professional tone suitable for official documentation.
    `;

    return await generateWithGemini(prompt);
  };

  // Enhanced PDF generation function that stores PDFs properly
  const generatePDF = (content: string, filename: string, type: 'design' | 'brief'): string => {
    try {
      const pdf = new jsPDF();
      const pageHeight = pdf.internal.pageSize.height;
      const pageWidth = pdf.internal.pageSize.width;
      const margin = 20;
      const lineHeight = 7;
      let y = margin;

      const lines = content.split("\n");
      
      lines.forEach((line) => {
        if (y > pageHeight - margin - 20) {
          pdf.addPage();
          y = margin;
        }
        if (line.trim().endsWith(":") && line.trim() === line.trim().toUpperCase()) {
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(14);
          y += 5;
        } else if (line.trim().length === 0) {
          y += lineHeight;
          return;
        } else {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(11);
        }
        const maxWidth = pageWidth - 2 * margin;
        const splitLines = pdf.splitTextToSize(line.trim(), maxWidth);

        splitLines.forEach((splitLine: string) => {
          if (y > pageHeight - margin - 20) {
            pdf.addPage();
            y = margin;
          }
          pdf.text(splitLine, margin, y);
          y += lineHeight;
        });

        if (line.trim().endsWith(":") && line.trim() === line.trim().toUpperCase()) {
          y += 3;
        }
      });

      // Create blob and URL
      const pdfBlob = pdf.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);

      // Store in localStorage with error handling
      try {
        const storageKey = type === 'design' ? 'projectDesignPdf' : 'projectBriefPdf';
        localStorage.setItem(storageKey, pdfUrl);
        console.log(`✅ Stored ${type} PDF in localStorage:`, storageKey);
      } catch (storageError) {
        console.error("Error storing PDF in localStorage:", storageError);
        // Still continue with download even if localStorage fails
      }

      // Update local state
      setGeneratedPDFs(prev => ({
        ...prev,
        [type]: pdfUrl
      }));

      // Download the PDF
      pdf.save(filename);

      return pdfUrl;
    } catch (error) {
      console.error("Error generating PDF:", error);
      throw new Error("Failed to generate PDF");
    }
  };

  const handleGenerate = async () => {
    // Validate form data
    const emptyFields = Object.entries(formData)
      .filter(([key, value]) => value.trim() === "")
      .map(([key]) => key);

    if (emptyFields.length > 0) {
      setAlertMessage(`Please fill in all fields. Missing: ${emptyFields.join(", ")}`);
      return;
    }

    // Confirm generation
    const isConfirmed = window.confirm(
      "Are you sure you want to generate the Project Design and Project Brief documents?"
    );
    
    if (!isConfirmed) {
      setAlertMessage("Document generation cancelled.");
      return;
    }

    setIsLoading(true);
    setAlertMessage("");

    try {
      console.log("Starting document generation...");
      
      // Generate both documents
      const [projectDesignContent, projectBriefContent] = await Promise.all([
        generateProjectDesign(),
        generateProjectBrief(),
      ]);

      console.log("Documents generated, creating PDFs...");

      // Generate PDFs and store them
      const designUrl = generatePDF(
        projectDesignContent, 
        `${formData.title || "Project"}_Design.pdf`,
        'design'
      );
      const briefUrl = generatePDF(
        projectBriefContent, 
        `${formData.title || "Project"}_Brief.pdf`,
        'brief'
      );

      setAlertMessage(
        "✅ Both Project Design and Project Brief have been generated, downloaded, and stored successfully! You can now view them in the PDF viewer page."
      );
      
      console.log("Process completed successfully");
      console.log("Generated PDFs URLs:", { designUrl, briefUrl });
      
    } catch (error) {
      console.error("Error in handleGenerate:", error);
      
      let errorMessage = "❌ Error generating documents. ";
      
      if (error instanceof Error) {
        if (error.message.includes("API key")) {
          errorMessage += "Please check your Gemini API key.";
        } else if (error.message.includes("quota")) {
          errorMessage += "API quota exceeded. Please try again later.";
        } else if (error.message.includes("network") || error.message.includes("fetch")) {
          errorMessage += "Network error. Please check your internet connection.";
        } else {
          errorMessage += error.message;
        }
      } else {
        errorMessage += "Unknown error occurred.";
      }
      
      setAlertMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Test API connection function
  const testApiConnection = async () => {
    setIsLoading(true);
    try {
      await generateWithGemini("Hello, this is a test. Please respond with 'API connection successful'.");
      setAlertMessage("✅ API connection test successful!");
    }
        catch (error) {
      console.error("Error testing API connection:", error);
      setAlertMessage("❌ API connection test failed. Please check your Gemini API key or network.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="max-w-4xl mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
        <h1 className="text-2xl font-bold mb-4">Project Design Brief Generator</h1>

        {alertMessage && (
          <div className="mb-4 p-3 bg-gray-100 border border-gray-300 rounded">
            {alertMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          <input
            type="text"
            name="title"
            placeholder="Project Title"
            value={formData.title}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="location"
            placeholder="Location"
            value={formData.location}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <textarea
            name="reason"
            placeholder="Rationale / Reason"
            value={formData.reason}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <textarea
            name="goal"
            placeholder="Goal / Objectives"
            value={formData.goal}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="participants"
            placeholder="Participants"
            value={formData.participants}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <textarea
            name="activityDetails"
            placeholder="Activity Details"
            value={formData.activityDetails}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <textarea
            name="plan"
            placeholder="Plan / Flow of Activities"
            value={formData.plan}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="activityType"
            placeholder="Type of Activity"
            value={formData.activityType}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
          <input
            type="text"
            name="budget"
            placeholder="Budget"
            value={formData.budget}
            onChange={handleInputChange}
            className="border p-2 rounded"
          />
        </div>

        <div className="flex gap-4 mt-6">
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            {isLoading ? "Generating..." : "Generate Documents"}
          </button>

          <button
            onClick={testApiConnection}
            disabled={isLoading}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {isLoading ? "Testing..." : "Test API Connection"}
          </button>

          <Link href="/transparency-report/Project-Design-Brief/PDBFile" className="ml-auto">
            <button className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
              View Generated PDFs
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProjectDesignBrief;
