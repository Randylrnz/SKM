/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/no-unescaped-entities */
 
"use client";
import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import Navbar from "../../../Components/Navbar";

const TransparencyReport = () => {
  const [showViewer, setShowViewer] = useState(false);
  const [currentPDF, setCurrentPDF] = useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = useState<string>("");
  const [pdfFiles, setPdfFiles] = useState<{
    projectBrief: string | null;
    projectDesign: string | null;
  }>({
    projectBrief: null,
    projectDesign: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadStatus, setLoadStatus] = useState<string>("");

  // Load PDFs from localStorage on component mount
  useEffect(() => {
    const loadGeneratedPDFs = () => {
      try {
        const designPdf = localStorage.getItem("projectDesignPdf");
        const briefPdf = localStorage.getItem("projectBriefPdf");
        
        if (designPdf || briefPdf) {
          setPdfFiles({
            projectDesign: designPdf,
            projectBrief: briefPdf
          });
          
          const loadedCount = (designPdf ? 1 : 0) + (briefPdf ? 1 : 0);
          setLoadStatus(`✅ Loaded ${loadedCount} generated PDF${loadedCount > 1 ? 's' : ''} from previous session`);
          
          // Clear the status message after 5 seconds
          setTimeout(() => setLoadStatus(""), 5000);
        } else {
          setLoadStatus("No previously generated PDFs found. Generate new documents or upload existing PDFs.");
          setTimeout(() => setLoadStatus(""), 5000);
        }
      } catch (error) {
        console.error("Error loading PDFs from localStorage:", error);
        setLoadStatus("Error loading previously generated PDFs.");
        setTimeout(() => setLoadStatus(""), 5000);
      }
    };

    loadGeneratedPDFs();
  }, []);

  // Clear stored PDFs function
  const clearStoredPDFs = () => {
    localStorage.removeItem("projectDesignPdf");
    localStorage.removeItem("projectBriefPdf");
    setPdfFiles({
      projectBrief: null,
      projectDesign: null
    });
    setLoadStatus("✅ Cleared all stored PDFs");
    setTimeout(() => setLoadStatus(""), 3000);
  };

  // Handle file upload for PDF viewing
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, type: 'brief' | 'design') => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      const fileURL = URL.createObjectURL(file);
      setPdfFiles(prev => ({
        ...prev,
        [type === 'brief' ? 'projectBrief' : 'projectDesign']: fileURL
      }));
      setLoadStatus(`✅ Uploaded ${type === 'brief' ? 'Project Brief' : 'Project Design'} PDF`);
      setTimeout(() => setLoadStatus(""), 3000);
    } else {
      setLoadStatus("❌ Please select a valid PDF file");
      setTimeout(() => setLoadStatus(""), 3000);
    }
  };

  // Open PDF viewer
  const openPDFViewer = (pdfUrl: string, title: string) => {
    if (pdfUrl) {
      setCurrentPDF(pdfUrl);
      setCurrentTitle(title);
      setShowViewer(true);
    }
  };

  // Close PDF viewer
  const closePDFViewer = () => {
    setShowViewer(false);
    setCurrentPDF(null);
    setCurrentTitle("");
  };

  // Download PDF
  const downloadPDF = (pdfUrl: string, filename: string) => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setLoadStatus(`✅ Downloaded ${filename}`);
      setTimeout(() => setLoadStatus(""), 3000);
    }
  };

  // PDF Viewer Component
  const PDFViewer = () => {
    if (!showViewer || !currentPDF) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg w-11/12 h-5/6 max-w-6xl flex flex-col">
          {/* Header */}
          <div className="bg-[#1167B1] text-white px-6 py-4 rounded-t-lg flex justify-between items-center">
            <h3 className="text-xl font-semibold">{currentTitle}</h3>
            <div className="flex gap-2">
              <button
                onClick={() => downloadPDF(currentPDF, `${currentTitle}.pdf`)}
                className="bg-white text-[#1167B1] px-4 py-2 rounded hover:bg-gray-100 text-sm"
              >
                📥 Download
              </button>
              <button
                onClick={closePDFViewer}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 text-sm"
              >
                ✕ Close
              </button>
            </div>
          </div>
          
          {/* PDF Content */}
          <div className="flex-1 p-4 overflow-hidden">
            <iframe
              src={currentPDF}
              className="w-full h-full border-0"
              title={currentTitle}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* PDF Viewer Modal */}
      <PDFViewer />
      
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800 text-center">Transparency Report</h1>
        <p className="text-lg text-gray-600 mt-1 text-left">
          Create reports and activities for internal tracking.
        </p>
      </div>

      <div className="w-full bg-white rounded-xl shadow-md">
        {/* Blue Header */}
        <div className="relative bg-[#1167B1] text-white px-6 py-4 rounded-t-xl">
          <Link href="/transparency-report">
            <button className="absolute left-6 top-1/2 -translate-y-1/2 text-xl hover:opacity-80">
              ←
            </button>
          </Link>
          <h2 className="text-center text-3xl font-semibold">Generated PDF Viewer</h2>
        </div>

        {/* Content Section */}
        <div className="p-6">
          {/* Status Messages */}
          {loadStatus && (
            <div className={`mb-6 p-4 rounded-lg border ${
              loadStatus.includes("✅") 
                ? "bg-green-50 text-green-700 border-green-200"
                : loadStatus.includes("❌")
                ? "bg-red-50 text-red-700 border-red-200" 
                : "bg-blue-50 text-blue-700 border-blue-200"
            }`}>
              {loadStatus}
            </div>
          )}

          {/* Instructions */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-blue-800 mb-2">How to view your PDFs:</h3>
            <ol className="text-sm text-blue-700 space-y-1">
              <li>1. <strong>Auto-loaded:</strong> Previously generated PDFs are automatically loaded</li>
              <li>2. <strong>Upload new:</strong> Click "Upload" to select different PDF files</li>
              <li>3. <strong>View:</strong> Click "View" to open the PDF in full-screen viewer</li>
              <li>4. <strong>Download:</strong> Re-download PDFs anytime</li>
            </ol>
          </div>

          {/* Action Buttons */}
          <div className="mb-6 flex justify-center gap-4">
            <Link href="/transparency-report/Project-Design-Brief">
              <button className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 font-semibold">
                🔄 Generate New Documents
              </button>
            </Link>
            <button
              onClick={clearStoredPDFs}
              className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 font-semibold"
            >
              🗑️ Clear All PDFs
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Project Brief Section */}
            <div className="w-full p-6">
              <h3 className="text-2xl font-semibold text-gray-800 mb-4 text-center">
                Project Brief
                {pdfFiles.projectBrief && (
                  <span className="text-sm text-green-600 ml-2">✅ Loaded</span>
                )}
              </h3>

              {/* PDF Preview or Upload Area */}
              <div className="mb-4 flex justify-center">
                <div className="w-[500px] h-[500px] bg-gray-100 border-4 border-dashed border-[#1167B1] rounded-xl overflow-hidden flex items-center justify-center">
                  {pdfFiles.projectBrief ? (
                    <iframe
                      src={pdfFiles.projectBrief}
                      className="w-full h-full border-0"
                      title="Project Brief Preview"
                    />
                  ) : (
                    <div className="text-center">
                      <div className="text-6xl text-gray-400 mb-4">📄</div>
                      <p className="text-gray-500 mb-4">No Project Brief PDF</p>
                      <p className="text-sm text-gray-400 mb-4">
                        Generate from the previous page or upload manually
                      </p>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-[#1167B1] text-white px-4 py-2 rounded hover:bg-[#0c5b8d]"
                      >
                        Upload Project Brief PDF
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Hidden file input for Project Brief */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={(e) => handleFileUpload(e, 'brief')}
                className="hidden"
              />

              {/* Buttons */}
              <div className="flex justify-center gap-4 mt-4">
                {pdfFiles.projectBrief ? (
                  <>
                    <button
                      onClick={() => openPDFViewer(pdfFiles.projectBrief!, "Project Brief")}
                      className="bg-yellow-500 text-white px-6 py-3 rounded-md hover:bg-yellow-600 w-[150px] font-semibold"
                    >
                      👁️ View
                    </button>
                    <button
                      onClick={() => downloadPDF(pdfFiles.projectBrief!, "Project_Brief.pdf")}
                      className="bg-[#1167B1] text-white px-6 py-3 rounded-md hover:bg-[#0c5b8d] w-[150px] font-semibold"
                    >
                      📥 Download
                    </button>
                  </>
                ) : (
                  <div className="text-center text-gray-500">
                    <p className="mb-2">No PDF available</p>
                  </div>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-gray-500 text-white px-6 py-3 rounded-md hover:bg-gray-600 w-[150px] font-semibold"
                >
                  📁 {pdfFiles.projectBrief ? 'Replace' : 'Upload'}
                </button>
              </div>
            </div>

            {/* Project Design Section */}
            <div className="w-full p-6">
              <h3 className="text-2xl font-semibold text-gray-800 mb-4 text-center">
                Project Design
                {pdfFiles.projectDesign && (
                  <span className="text-sm text-green-600 ml-2">✅ Loaded</span>
                )}
              </h3>

              {/* PDF Preview or Upload Area */}
              <div className="mb-4 flex justify-center">
                <div className="w-[500px] h-[500px] bg-gray-100 border-4 border-dashed border-[#1167B1] rounded-xl overflow-hidden flex items-center justify-center">
                  {pdfFiles.projectDesign ? (
                    <iframe
                      src={pdfFiles.projectDesign}
                      className="w-full h-full border-0"
                      title="Project Design Preview"
                    />
                  ) : (
                    <div className="text-center">
                      <div className="text-6xl text-gray-400 mb-4">📄</div>
                      <p className="text-gray-500 mb-4">No Project Design PDF</p>
                      <p className="text-sm text-gray-400 mb-4">
                        Generate from the previous page or upload manually
                      </p>
                      <button
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = '.pdf';
                          input.onchange = (e) => handleFileUpload(e as any, 'design');
                          input.click();
                        }}
                        className="bg-[#1167B1] text-white px-4 py-2 rounded hover:bg-[#0c5b8d]"
                      >
                        Upload Project Design PDF
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-center gap-4 mt-4">
                {pdfFiles.projectDesign ? (
                  <>
                    <button
                      onClick={() => openPDFViewer(pdfFiles.projectDesign!, "Project Design")}
                      className="bg-yellow-500 text-white px-6 py-3 rounded-md hover:bg-yellow-600 w-[150px] font-semibold"
                    >
                      👁️ View
                    </button>
                    <button
                      onClick={() => downloadPDF(pdfFiles.projectDesign!, "Project_Design.pdf")}
                      className="bg-[#1167B1] text-white px-6 py-3 rounded-md hover:bg-[#0c5b8d] w-[150px] font-semibold"
                    >
                      📥 Download
                    </button>
                  </>
                ) : (
                  <div className="text-center text-gray-500">
                    <p className="mb-2">No PDF available</p>
                  </div>
                )}
                <button
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.pdf';
                    input.onchange = (e) => handleFileUpload(e as any, 'design');
                    input.click();
                  }}
                  className="bg-gray-500 text-white px-6 py-3 rounded-md hover:bg-gray-600 w-[150px] font-semibold"
                >
                  📁 {pdfFiles.projectDesign ? 'Replace' : 'Upload'}
                </button>
              </div>
            </div>
          </div>

          {/* Summary Section */}
          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-700 mb-2">Current Status:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
              <div className="flex items-center">
                <span className="font-medium mr-2">Project Brief:</span>
                {pdfFiles.projectBrief ? (
                  <span className="text-green-600">✅ Ready to view</span>
                ) : (
                  <span className="text-red-600">❌ Not available</span>
                )}
              </div>
              <div className="flex items-center">
                <span className="font-medium mr-2">Project Design:</span>
                {pdfFiles.projectDesign ? (
                  <span className="text-green-600">✅ Ready to view</span>
                ) : (
                  <span className="text-red-600">❌ Not available</span>
                )}
              </div>
            </div>
          </div>

          {/* Tips Section */}
          <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <h3 className="font-semibold text-yellow-800 mb-2">💡 Tips:</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• PDFs generated from the previous page are automatically loaded here</li>
              <li>• The viewer supports zooming, scrolling, and full-screen viewing</li>
              <li>• You can re-download PDFs anytime using the download button</li>
              <li>• Upload new PDFs to replace the current ones</li>
              <li>• Clear all PDFs if you want to start fresh</li>
            </ul>
          </div>
        </div>
      </div>
      
      <Navbar />
    </div>
  );
};

export default TransparencyReport;