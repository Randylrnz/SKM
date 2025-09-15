"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "../../Components/Navbar";
import { jsPDF } from "jspdf";

type FileInput = {
  id: number;
  file: File | null;
};

const DocumentationReport = () => {
  const sections = [
    "Photo of Tarpaulin",
    "Photo of Foods",
    "Photo of Program Proper",
    "Photo of Meeting/Planning",
    "Photo of Attendees",
    "Photo with SK Officials",
    "Others",
  ];

  const [communityEvent, setCommunityEvent] = useState("");
  const [fileInputsBySection, setFileInputsBySection] = useState<Record<string, FileInput[]>>(() => {
    const initialState: Record<string, FileInput[]> = {};
    sections.forEach((section) => {
      initialState[section] = [{ id: Date.now(), file: null }];
    });
    return initialState;
  });
  const [isFormIncomplete, setIsFormIncomplete] = useState(false);
  const router = useRouter();

  const handleFileChange = (section: string, id: number, file: File | null) => {
    setFileInputsBySection((prev) => ({
      ...prev,
      [section]: prev[section].map((input) =>
        input.id === id ? { ...input, file } : input
      ),
    }));
  };

  const handleAddNewInput = (section: string) => {
    setFileInputsBySection((prev) => ({
      ...prev,
      [section]: [...prev[section], { id: Date.now() + Math.random(), file: null }],
    }));
  };

  const handleDeleteInput = (section: string, id: number) => {
    const confirmed = window.confirm("Are you sure you want to delete this photo?");
    if (confirmed) {
      setFileInputsBySection((prev) => {
        const updated = prev[section].filter((input) => input.id !== id);
        return {
          ...prev,
          [section]: updated.length > 0 ? updated : prev[section],
        };
      });
      alert("Photo deleted successfully.");
    }
  };

  const validateForm = () => {
    const allFieldsFilled =
      communityEvent.trim() !== "" &&
      Object.values(fileInputsBySection).every((section) =>
        section.every((input) => input.file !== null)
      );
    setIsFormIncomplete(!allFieldsFilled);
    return allFieldsFilled;
  };

  const handleGenerate = async () => {
    const isValid = validateForm();

    if (isValid) {
      const confirmed = window.confirm("Are you sure you want to add all entries?");
      if (confirmed) {
        const pdf = new jsPDF();

        pdf.setFontSize(18);
        pdf.text("Documentation Report", 20, 20);
        pdf.setFontSize(12);
        pdf.text(`Community Event: ${communityEvent}`, 20, 30);

        let y = 50;
        for (const section of sections) {
          pdf.setFontSize(14);
          pdf.text(section, 20, y);
          y += 10;

          for (const input of fileInputsBySection[section]) {
            if (input.file) {
              const imgData = await fileToBase64(input.file);

              const img = new Image();
              img.src = imgData;

              await new Promise((resolve) => {
                img.onload = () => {
                  const maxWidth = 80;
                  const maxHeight = 100;
                  let { width, height } = img;

                  // scale image
                  if (width > maxWidth || height > maxHeight) {
                    const widthRatio = maxWidth / width;
                    const heightRatio = maxHeight / height;
                    const ratio = Math.min(widthRatio, heightRatio);
                    width *= ratio;
                    height *= ratio;
                  }

                  pdf.addImage(imgData, "JPEG", 20, y, width, height);
                  y += height + 10;

                  if (y > 260) {
                    pdf.addPage();
                    y = 30;
                  }

                  resolve(true);
                };
              });
            }
          }
        }

        // Save PDF as Blob and pass via sessionStorage
        const pdfBlob = pdf.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);
        sessionStorage.setItem("generatedPDFUrl", pdfUrl);

        alert("File is being generated. Redirecting...");
        router.push("/transparency-report/Documentation-Report/DocumentationFile");
      }
    } else {
      alert("Please fill in all the fields (description and file) before proceeding.");
    }
  };

  // helper
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800">Transparency Report</h1>
        <p className="text-lg text-gray-600 mt-1">
          Create reports and activities for internal tracking.
        </p>
      </div>

      <div className="w-full bg-white rounded-xl shadow-md">
        <div className="relative bg-[#1167B1] text-white px-6 py-4 rounded-t-xl">
          <Link href="/transparency-report">
            <button className="absolute left-6 top-1/2 -translate-y-1/2 text-xl hover:opacity-80">←</button>
          </Link>
          <h2 className="text-center text-3xl font-semibold">Documentation Report</h2>
        </div>

        <div className="px-8 py-6 space-y-6">
          <div>
            <label className="block text-lg font-medium mb-2">Community Event</label>
            <input
              type="text"
              value={communityEvent}
              onChange={(e) => setCommunityEvent(e.target.value)}
              className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-md"
            />
          </div>

          {sections.map((section) => (
            <div key={section}>
              <label className="block text-lg font-medium mb-2">{section}</label>
              {fileInputsBySection[section].map((input) => (
                <div key={input.id} className="flex flex-wrap md:flex-nowrap items-center gap-2 mb-2">
                  <div className="flex flex-1 min-w-[250px]">
                    <label className="bg-gray-300 text-black px-4 py-2 rounded-l-md text-sm cursor-pointer whitespace-nowrap">
                      Choose File
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) =>
                          handleFileChange(section, input.id, e.target.files?.[0] || null)
                        }
                      />
                    </label>
                    <div className="flex-1 bg-white border border-gray-300 border-l-0 px-3 py-[0.6rem] text-sm text-gray-800 rounded-r-md truncate">
                      {input.file ? input.file.name : "No file chosen"}
                    </div>
                  </div>

                  <div className="flex gap-2 mt-2 md:mt-0">
                    <button
                      onClick={() => handleAddNewInput(section)}
                      className="bg-[#1167B1] text-white text-sm px-4 py-2 rounded hover:opacity-90"
                    >
                      Add New
                    </button>
                    <button
                      onClick={() => handleDeleteInput(section, input.id)}
                      disabled={fileInputsBySection[section].length === 1}
                      className={`text-sm px-4 py-2 rounded ${
                        fileInputsBySection[section].length === 1
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : "bg-[#CE1226] text-white hover:opacity-90"
                      }`}
                    >
                      Delete Photo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {isFormIncomplete && (
            <p className="text-red-500 text-sm mt-2">
              Please fill in all the fields (description and file) before proceeding.
            </p>
          )}

          <div className="flex justify-center pt-6 border-t">
            <button
              className="bg-[#1167B1] text-white px-6 py-2 rounded-md mr-4 hover:opacity-90"
              onClick={handleGenerate}
            >
              Generate
            </button>
          </div>
        </div>
      </div>
      <Navbar />
    </div>
  );
};

export default DocumentationReport;
