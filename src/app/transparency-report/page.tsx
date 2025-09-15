"use client";
import { useState } from 'react';
import Navbar from "../Components/Navbar";

const TransparencyReport = () => {
  const [selectedReport, setSelectedReport] = useState<any>(null);

  const closeModal = () => {
    setSelectedReport(null);
  };

  const handleDownload = (type: string) => {
    console.log(`Downloading report as ${type}`);
    // Handle download functionality here (PDF, Word, etc.)
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800">Transparency Report</h1>
        <p className="text-lg text-gray-600 mt-1">
          Create reports and activities for internal tracking.
        </p>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Documentation Report */}
        <div className="bg-[#1167B1] text-white p-10 rounded-lg shadow-sm border-16 border-white text-center">
          <h2 className="text-3xl font-semibold">Documentation Report</h2>
          <p className="text-xl mt-2 mb-6">Covers activities and internal documentation of events.</p>
          <div className="mt-6 flex justify-center gap-4">
            <a
              href="/transparency-report/Documentation-Report"
              className="bg-white text-[#1167B1] px-6 py-3 font-semibold rounded shadow hover:bg-gray-200"
            >
              CREATE
            </a>
            <button
              onClick={() => setSelectedReport({ title: "Documentation Report", viewLink: "/transparency-report/Documentation-Report" })}
              className="bg-[#f4c017] text-[#0b2471] px-6 py-3 font-semibold rounded shadow hover:bg-yellow-400"
            >
              VIEW
            </button>
          </div>
        </div>

        {/* Official Receipt Compilation */}
        <div className="bg-[#1167B1] text-white p-10 rounded-lg shadow-sm border-16 border-white text-center">
          <h2 className="text-3xl font-semibold">Official Receipt Compilation</h2>
          <p className="text-xl mt-2 mb-6">Compiled receipts for financial transparency.</p>
          <div className="mt-6 flex justify-center gap-4">
            <a
              href="/transparency-report/Official-Receipt-Compilation"
              className="bg-white text-[#1167B1] px-6 py-3 font-semibold rounded shadow hover:bg-gray-200"
            >
              CREATE
            </a>
            <button
              onClick={() => setSelectedReport({ title: "Official Receipt Compilation", viewLink: "/transparency-report/Official-Receipt-Compilation" })}
              className="bg-[#f4c017] text-[#0b2471] px-6 py-3 font-semibold rounded shadow hover:bg-yellow-400"
            >
              VIEW
            </button>
          </div>
        </div>

        {/* Project Design And Brief */}
        <div className="bg-[#1167B1] text-white p-10 rounded-lg shadow-sm border-16 border-white text-center">
          <h2 className="text-3xl font-semibold">Project Design And Brief</h2>
          <p className="text-xl mt-2 mb-6">Project proposals, designs, and other details.</p>
          <div className="mt-6 flex justify-center gap-4">
            <a
              href="/transparency-report/Project-Design-Brief"
              className="bg-white text-[#1167B1] px-6 py-3 font-semibold rounded shadow hover:bg-gray-200"
            >
              CREATE
            </a>
            <button
              onClick={() => setSelectedReport({ title: "Project Design And Brief", viewLink: "/transparency-report/Project-Design-Brief" })}
              className="bg-[#f4c017] text-[#0b2471] px-6 py-3 font-semibold rounded shadow hover:bg-yellow-400"
            >
              VIEW
            </button>
          </div>
        </div>

        {/* Attendance Report */}
        <div className="bg-[#1167B1] text-white p-10 rounded-lg shadow-sm border-16 border-white text-center">
          <h2 className="text-3xl font-semibold">Attendance Report</h2>
          <p className="text-xl mt-2 mb-6">Attendance tracking and summaries for all events.</p>
          <div className="mt-6 flex justify-center gap-4">
            <a
              href="/transparency-report/Attendance-Report"
              className="bg-white text-[#1167B1] px-6 py-3 font-semibold rounded shadow hover:bg-gray-200"
            >
              CREATE
            </a>
            <button
              onClick={() => setSelectedReport({ title: "Attendance Report", viewLink: "/transparency-report/Attendance-Report" })}
              className="bg-[#f4c017] text-[#0b2471] px-6 py-3 font-semibold rounded shadow hover:bg-yellow-400"
            >
              VIEW
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-3/4 relative shadow-2xl border-4 border-white">
            <button
              className="absolute top-2 right-2 w-10 h-10 bg-red-500 text-white text-xl rounded-full flex items-center justify-center hover:bg-red-700"
              onClick={closeModal}
            >
              &times;
            </button>
            <h2 className="text-xl font-bold text-center">{selectedReport.title}</h2>
            <div className="mt-4 text-center">
              <iframe
                src={selectedReport.viewLink}
                title="Report Preview"
                className="w-full h-96"
              ></iframe>
            </div>
            <div className="flex justify-center gap-4 mt-4">
              <button
                className="bg-[#1167B1] text-white px-6 py-3 font-semibold rounded shadow hover:bg-blue-700"
                onClick={() => handleDownload("pdf")}
              >
                Download as PDF
              </button>
              <button
                className="bg-[#f4c017] text-[#0b2471] px-6 py-3 font-semibold rounded shadow hover:bg-yellow-400"
                onClick={() => handleDownload("word")}
              >
                Download as Word
              </button>
            </div>
          </div>
        </div>
      )}
              <Navbar></Navbar>
    </div>
  );
};

export default TransparencyReport;
